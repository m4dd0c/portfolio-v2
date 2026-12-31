import * as THREE from "three";
import { HILL, MARKET, OLD_TOWN, PARK, SEASIDE, TAPRI, districtAt, toFlat, toPlanet } from "./planet";
import { lawnAt } from "./grass";
import { createMusic } from "./music";
import { bend } from "./road";
import { inland, freshAt, isSand, seaAt } from "./shore";
import { type Bed, BEDS, type BedName, RATE } from "./sound-beds";
import { heightAt } from "./water";

type Ground = "stone" | "grass" | "sand" | "water";
/** What the mixer needs to know, all in the planet's own space. */
export type Ears = { position: THREE.Vector3; /** The way the right ear points. */ right: THREE.Vector3; /** 0 on the street, 1 up with the drone. */ aloft: number; /** 0 in space, 1 landed. */ arrival: number; talking: boolean };

/** Each from 0 to 1, as the sliders have them. */
export type Volumes = { music: number; effects: number };

const { clamp } = THREE.MathUtils;
/** Footsteps sit under everything else. */
const STEPS = 0.4;
/** Waves and wind are full at the first distance from the sea, in metres, and gone by the second. */
const SHORE = [1.5, 11] as const;
const between = (a: number, b: number) => a + Math.random() * (b - a);
const POOL = toPlanet(HILL, 0, -7.4), TOP = toPlanet(HILL, 0.6, -14), STOVE = toPlanet(TAPRI, -0.95, -1.5);
/** How much birdsong there is, by district. */
const GREEN: Record<number, number> = { [PARK]: 1, [HILL]: 0.9, [TAPRI]: 0.55, [SEASIDE]: 0.3, [OLD_TOWN]: 0.35, [MARKET]: 0.25 };

function groundAt(p: THREE.Vector3): Ground {
  const height = p.length() - toPlanet(TAPRI, 0, 0).length(), land = heightAt(p);
  if (height < -0.05) return "water";
  // Rock, the bridge, and anything laid or standing on the ground
  if (land > 0.02 || height > land + 0.012) return "stone";
  if (isSand(p)) return "sand";
  const k = districtAt(p), flat = toFlat(k, p);
  if (k <= HILL && Math.abs(flat.z - bend(k, flat.x)) < 2.3) return "stone";
  return lawnAt(p) ? "grass" : "sand";
}

