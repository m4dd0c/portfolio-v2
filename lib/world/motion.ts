import * as THREE from "three";
import { handAt, legAt, rollAt } from "./swim";

/** Things people do with their hands (or legs) besides walking and talking. */
export type Act = "sit" | "pot" | "iron" | "water" | "hold" | "cheer" | "pour" | /** One hand on the hip, the other wagging a finger */ "scold" | /** Hands on the head */ "aghast" | /** Scratching the back of the head */ "puzzled";

/** Little things people do when nothing is going on, and how many seconds each takes. */
export const IDLES = { stretch: 5, sway: 5.4, yawn: 3.4, look: 4.4, lace: 4, pet: 5.6 };
export type Idle = keyof typeof IDLES;

export type Motion = {
  speed: number;
  /** 0 on the ground, 1 in the air. */
  air: number;
  /** Metres a second upwards, while in the air. */
  rise?: number;
  /** Jumps to 1 on landing and fades. */
  squash: number;
  talking: number;
  /** How fast the whole body is turning, radians a second. */
  turn?: number;
  /** Someone to look at, relative to the way the body faces. */
  gaze?: { yaw: number; pitch: number } | null;
  /** Called as each foot comes down. */
  onStep?: () => void;
  /** How deep the water is, in metres. */
  water?: number;
  /** 1 once the ground is out of reach. */
  swim?: number;
  /** Called as a hand goes into the water, or a foot breaks out of it. */
  onSplash?: (what: "hand" | "foot", limb: number) => void;
  act?: Act;
  idle?: { name: Idle; t: number; /** For petting: where the fur is, in the space of the body's own object. */ reach?: THREE.Vector3 } | null;
};

export type Limb = { side: number; thigh: THREE.Object3D; shin: THREE.Object3D; foot: THREE.Object3D; arm: THREE.Object3D; forearm: THREE.Object3D; hand: THREE.Object3D; fingers: THREE.Object3D };
export type Rig = {
  body: THREE.Object3D; hips: THREE.Object3D; torso: THREE.Object3D; head: THREE.Object3D; eyes: THREE.Object3D;
  hat: THREE.Object3D | null;
  limbs: Limb[];
  /** How tall, 1 being an adult. */
  scale: number;
  /** Long skirts mean short steps. */
  narrow: boolean;
  /** Nothing on the back in the way of folded hands. */
  bareBack: boolean;
};

const { lerp, clamp, smoothstep } = THREE.MathUtils;
const TAU = Math.PI * 2;
/** Bone lengths, and the height of an ankle over its sole. */
export const THIGH = 0.39, SHIN = 0.37, ANKLE = 0.07;
const UPPER = 0.265, FORE = 0.27;
const SOCKET = { x: 0.078, y: -0.05 }, SHOULDER = { x: 0.17, y: 0.445 };
const STAND = 0.872;

/** Follows a target the way a muscle does: gathers speed, slows down, never jerks. */
class Soft {
  v = 0;
  constructor(public x = 0) {}
  to(target: number, quick: number, dt: number) {
    const e = this.x - target, k = (this.v + quick * e) * dt, fade = Math.exp(-quick * dt);
    this.x = target + (e + k) * fade;
    this.v = (this.v - quick * k) * fade;
    return this.x;
  }
}
/** The same, with some bounce left in it. */
class Springy extends Soft {
  bounce(target: number, quick: number, damping: number, dt: number) {
    const steps = Math.ceil(dt / 0.012);
    for (let i = 0, h = dt / steps; i < steps; i++) {
      this.v += (-(this.x - target) * quick * quick - 2 * damping * quick * this.v) * h;
      this.x += this.v * h;
    }
    return this.x;
  }
}

/** Wanders between -1 and 1 and never repeats. */
const drift = (t: number, seed: number) => (Math.sin(t * 0.37 + seed) + 0.6 * Math.sin(t * 0.83 + seed * 2.1) + 0.3 * Math.sin(t * 1.71 + seed * 0.7)) / 1.9;

/** A smooth curve through [time, value] pairs, with a given slope at either end. */
function curve(keys: [number, number][], slope0: number, slope1: number) {
  const m = keys.map(([t, y], i) => (i === 0 ? slope0 : i === keys.length - 1 ? slope1 : (keys[i + 1][1] - keys[i - 1][1]) / (keys[i + 1][0] - keys[i - 1][0]) || (y - y) * t));
  return (t: number) => {
    let i = 0;
    while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
    const [t0, a] = keys[i], [t1, b] = keys[i + 1], w = t1 - t0, u = (t - t0) / w, u2 = u * u, u3 = u2 * u;
    return a * (2 * u3 - 3 * u2 + 1) + m[i] * w * (u3 - 2 * u2 + u) + b * (3 * u2 - 2 * u3) + m[i + 1] * w * (u3 - u2);
  };
}

/**
 * The path of an ankle through the air, from push-off (0) to landing (1). `z` runs from -1 at push-off to 1 at landing.
 * Running, the heel whips up behind and the knee drives through; walking, the foot barely clears the ground.
 */
const AIRBORNE = {
  run: {
    z: curve([[0, -1], [0.14, -1.17], [0.38, -0.72], [0.64, 0.22], [0.86, 1.05], [1, 1]], -2.2, -1.6),
    y: curve([[0, 0.1], [0.16, 0.29], [0.38, 0.455], [0.62, 0.33], [0.84, 0.13], [1, 0]], 1.5, -0.7),
    pitch: curve([[0, 0.85], [0.16, 1.2], [0.4, 0.95], [0.66, 0.3], [0.88, -0.14], [1, -0.1]], 2, 0.3),
  },
  walk: {
    z: curve([[0, -1], [0.22, -0.72], [0.52, 0.18], [0.82, 0.93], [1, 1]], 0.4, -0.2),
    y: curve([[0, 0.085], [0.2, 0.125], [0.5, 0.06], [0.8, 0.045], [1, 0.012]], 0.4, -0.25),
    pitch: curve([[0, 0.75], [0.2, 0.7], [0.5, 0.05], [0.8, -0.28], [1, -0.28]], 0.5, 0),
  },
};