/** Everything you hear. It stays silent, and costs nothing, until `wake` is called from a click or a key press, as browsers insist. */
export function createSound() {
  let ctx: AudioContext | null = null, master: GainNode, effects: GainNode, tune: GainNode, noise: AudioBuffer;
  let music: ReturnType<typeof createMusic> | null = null, volumes: Volumes = { music: 0.5, effects: 0.5 }, hushed = false;
  let on = true, gone = false, worker: Worker | null = null;
  const beds = new Map<BedName, { gain: GainNode; pan: StereoPannerNode }>();
  const away = new THREE.Vector3(), shore = new THREE.Vector3();
  const wait = { mix: 0, birds: 2, gulls: 4, bell: 9, cycle: 5 };
  let foot = 0;

  /** Squared, because ears hear a halved signal as only a little softer. */
  const balance = () => {
    if (!ctx) return;
    effects.gain.setTargetAtTime(volumes.effects ** 2, ctx.currentTime, 0.05);
    tune.gain.setTargetAtTime(volumes.music ** 2 * (hushed ? 0.5 : 1), ctx.currentTime, hushed ? 0.4 : 0.1);
  };
  const settle = () => {
    if (!ctx) return;
    const loud = on && !document.hidden;
    master.gain.setTargetAtTime(loud ? 0.85 : 0, ctx.currentTime, loud ? 0.5 : 0.06);
    if (loud) void ctx.resume();
    else setTimeout(() => ctx && !(on && !document.hidden) && ctx.state === "running" && void ctx.suspend(), 400);
  };
  document.addEventListener("visibilitychange", settle);

  const fill = (audio: AudioContext) => {
    worker = new Worker(new URL("./sound-worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = ({ data: { name, sides } }: MessageEvent<{ name: BedName; sides: Bed }>) => {
      const buffer = audio.createBuffer(2, sides[0].length, RATE);
      sides.forEach((side, i) => buffer.copyToChannel(side, i));
      const source = audio.createBufferSource(), gain = audio.createGain(), pan = audio.createStereoPanner();
      source.buffer = buffer;
      source.loop = true;
      gain.gain.value = 0;
      source.connect(gain).connect(pan).connect(effects);
      source.start(0, Math.random() * buffer.duration);
      beds.set(name, { gain, pan });
      if (beds.size === Object.keys(BEDS).length) worker?.terminate();
    };
    worker.onerror = (e) => console.error("The background sounds could not be made", e.message);
  };

  /** A gain and a place between the ears for a short sound. */
  const out = (gain: AudioNode, side: number) => {
    const pan = ctx!.createStereoPanner();
    pan.pan.value = clamp(side, -1, 1);
    gain.connect(pan).connect(effects);
  };
  /** A note that slides through `hz`, spread evenly over its length. */
  const note = (at: number, length: number, hz: number[], loud: number, side = 0, type: OscillatorType = "sine", attack = 0.012) => {
    const osc = ctx!.createOscillator(), gain = ctx!.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(hz[0], at);
    hz.slice(1).forEach((f, i) => osc.frequency.exponentialRampToValueAtTime(f, at + (length * (i + 1)) / (hz.length - 1)));
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(loud, at + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    osc.connect(gain);
    out(gain, side);
    osc.start(at);
    osc.stop(at + length + 0.02);
  };
  /** A puff of noise around one pitch. */
  const puff = (at: number, length: number, hz: number, to: number, narrow: number, loud: number, attack = 0.004, side = 0, type: BiquadFilterType = "bandpass") => {
    const source = ctx!.createBufferSource(), filter = ctx!.createBiquadFilter(), gain = ctx!.createGain();
    source.buffer = noise;
    filter.type = type;
    filter.Q.value = narrow;
    filter.frequency.setValueAtTime(hz, at);
    filter.frequency.exponentialRampToValueAtTime(to, at + length);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(loud, at + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    source.connect(filter).connect(gain);
    out(gain, side);
    source.start(at, Math.random() * 0.7);
    source.stop(at + length + 0.02);
  };

  const step = (ground: Ground, heavy: number) => {
    const weight = heavy * STEPS;
    const t = ctx!.currentTime, vary = between(0.85, 1.15), side = (foot = 1 - foot) ? 0.12 : -0.12;
    if (ground === "water") {
      puff(t, 0.2 * heavy, 700 * vary, 2100, 0.8, 0.3 * weight, 0.015, side);
      for (let i = 0; i < 2 * heavy; i++) note(t + 0.04 + Math.random() * 0.12, 0.05, [between(350, 600), between(700, 1000)], 0.03 * weight, side);
    } else if (ground === "sand") puff(t, 0.13, 1300 * vary, 600, 0.6, 0.17 * weight, 0.018, side);
    else if (ground === "grass") {
      puff(t, 0.1, 3400 * vary, 2200, 0.7, 0.1 * weight, 0.014, side);
      puff(t, 0.07, 240, 130, 0.8, 0.2 * weight, 0.004, side, "lowpass");
    } else {
      puff(t, 0.045, 1500 * vary, 800, 0.9, 0.17 * weight, 0.002, side);
      note(t, 0.07, [150 * vary, 75], 0.13 * weight, side, "sine", 0.003);
    }
  };

  const sing = (loud: number) => {
    const side = between(-0.9, 0.9);
    let t = ctx!.currentTime + 0.05;
    if (Math.random() < 0.3) {
      // A koel: the same two rising notes, each time a little higher and more worked up
      const calls = 3 + Math.floor(Math.random() * 4);
      for (let i = 0; i < calls; i++) {
        const lift = 1 + i * 0.055, swell = loud * (0.45 + (0.55 * i) / calls);
        note(t, 0.13, [760 * lift, 800 * lift], swell * 0.5, side, "sine", 0.03);
        note(t + 0.15, 0.42, [860 * lift, 1240 * lift, 1180 * lift], swell, side, "sine", 0.05);
        t += 0.86 - i * 0.03;
      }
      return 6;
    }
    const pitch = between(2700, 4100), trill = Math.random() < 0.4;
    for (let i = 0, n = trill ? 7 : 2 + Math.floor(Math.random() * 4); i < n; i++) {
      const p = pitch * between(0.93, 1.07), length = trill ? 0.055 : between(0.07, 0.13);
      note(t, length, trill ? [p * 1.12, p * 0.9] : [p * 0.85, p * 1.2, p * 0.95], loud * 0.5, side);
      t += length + (trill ? 0.025 : between(0.05, 0.16));
    }
    return 1;
  };
  const gull = (loud: number) => {
    const side = between(-0.8, 0.8), pitch = between(0.9, 1.1);
    let t = ctx!.currentTime + 0.05;
    for (let i = 0, n = 2 + Math.floor(Math.random() * 3); i < n; i++) {
      note(t, 0.32, [820 * pitch, 1330 * pitch, 1010 * pitch, 760 * pitch], loud * (1 - i * 0.15), side, "triangle", 0.04);
      t += 0.38;
    }
  };
  /** Struck metal: overtones that don't line up, the higher ones dying first. */
  const strike = (at: number, hz: number, length: number, loud: number, side: number) => [[0.5, 0.35, 1], [1, 1, 0.8], [1.19, 0.5, 0.6], [2.0, 0.45, 0.45], [2.74, 0.3, 0.3], [4.1, 0.16, 0.18]].forEach(([ratio, share, last]) => note(at, length * last, [hz * ratio, hz * ratio * 0.999], loud * share, side, "sine", 0.004));

  /** Where something is between the ears, softer when it is all around you. */
  const sideOf = (ears: Ears, source: THREE.Vector3) => {
    away.subVectors(source, ears.position);
    const far = away.length();
    return far < 0.01 ? 0 : (away.dot(ears.right) / far) * 0.75 * Math.min(1, far / 4);
  };
  const near = (ears: Ears, source: THREE.Vector3, reach: number) => Math.exp(-Math.max(0, ears.position.distanceTo(source) - 1) / reach);

  const mix = (ears: Ears) => {
    const set = (name: BedName, loud: number, side: number) => {
      const bed = beds.get(name);
      if (!bed) return;
      bed.gain.gain.setTargetAtTime(loud * hush, ctx!.currentTime, 0.25);
      bed.pan.pan.setTargetAtTime(clamp(side, -0.8, 0.8), ctx!.currentTime, 0.2);
    };
    const p = ears.position, street = 1 - ears.aloft, hush = (ears.talking ? 0.5 : 1) * (0.15 + 0.85 * ears.arrival);
    const sea = Math.max(0, seaAt(p)), river = Math.max(0, freshAt(p)), beside = 1 - THREE.MathUtils.smoothstep(sea, ...SHORE);
    // The sea lies the opposite way from inland, and fills both ears at the water's edge.
    const seaSide = sea < 60 ? -inland(p, shore, seaAt).dot(ears.right) * 0.7 * Math.min(1, sea / 5) : 0;
    const riverSide = river < 20 ? -inland(p, shore, freshAt).dot(ears.right) * 0.6 * Math.min(1, river / 3) : 0;
    set("sea", 0.42 * beside * (1 - ears.aloft * 0.5), seaSide);
    set("stream", 0.38 * Math.exp(-river / 3) * street, riverSide);
    set("falls", 0.95 * Math.max(near(ears, POOL, 4.6), near(ears, TOP, 3.4)) * street, sideOf(ears, POOL));
    set("leaves", 0.12 * beside, 0);
    set("kettle", 0.18 * near(ears, STOVE, 1.8) * street, sideOf(ears, STOVE));
  };

  return {
    /** Call it from inside a click or a key press. Harmless to repeat. */
    wake() {
      if (gone || !on || ctx?.state === "running" || navigator.userActivation?.hasBeenActive === false) return;
      if (!ctx) {
        ctx = new AudioContext();
        master = ctx.createGain();
        master.gain.value = 0;
        // Holds back a crash of waves and a splash landing together
        master.connect(ctx.createDynamicsCompressor()).connect(ctx.destination);
        effects = ctx.createGain();
        tune = ctx.createGain();
        effects.gain.value = tune.gain.value = 0;
        effects.connect(master);
        tune.connect(master);
        balance();
        music = createMusic(ctx, tune);
        noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
        const data = noise.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        fill(ctx);
      }
      settle();
    },
    set on(value: boolean) {
      on = value;
      if (on) this.wake();
      settle();
    },
    set volumes(value: Volumes) {
      volumes = value;
      balance();
    },
    /** A foot coming down. `weight` is 1 for a step and more for a landing. */
    step(p: THREE.Vector3, weight = 1) {
      if (ctx?.state === "running") step(groundAt(p), weight);
    },
    update(ears: Ears, dt: number) {
      if (ctx?.state !== "running") return;
      if (hushed !== ears.talking) {
        hushed = ears.talking;
        balance();
      }
      // Far enough ahead that a slow frame never leaves a gap
      music?.upTo(ctx.currentTime + 1.5);
      if ((wait.mix -= dt) < 0) {
        wait.mix = 0.1;
        mix(ears);
      }
      if (ears.arrival < 1) return;
      const k = districtAt(ears.position), quiet = ears.talking ? 0.4 : 1 - ears.aloft * 0.6;
      if ((wait.birds -= dt * GREEN[k]) < 0) wait.birds = between(1.4, 4.5) + sing(0.075 * quiet * between(0.5, 1));
      const sea = seaAt(ears.position);
      if (sea < 16 && (wait.gulls -= dt) < 0) {
        wait.gulls = between(7, 18);
        gull(0.05 * quiet * Math.exp(-Math.max(0, sea) / 12));
      }
      if (k === OLD_TOWN && (wait.bell -= dt) < 0) {
        wait.bell = between(24, 45);
        for (let i = 0; i < 3; i++) strike(ctx.currentTime + 0.05 + i * 1.15, 523, 3.4, 0.05 * quiet, 0.35);
      }
      if (k === MARKET && (wait.cycle -= dt) < 0) {
        wait.cycle = between(13, 28);
        const side = between(-0.8, 0.8);
        for (let i = 0; i < 8; i++) strike(ctx.currentTime + 0.05 + (i % 4) * 0.065 + (i > 3 ? 0.42 : 0), 2350, 0.5, 0.022 * quiet, side);
      }
    },
    dispose() {
      gone = true;
      worker?.terminate();
      document.removeEventListener("visibilitychange", settle);
      void ctx?.close();
      ctx = null;
    },
  };
}