type Foot = { x: number; y: number; z: number; pitch: number; out: number };
const foot = (): Foot => ({ x: 0, y: 0, z: 0, pitch: 0, out: 0 });

/** Where a foot is at one point of its cycle. On the ground it moves back exactly as fast as the body moves on, so it never slides. */
function stepAt(phase: number, duty: number, front: number, back: number, kind: "run" | "walk", out: Foot) {
  if (phase < duty) {
    const u = phase / duty;
    const heel = smoothstep(u, kind === "run" ? 0.5 : 0.62, 1);
    out.z = lerp(front, -back, u);
    out.y = heel * (kind === "run" ? 0.1 : 0.085);
    out.pitch = (kind === "run" ? -0.1 : -0.28) * (1 - smoothstep(u, 0, 0.16)) + heel * (kind === "run" ? 0.85 : 0.75);
  } else {
    const u = (phase - duty) / (1 - duty), path = AIRBORNE[kind];
    const z = path.z(u);
    out.z = z < 0 ? z * back : z * front;
    out.y = Math.max(0, path.y(u));
    out.pitch = path.pitch(u);
  }
}

const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), M = new THREE.Matrix4();
const Q = new THREE.Quaternion(), HEAD = new THREE.Quaternion(), E = new THREE.Euler();

/** How the chai is doing: how high the pan is held (0 to 1), and whether anything is running out of it. */
export function pouring(time: number) {
  const t = (time % 6.4) / 6.4;
  const high = smoothstep(t, 0.06, 0.4) * (1 - smoothstep(t, 0.6, 0.84));
  return { high, flowing: t > 0.08 && t < 0.63, swirl: smoothstep(t, 0.84, 0.9) * (1 - smoothstep(t, 0.95, 1)) };
}

/** Moves one person. Feet and hands are given places to be, and the joints work out how to get there. */
export function createMotion(rig: Rig) {
  const { body, hips, torso, head, eyes, hat, limbs, scale, narrow, bareBack } = rig;
  const seed = Math.random() * 100;
  const between = (a: number, b: number) => a + Math.random() * (b - a);
  /** Nobody moves quite like anybody else. */
  const own = { quick: between(0.95, 1.06), arms: between(0.85, 1.15), lean: between(-0.02, 0.03), wide: between(0.9, 1.15) };
  for (const l of limbs) {
    // Bend in the plane of the leg first, then tip that plane sideways.
    l.thigh.rotation.order = "ZXY";
    l.arm.rotation.order = "ZXY";
  }

  let phase = Math.random();
  const going = new Soft(), stepping = new Soft(), running = new Soft(), push = new Soft(), bank = new Soft(), landing = new Soft();
  const weight = new Soft(Math.random() < 0.5 ? 1 : -1), look = { yaw: new Soft(), pitch: new Soft(), tilt: new Soft() };
  const chat = new Soft(), brim = new Springy(), brimSide = new Springy(), flying = new Soft();
  let stood = weight.x, nextShift = between(1, 6), lastSpeed = 0, lastLift = 0;
  let glance = { yaw: 0, pitch: 0 }, nextGlance = between(0, 3), blink = between(1, 4);
  let leader = 1, takeoff = 0, wasFlying = false;
  let manner: "loose" | "clasped" | "behind" | "hip" | "folded" = "loose", nextManner = 0;
  const steps = limbs.map(foot), alt = foot();
  const swimming = new Soft(), level = new Soft(), wading = new Soft(), effort = new Soft(), aside = new Soft();
  const paddle = { x: 0, y: 0, z: 0, px: 0, py: 0, pz: 0 }, leg = { thigh: 0, shin: 0, foot: 0, tip: 0 };
  let crawl = Math.random(), breathe = 3;
  const doing: Record<Idle, Soft> = { stretch: new Soft(), sway: new Soft(), yawn: new Soft(), look: new Soft(), lace: new Soft(), pet: new Soft() };
  const fur = new THREE.Vector3(), grip = limbs.map(() => ({ curl: new Soft(0.3), twist: new Soft() }));
  let idleTime = 0;
  const hands = limbs.map((l) => ({
    at: [new Soft(l.side * 0.21), new Soft(-0.06), new Soft(0.04)],
    pole: [new Soft(l.side * 0.6), new Soft(0), new Soft(-1)],
    beat: { x: 0, y: 0, z: 0, on: 0 }, next: 0, bend: 0,
    swung: new THREE.Quaternion(), swungBend: 0, reached: new THREE.Quaternion(),
  }));

  /** Points an arm at a place in the chest's space, elbow towards `pole`. */
  const reach = (i: number, dt: number, quick: number, x: number, y: number, z: number, px: number, py: number, pz: number) => {
    const { side } = limbs[i], h = hands[i];
    A.set(h.at[0].to(x, quick, dt) - side * SHOULDER.x, h.at[1].to(y, quick, dt) - SHOULDER.y, h.at[2].to(z, quick, dt));
    C.set(h.pole[0].to(px, quick, dt), h.pole[1].to(py, quick, dt), h.pole[2].to(pz, quick, dt));
    const far = clamp(A.length(), 0.12, UPPER + FORE - 0.004);
    A.normalize();
    const bend = Math.PI - Math.acos(clamp((UPPER * UPPER + FORE * FORE - far * far) / (2 * UPPER * FORE), -1, 1));
    // Turn shoulder-to-hand on to the target, and the elbow's side on to the pole.
    C.addScaledVector(A, -C.dot(A)).normalize();
    M.makeBasis(B.crossVectors(A, C), A, C);
    h.reached.setFromRotationMatrix(M);
    const off = Math.atan2(FORE * Math.sin(bend), UPPER + FORE * Math.cos(bend));
    // At rest the hand lies along -y tipped forward by `off`; undo that first.
    h.reached.multiply(Q.setFromAxisAngle(B.set(1, 0, 0), Math.PI + off));
    h.bend = bend;
  };

  /** The hips as they would be on dry land. Legs are worked out from here, since from a body lying in the water the ground is out of reach. */
  const stance = { at: new THREE.Vector3(), turn: new THREE.Quaternion(), x: 0, z: 0 };
  /** Bends a leg so that its ankle ends up where the foot wants to be. */
  const plant = (l: Limb, f: Foot) => {
    B.set(l.side * SOCKET.x, SOCKET.y, 0);
    A.set(f.x, f.y + ANKLE, f.z).sub(stance.at).applyQuaternion(Q.copy(stance.turn).invert()).sub(B);
    const tip = Math.atan2(A.x, -A.y), down = Math.hypot(A.x, A.y) * (A.y > 0 ? -1 : 1);
    const far = clamp(Math.hypot(down, A.z), 0.16, THIGH + SHIN - 0.001);
    const inside = Math.acos(clamp((THIGH * THIGH + SHIN * SHIN - far * far) / (2 * THIGH * SHIN), -1, 1));
    const lead = Math.acos(clamp((THIGH * THIGH + far * far - SHIN * SHIN) / (2 * THIGH * far), -1, 1));
    l.thigh.rotation.set(-(Math.atan2(A.z, down) + lead), 0, tip);
    l.shin.rotation.x = Math.PI - inside;
    l.foot.rotation.set(clamp(f.pitch - stance.x - l.thigh.rotation.x - l.shin.rotation.x, -0.75, 1.15), l.side * f.out, -tip - stance.z);
  };

  return (m: Motion, time: number, dt: number) => {
    dt = Math.min(dt, 0.05);
    const v = m.speed / scale, turn = m.turn ?? 0, act = m.act;
    const seated = act === "sit" || act === "pot";
    const go = going.to(v > 0.3 ? 1 : 0, 13, dt);
    const run = running.to(smoothstep(v, 1.8, 2.8), 9, dt);
    // Turning on the spot takes a few small steps.
    const shuffle = stepping.to(seated ? 0 : clamp(Math.abs(turn) * 0.9 - 0.25, 0, 1) * (1 - go), 8, dt);
    const rest = (1 - go) * (1 - shuffle * 0.6);
    const speedUp = dt > 0 ? clamp((v - lastSpeed) / dt, -14, 14) : 0;
    lastSpeed = v;
    push.to(speedUp * 0.02, 9, dt);
    bank.to(clamp(-turn * v * 0.018, -0.2, 0.2), 8, dt);
    landing.to(m.squash, 26, dt);
    chat.to(m.talking, 5, dt);
    const t = time * own.quick;

    // --- The stride. Faster means longer steps first, quicker ones second.
    const striding = Math.max(v, 0.5);
    const duty = lerp(0.6, clamp(0.27 + (4.5 - striding) * 0.035, 0.24, 0.36), run);
    const walkTime = lerp(1.22, 0.92, clamp((striding - 0.7) / 1.1, 0, 1)) * (narrow ? 0.8 : 1);
    const runTravel = 0.84 * clamp(0.52 + striding * 0.107, 0.6, 1.04);
    const cycle = lerp(walkTime, runTravel / (duty * striding), run) * Math.sqrt(scale) ** (1 - run);
    const lastPhase = phase;
    phase = (phase + (dt / lerp(0.62, cycle, go)) * Math.max(go, shuffle) * (1 - m.air * 0.7)) % 1;
    if (m.onStep && go > 0.4 && !m.swim && m.air < 0.3 && Math.floor(phase * 2) !== Math.floor(lastPhase * 2)) m.onStep();
    const travel = v * cycle * duty;

    // --- In the water: first the arms are kept out of it, then the legs come up behind and the arms do the work.
    const surface = (m.water ?? 0) / scale;
    const swim = clamp(swimming.to(m.swim ?? 0, 5, dt), 0, 1), dry = 1 - swim;
    const prone = clamp(level.to((m.swim ?? 0) * smoothstep(v, 0.45, 1.25), 3.6, dt), 0, 1);
    const wade = wading.to(smoothstep(surface, 0.5, 0.9), 5, dt) * dry;
    const pull = effort.to(clamp(v / 2, 0, 1.1), 4, dt);
    if (swim > 0.01) {
      const before = crawl, beat = 1.42 + 0.1 * drift(t * 0.5, seed);
      crawl += (dt / beat) * lerp(0.25, 1, pull) * smoothstep(prone, 0.02, 0.4);
      if (prone > 0.6) limbs.forEach((l, i) => {
        if (Math.floor(crawl + i * 0.5) !== Math.floor(before + i * 0.5)) {
          m.onSplash?.("hand", i);
          breathe--;
        }
        if (Math.floor(crawl * 3 + i * 0.5 - 0.3) !== Math.floor(before * 3 + i * 0.5 - 0.3)) m.onSplash?.("foot", i);
      });
      // Every few strokes, a longer look to the side for air
      if (breathe < -1) breathe = 2 + Math.floor(Math.random() * 4);
    }
    const kicking = TAU * crawl * 3, roll = rollAt(crawl + 0.5) * prone;
    const swell = 0.024 * Math.sin(t * 1.35 + seed) + 0.012 * Math.sin(t * 2.3);

    // --- In the air: whichever knee was coming through leads.
    const up = m.air > 0.02;
    if (up && !wasFlying) {
      leader = (phase + 0.2) % 1 < 0.6 ? -1 : 1;
      takeoff = go;
    }
    wasFlying = up;
    const falling = flying.to(up ? smoothstep(-(m.rise ?? 0), -2.2, 3) : 0, 14, dt);

    // --- Standing: weight on one leg, then after a while on the other.
    if (time > nextShift || nextShift > time + 12) {
      stood = Math.random() < 0.8 ? -Math.sign(stood || 1) * between(0.55, 1) : between(-0.25, 0.25);
      nextShift = time + between(3.5, 9);
    }
    const lean = weight.to(stood, 2.6, dt) * rest * (act === "pour" || act === "iron" ? 0.35 : act ? 0.5 : 1);
    // --- Something to do meanwhile
    if (m.idle) idleTime = m.idle.t;
    for (const name in doing) {
      const n = name as Idle, on = m.idle?.name === n && m.idle.t < IDLES[n] - 0.7;
      doing[n].to(on ? 1 : 0, n === "pet" || n === "lace" ? 5.5 : 5, dt);
    }
    const down = Math.max(doing.lace.x, doing.pet.x) * (1 - go);
    const { stretch, sway, yawn } = doing;
    // The stretch pushes forward with a round back, then opens wide.
    const open = smoothstep(idleTime, 2, 2.9);
    const breath = Math.sin(t * 1.55 + seed) + 0.25 * Math.sin(t * 3.1 + seed * 2 + 0.8);
    const wander = drift(t, seed);

    // Cheering: a few real jumps, a crouch before each, then clapping while they catch their breath.
    let hop = 0, dip = 0, clap = 0;
    if (act === "cheer" && go < 0.5) {
      const wild = smoothstep(Math.sin(t * 0.55 + seed), -0.35, 0.05), h = (t * 1.7 + seed) % 1;
      if (h < 0.42) dip = Math.sin((h / 0.42) * Math.PI) * wild;
      else hop = 4 * ((h - 0.42) / 0.58) * (1 - (h - 0.42) / 0.58) * 0.17 * wild;
      clap = 1 - wild;
    }

    // --- Hips
    const cos = (offset: number, times = 1) => Math.cos(TAU * times * (phase - offset));
    const middle = duty / 2;
    const bob = lerp(0.016 * cos(middle, 2), -0.047 * cos(middle + 0.01, 2), run);
    // Phase counts from when the first foot (side -1) lands.
    const forward = -limbs[0].side, onto = cos(middle) * limbs[0].side;
    hips.position.set(
      go * onto * lerp(0.026, 0.014, run) + lean * 0.062 + rest * drift(t * 0.8, seed + 9) * 0.009,
      seated ? 0.52 : lerp(STAND - Math.abs(lean) * 0.012 + breath * 0.0015, lerp(0.846, 0.832, run) + bob, go) - landing.x * 0.19 - dip * 0.1 + hop - shuffle * 0.012 + m.air * 0.01,
      lerp(-0.012 + drift(t * 0.7, seed + 5) * 0.008 * rest, lerp(-0.005, -0.035, run), go) - landing.x * 0.05,
    );
    const trunk = lerp(0.045 * go, 0.3, run) * go * (1 - m.air * 0.55) + push.x + own.lean + landing.x * 0.35 + dip * 0.25;
    hips.rotation.set(
      seated ? -0.04 : trunk * 0.5 + rest * 0.02,
      go * forward * cos(0.02) * lerp(0.085, 0.13, run) + rest * (lean * -0.07 + drift(t * 0.6, seed + 3) * 0.05),
      go * onto * lerp(0.05, 0.065, run) + lean * 0.075,
    );
    if (down > 0.001) {
      hips.position.y = lerp(hips.position.y, 0.47, down);
      hips.position.z -= 0.05 * down;
      hips.position.x *= 1 - down;
      hips.rotation.x += 0.22 * down;
    }
    hips.position.x += sway.x * Math.sin(idleTime * 2.1) * 0.045;
    hips.position.z += stretch.x * lerp(-0.045, 0.035, open);
    body.rotation.z = bank.x * lerp(1, 1.5, swim);
    stance.at.copy(hips.position);
    stance.turn.copy(hips.quaternion);
    stance.x = hips.rotation.x;
    stance.z = hips.rotation.z;
    if (swim > 0.001) {
      // Afloat, the head and shoulders are out of the water; swimming, most of the back is.
      const hipsAt = surface + swell - lerp(0.47 - 0.012 * breath, 0.075 - 0.014 * Math.cos(TAU * 2 * (crawl - 0.1)), prone);
      hips.position.set(lerp(hips.position.x, 0, swim), lerp(hips.position.y, hipsAt, swim) - Math.sin(swim * Math.PI) * 0.03, lerp(hips.position.z, -0.22 * prone, swim));
      // Rolling about the length of the body, hips a beat after the shoulders
      hips.rotation.set(
        lerp(hips.rotation.x, lerp(0.1 + 0.03 * Math.sin(t * 1.1), 1.4, prone), swim),
        lerp(hips.rotation.y, rollAt(crawl + 0.5, 0.06) * prone * 0.17 + (1 - prone) * 0.06 * Math.sin(t * 1.65), swim),
        lerp(hips.rotation.z, lerp(0.04 * Math.sin(t * 1.65), 0.035 * Math.sin(TAU * crawl), prone), swim),
      );
    }

    // --- Chest: turns against the hips, a beat behind them
    const twist = -forward * cos(0.055);
    torso.rotation.set(
      trunk * 0.5 + rest * (breath * 0.008 - 0.015) + go * run * -0.03 * cos(middle, 2),
      go * twist * lerp(0.17, 0.44, run) + rest * (lean * 0.05 + wander * 0.05),
      -hips.rotation.z * lerp(1.25, 1.1, go) + go * run * onto * -0.03,
    );
    torso.rotation.x += down * 0.34 + stretch.x * lerp(0.26, -0.2, open) - yawn.x * 0.1 - doing.look.x * 0.06;
    torso.rotation.z += sway.x * Math.sin(idleTime * 2.1) * -0.24;
    torso.rotation.y += sway.x * Math.sin(idleTime * 1.05) * 0.2;
    if (swim > 0.001) torso.rotation.set(
      lerp(torso.rotation.x, lerp(0.1 + breath * 0.012, -0.2, prone), swim),
      lerp(torso.rotation.y, roll * 0.24 + (1 - prone) * 0.07 * Math.sin(t * 1.65 + 0.7), swim),
      lerp(torso.rotation.z, lerp(-0.05 * Math.sin(t * 1.65 - 0.4), -0.05 * Math.sin(TAU * crawl), prone), swim),
    );
    torso.scale.set(1 + breath * 0.004 * rest, 1, 1 + breath * 0.012 * rest);

    // --- Hands, where they'd like to be: at rest, talking, or at work
    if (time > nextManner || nextManner > time + 40) {
      const choice = Math.random();
      manner = nextManner === 0 && choice > 0.6 ? "loose" : choice < 0.42 ? "loose" : choice < 0.58 ? "clasped" : choice < 0.72 && bareBack ? "behind" : choice < 0.88 ? "hip" : "folded";
      nextManner = time + between(9, 22);
    }
    const chai = act === "pour" ? pouring(time) : null;
    const stroke = Math.sin(t * 1.45 + 0.4 * Math.sin(t * 1.45)), turnBack = Math.max(0, Math.sin(t * 0.35 + 1)) ** 8;
    limbs.forEach(({ side: s }, i) => {
      const h = hands[i];
      const fidget = drift(t * 1.1, seed + i * 17);
      let x = s * (0.205 * own.wide + fidget * 0.008) + lean * 0.012, y = -0.066 + Math.abs(fidget) * 0.008 + breath * 0.002, z = 0.045 + fidget * 0.02;
      let px = s * 0.55, py = 0, pz = -1, quick = 5;
      if (!act || act === "cheer") {
        if (manner === "clasped") [x, y, z, px, py, pz] = [s * 0.03, 0.0 + breath * 0.004, 0.185, s, -0.2, -0.45];
        else if (manner === "behind") [x, y, z, px, py, pz] = [s * 0.045, 0.02, -0.185, s, 0.1, 0.35];
        else if (manner === "hip" && s === (seed > 50 ? 1 : -1)) [x, y, z, px, py, pz] = [s * 0.185, 0.045, 0.045, s, 0.15, -0.55];
        else if (manner === "folded") [x, y, z, px, py, pz] = [-s * 0.07, 0.225 + s * 0.02 + breath * 0.005, 0.185 + s * 0.018, s, -0.9, 0.15];
      }
      if (act === "sit") {
        [x, y, z, px, py, pz] = seed % 3 < 1 ? [s * 0.27, 0.0, -0.1, s * 0.4, 0, -1] : seed % 3 < 2 ? [s * 0.045, 0.085, 0.27, s, -0.1, -0.3] : [s * 0.12, 0.08, 0.32 + fidget * 0.02, s * 0.8, -0.1, -0.6];
      } else if (act === "pot") {
        // Drawing the walls up, both hands together, fingers never still
        const pull = 0.5 - 0.5 * Math.cos(t * 0.9 + 0.5 * Math.sin(t * 0.45));
        [x, y, z] = [s * (0.145 + 0.02 * Math.sin(t * 0.9)) + drift(t * 5, i) * 0.004, 0.2 + pull * 0.1, 0.45 + drift(t * 4, i + 4) * 0.006];
        [px, py, pz] = [s, -0.7, -0.3];
        quick = 9;
      } else if (act === "iron") {
        [x, y, z] = s > 0 ? [0.12 + stroke * 0.17, 0.165 + turnBack * 0.07, 0.43 + 0.04 * Math.cos(t * 1.45)] : [-0.17 + turnBack * 0.1, 0.13, 0.4 + turnBack * 0.05];
        [px, py, pz] = [s, -0.4, -0.5];
        quick = 12;
      } else if (act === "water" && s > 0) {
        [x, y, z, px, py, pz] = [0.12 + drift(t * 0.9, seed) * 0.12, 0.215 + drift(t * 0.8, seed + 2) * 0.03, 0.46, s * 0.7, -0.6, -0.5];
      } else if (act === "hold") {
        [x, y, z, px, py, pz] = [s * 0.115, 0.27 + s * 0.03, 0.29, s, -0.8, -0.3];
      } else if (chai) {
        [x, y, z] = s > 0
          ? [0.27 + chai.high * 0.05, 0.4 + chai.high * 0.4 + chai.swirl * 0.03 * Math.sin(t * 11), 0.3 - chai.high * 0.02 + chai.swirl * 0.03 * Math.cos(t * 11)]
          : [0.075, 0.16 - chai.high * 0.05, 0.34];
        [px, py, pz] = s > 0 ? [s, -0.5, -0.2] : [s, -0.6, -0.1];
        quick = 14;
      }
      // Talking hands move from one gesture to the next, with pauses, not back and forth.
      const free = chat.x * (act === "pot" || act === "hold" || act === "cheer" || act === "scold" || act === "aghast" || act === "puzzled" || (act === "water" && s > 0) || act === "pour" ? 0 : 1);
      if (time > h.next || h.next > time + 4) {
        const lively = Math.random() < (s === (seed > 40 ? 1 : -1) ? 0.72 : 0.4);
        h.beat = { x: s * between(0.07, 0.27), y: between(0.12, 0.36), z: between(0.24, 0.38), on: lively ? between(0.75, 1) : between(0, 0.2) };
        h.next = time + between(0.4, 1.25);
      }
      const say = Math.min(1, free * 1.7) * h.beat.on;
      if (free > 0.02) {
        [x, y, z] = [lerp(x, h.beat.x, say), lerp(y, h.beat.y, say), lerp(z, h.beat.z, say)];
        [px, py, pz] = [lerp(px, s, say), lerp(py, -0.7, say), lerp(pz, -0.4, say)];
        quick = lerp(quick, 8.5, Math.min(1, free * 2));
      }
      if (act === "cheer") {
        const wave = Math.sin(t * 10.5 + i * 1.3);
        const apart = 0.025 + 0.085 * Math.max(0, Math.sin(t * 17));
        [x, y, z] = [s * lerp(0.2 + wave * 0.035, apart, clap), lerp(0.88 - dip * 0.22, 0.36, clap), lerp(0.1 + wave * 0.03, 0.3, clap)];
        [px, py, pz] = [s, lerp(-0.2, -0.8, clap), lerp(0.3, -0.3, clap)];
        quick = 24;
      }
      if (act === "scold") {
        [x, y, z] = s > 0 ? [0.17 + Math.sin(t * 9) * 0.035, 0.47 + Math.sin(t * 4.5) * 0.03, 0.36] : [-0.19, 0.045, 0.045];
        [px, py, pz] = s > 0 ? [0.8, -0.8, -0.1] : [s, 0.15, -0.55];
        quick = 14;
      } else if (act === "aghast") {
        [x, y, z] = [s * 0.125, 0.74 + breath * 0.01, 0.09];
        [px, py, pz] = [s, -0.1, 0.25];
        quick = 11;
      } else if (act === "puzzled" && s > 0) {
        [x, y, z] = [0.15 + Math.sin(t * 15) * 0.012, 0.7 + Math.sin(t * 15) * 0.018, -0.015];
        [px, py, pz] = [1, -0.1, 0.1];
        quick = 13;
      }
      // Hands for the idle moments
      const main = s > 0;
      let curl = 0.35, twist = 0;
      const put = (w: number, tx: number, ty: number, tz: number, ex: number, ey: number, ez: number, speed: number) => {
        if (w < 0.002) return;
        [x, y, z] = [lerp(x, tx, w), lerp(y, ty, w), lerp(z, tz, w)];
        [px, py, pz] = [lerp(px, ex, w), lerp(py, ey, w), lerp(pz, ez, w)];
        quick = lerp(quick, speed, w);
      };
      put(stretch.x, lerp(s * 0.022, s * 0.68, open), lerp(0.42, 0.56, open), lerp(0.5, -0.12, open), s * lerp(1, 0.2, open), lerp(-0.1, -0.2, open), lerp(0, -1, open), 7);
      put(sway.x, s * 0.185, 0.045, 0.045, s, 0.15, -0.55, 8);
      if (main) put(yawn.x, 0.02, 0.63, 0.185, 0.8, -0.7, 0.1, 7);
      else put(yawn.x, -0.42, 0.12, -0.12, -0.5, -0.4, -1, 5);
      if (main) put(doing.look.x, 0.29, 0.73, 0.23, 1, -0.2, -0.2, 7);
      // Two loops and a pull
      put(doing.lace.x, -0.085 + s * (0.028 + 0.035 * Math.max(0, Math.sin(idleTime * 5.2)) + 0.05 * smoothstep(idleTime, 2.5, 2.8)), -0.125 + 0.02 * Math.sin(idleTime * 5.2 + s), 0.34, s, 0.3, -0.5, 11);
      if (doing.pet.x > 0.002) {
        if (main) {
          if (m.idle?.reach) {
            // From the body's own space to the chest's
            fur.copy(m.idle.reach).divideScalar(scale).sub(hips.position).applyQuaternion(Q.copy(hips.quaternion).invert());
            fur.sub(torso.position).applyQuaternion(Q.copy(torso.quaternion).invert());
          }
          const along = Math.sin(idleTime * 2.7);
          put(doing.pet.x, fur.x + along * 0.09, fur.y + 0.035 + Math.max(0, -Math.cos(idleTime * 2.7)) * 0.035, fur.z, 1, 0.1, -0.4, 12);
          twist = doing.pet.x * 1.35;
          curl = lerp(curl, 0.12, doing.pet.x);
        } else put(doing.pet.x, -0.12, -0.03, 0.3, -1, 0, -0.3, 6);
      }
      curl = lerp(curl, 0.95, Math.max(sway.x, doing.lace.x));
      curl = lerp(curl, lerp(0.9, -0.12, open), stretch.x);
      curl = lerp(lerp(curl, 0.15 + 0.2 * h.beat.on, say), lerp(0.4, 1.25, run), go);
      if (m.air > 0.3) curl = 0;
      // Waist deep, elbows up and hands skimming the water
      put(wade, s * (0.4 + 0.05 * fidget), clamp(surface - hips.position.y, -0.05, 0.3) + 0.07, 0.17 - s * go * onto * 0.12, s, 0.1, -0.5, 7);
      if (swim > 0.002) {
        handAt(s, (crawl + i * 0.5) % 1, prone, t, paddle);
        put(swim, paddle.x, paddle.y, paddle.z, paddle.px, paddle.py, paddle.pz, lerp(12, 32, prone));
      }
      curl = lerp(curl, 0.14, Math.max(swim, wade));
      const { fingers, hand } = limbs[i];
      fingers.rotation.z = -s * (grip[i].curl.to(curl, 9, dt) - 0.35);
      hand.rotation.y = -s * grip[i].twist.to(twist, 7, dt);
      reach(i, dt, quick, x, y, z, px, py, pz);

      // Striding, arms swing from the shoulder against the legs, and the forearm trails a little.
      const swing = Math.cos(TAU * (phase + i * 0.5 + 0.5 - 0.02)), late = Math.cos(TAU * (phase + i * 0.5 + 0.5 - 0.085));
      const ahead = lerp(0.06 + 0.36 * swing * own.arms, 0.2 + 0.66 * swing * own.arms - 0.08 * cos(middle, 2), run);
      h.swungBend = lerp(0.3 + 0.16 * late, 1.68 + 0.24 * late, run);
      h.swung.setFromEuler(E.set(-ahead, -s * lerp(0.2, 0.42 + 0.3 * late, run), s * lerp(0.1, 0.24 - 0.1 * swing, run), "ZXY"));
    });
    limbs.forEach(({ side: s, arm, forearm }, i) => {
      const h = hands[i];
      arm.quaternion.slerpQuaternions(h.reached, h.swung, go * dry * (1 - wade));
      let bend = lerp(h.bend, h.swungBend, go * dry * (1 - wade));
      const loose = Math.max(m.air, landing.x * 0.55) * dry;
      if (loose > 0.01) {
        // Arms fly out for balance and come down last.
        const lead = s === leader ? -1 : 1;
        E.set(-(0.35 + lead * 0.45 * takeoff) + falling * 0.25, 0, s * (0.75 + falling * 0.45 + 0.07 * Math.sin(time * 13 + i * 2)), "ZXY");
        arm.quaternion.slerp(Q.setFromEuler(E), loose);
        bend = lerp(bend, 0.75 - falling * 0.25, loose);
      }
      forearm.rotation.x = -bend;
    });

    // --- Head: stays level and looks where it wants to while the body moves under it
    if (time > nextGlance || nextGlance > time + 8) {
      const far = Math.random() < 0.3;
      glance = { yaw: between(-1, 1) * (far ? 0.95 : 0.4) * lerp(1, 0.35, go), pitch: between(-0.12, 0.16) };
      nextGlance = time + (Math.random() < 0.3 ? between(0.5, 1.1) : between(1.8, 5));
      // People often blink as they look away.
      if (far) blink = Math.min(blink, time + 0.05);
    }
    let yaw = glance.yaw, pitch = glance.pitch, keen = 7;
    if (act === "pot" || act === "iron") [yaw, pitch] = [act === "iron" ? -stroke * -0.12 : 0, 0.4];
    else if (act === "water") [yaw, pitch] = [glance.yaw * 0.3, 0.38];
    else if (chai) [yaw, pitch] = [0.12, 0.18 - chai.high * 0.3];
    if (m.idle) {
      const { name, t: since } = m.idle;
      if (name === "pet") [yaw, pitch] = [0.06, 0.34];
      else if (name === "lace") [yaw, pitch] = [-0.12, 0.46];
      else if (name === "look") [yaw, pitch, keen] = [Math.sin(since * 1.15) * 0.75, -0.3, 4];
      else if (name === "yawn") [yaw, pitch] = [0, -0.26];
      else if (name === "stretch") [yaw, pitch] = [0, since < 2 ? 0.3 : -0.25];
      else [yaw, pitch] = [glance.yaw * 0.4, 0];
    }
    if (m.gaze) [yaw, pitch, keen] = [clamp(m.gaze.yaw, -1.15, 1.15) + drift(t * 1.3, seed) * 0.05, m.gaze.pitch, 8.5];
    // A nod with every point made
    const nod = chat.x * (0.05 * Math.sin(t * 4.1 + Math.sin(t * 1.7) * 2) + 0.05 * drift(t * 2.3, seed + 1));
    look.yaw.to(yaw, keen, dt);
    look.pitch.to(pitch, keen, dt);
    look.tilt.to(-look.yaw.x * 0.09 - lean * 0.03 + chat.x * drift(t * 1.7, seed + 6) * 0.14 + (act === "puzzled" ? 0.24 : 0), 5, dt);
    // The chest comes round a little way after the eyes do.
    torso.rotation.y += look.yaw.x * 0.22;
    if (seated) torso.rotation.set(act === "pot" ? 0.3 + breath * 0.008 : 0.05 + breath * 0.01 + wander * 0.035, look.yaw.x * 0.25 + wander * 0.04, drift(t * 0.7, seed + 8) * 0.04);
    if (act === "iron") {
      torso.rotation.x += 0.16;
      torso.rotation.y += stroke * 0.13;
    } else if (chai) {
      torso.rotation.x += -chai.high * 0.07;
      torso.rotation.z += -chai.high * 0.07;
    }
    head.rotation.set(
      look.pitch.x + nod - (hips.rotation.x + torso.rotation.x) * 0.72 + 0.03 * go * run * cos(middle - 0.06, 2) + landing.x * 0.15,
      look.yaw.x * 0.86 - (hips.rotation.y + torso.rotation.y - look.yaw.x * 0.22) * 0.9 * (seated ? 0.3 : 1),
      look.tilt.x - (hips.rotation.z + torso.rotation.z) * 0.8 - bank.x * 0.5,
      "YXZ",
    );
    if (swim > 0.001) {
      // Whatever the body does, the chin stays out of the water and the eyes on where it is going.
      const turned = aside.to(breathe < 0 ? 1 : 0, 6, dt) * prone * roll * 0.55;
      Q.setFromEuler(E.set(look.pitch.x * 0.5 - 0.06 * prone, look.yaw.x * lerp(0.86, 0.25, prone) + roll * 0.1 + turned, look.tilt.x - roll * 0.09, "YXZ"));
      head.quaternion.slerp(HEAD.copy(hips.quaternion).multiply(torso.quaternion).invert().multiply(Q), swim);
    }
    if (time > blink || blink > time + 8) blink = time + (Math.random() < 0.18 ? 0.28 : between(1.8, 5.2));
    const shut = Math.max(0, 1 - Math.abs(blink - time - 0.08) / 0.08);
    eyes.scale.y = 1 - 0.9 * Math.max(shut, smoothstep(yawn.x, 0.4, 0.9), smoothstep(stretch.x * open, 0.5, 0.95));

    // --- Feet
    limbs.forEach((l, i) => {
      const s = l.side, f = steps[i], p = (phase + i * 0.5) % 1;
      if (seated) {
        // Legs dangle, and now and then one of them swings
        const kick = act === "sit" ? Math.max(0, drift(t * 0.6, seed + i * 5) + 0.25) * Math.sin(t * 2.3 + i * 2.2) * 0.22 : 0;
        l.thigh.rotation.set(-1.41 + (act === "sit" ? drift(t * 0.5, seed + i) * 0.03 : 0), 0, s * (act === "pot" ? 0.32 : 0.05));
        l.shin.rotation.x = 1.36 + kick;
        l.foot.rotation.set(act === "sit" ? 0.22 + kick * 0.6 : 0.05, s * 0.12, 0);
        return;
      }
      // Standing: the leg without the weight has a soft knee and rests a little ahead.
      const idle = clamp(-lean * s, 0, 1);
      f.x = s * 0.092 * own.wide + s * idle * 0.02;
      f.y = idle * 0.012;
      f.z = s * (seed > 50 ? 0.03 : -0.03) + idle * 0.065;
      f.pitch = idle * 0.09;
      f.out = 0.16 + idle * 0.14;
      if (shuffle > 0.01) {
        const lift = Math.max(0, Math.sin(TAU * p));
        f.y += lift * 0.055 * shuffle;
        f.pitch += lift * 0.3 * shuffle;
      }
      if (go > 0.001) {
        stepAt(p, duty, travel * 0.36, travel * 0.64, "run", alt);
        const { y, z, pitch: tip } = alt;
        stepAt(p, duty, travel * 0.48, travel * 0.52, "walk", alt);
        f.x = lerp(f.x, s * lerp(0.066, 0.046, run), go);
        f.y = lerp(f.y, lerp(alt.y, y, run), go);
        f.z = lerp(f.z, lerp(alt.z, z, run), go);
        f.pitch = lerp(f.pitch, lerp(alt.pitch, tip, run), go);
        f.out = lerp(f.out, 0.07, go);
      }
      if (down > 0.001) {
        // Down on one knee, more or less
        f.x = lerp(f.x, s * 0.1, down);
        f.y = lerp(f.y, s < 0 ? 0 : 0.075, down);
        f.z = lerp(f.z, s < 0 ? 0.17 : -0.2, down);
        f.pitch = lerp(f.pitch, s < 0 ? 0 : 0.95, down);
      }
      if (hop > 0) {
        f.y += hop;
        f.pitch = lerp(f.pitch, 0.6, Math.min(1, hop * 10));
      }
      if (m.air > 0.001) {
        // Knee up and heel back on the way up; both feet reach for the ground on the way down.
        const first = s === leader, k = takeoff;
        const y = first ? lerp(lerp(0.2, 0.4, k), lerp(0.05, 0.13, k), falling) : lerp(lerp(0.13, 0.34, k), lerp(0.03, 0.15, k), falling);
        const z = first ? lerp(lerp(0.09, 0.24, k), lerp(0.06, 0.2, k), falling) : lerp(lerp(-0.12, -0.44, k), lerp(-0.05, -0.2, k), falling);
        f.y = lerp(f.y, y, m.air);
        f.z = lerp(f.z, z, m.air);
        f.pitch = lerp(f.pitch, first ? lerp(0.35, -0.05, falling) : lerp(0.95, 0.4, falling), m.air);
        f.x = lerp(f.x, s * 0.075, m.air);
      }
      plant(l, f);
      if (swim > 0.001) {
        legAt(s, kicking + i * Math.PI, prone, t, leg);
        l.thigh.rotation.x = lerp(l.thigh.rotation.x, leg.thigh, swim);
        l.thigh.rotation.z = lerp(l.thigh.rotation.z, leg.tip, swim);
        l.shin.rotation.x = lerp(l.shin.rotation.x, leg.shin, swim);
        l.foot.rotation.x = lerp(l.foot.rotation.x, leg.foot, swim);
        l.foot.rotation.z = lerp(l.foot.rotation.z, 0, swim);
      }
    });

    // --- The hat is a breath behind everything else.
    if (hat) {
      const lift = hips.position.y * (1 - m.air) - (m.rise ?? 0) * m.air * 0.05;
      const jolt = dt > 0 ? clamp((lift - lastLift) / dt, -2, 2) : 0;
      lastLift = lift;
      hat.rotation.x = -0.13 + brim.bounce(clamp(-v * 0.012 + jolt * 0.045, -0.16, 0.16), 15, 0.32, dt);
      hat.rotation.z = brimSide.bounce(clamp(-turn * 0.015 - bank.x * 0.4, -0.1, 0.1), 13, 0.35, dt);
    }
  };
}
