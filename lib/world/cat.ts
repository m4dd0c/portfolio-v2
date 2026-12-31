import * as THREE from "three";
import { Kit, newId } from "./kit";
import type { Solid } from "./physics";
import { R, standing as standOn, walk, type Walker } from "./planet";
import type { SavedCat } from "./save";

const FUR = "#625c6e";
/** The top of the head, the ears, the paws and the tip of the tail */
const BLACK = "#38313f";
const MUZZLE = "#777083";
const DARK = "#1f1722";

/** Metres of the player's path the cat stays behind. */
const LEAD = 1.25;
/** Out of its depth the cat floats, this far from the middle of the planet at the soles. */
const PADDLE = R - 0.17;
const SWIMS = R - 0.15;
const afloat = (p: THREE.Vector3) => (p.length() < PADDLE ? p.setLength(PADDLE) : p);

function createHead(material: THREE.Material) {
  const head = new THREE.Group();
  const mask = newId();
  const kit = new Kit()
    .ball(0.115, BLACK, { scale: [1.08, 0.92, 0.95], id: mask })
    .ball(0.098, FUR, { at: [0, -0.026, 0.022], scale: [1.08, 0.72, 0.96], ink: 0 })
    .ball(0.046, MUZZLE, { at: [0, -0.04, 0.084], scale: [1.15, 0.7, 0.7], ink: 0 })
    .ball(0.012, "#c98079", { at: [0, -0.018, 0.12], scale: [1.2, 0.8, 0.8], ink: 0 });
  for (const s of [-1, 1]) {
    kit.add(new THREE.ConeGeometry(0.052, 0.125, 4), BLACK, { at: [s * 0.068, 0.118, 0], rot: [0, Math.PI / 4, -s * 0.24], id: mask });
    kit.add(new THREE.ConeGeometry(0.028, 0.085, 3), "#a8757c", { at: [s * 0.068, 0.108, 0.026], rot: [0.05, 0, -s * 0.24], scale: [1, 1, 0.5], ink: 0 });
    for (const [y, end] of [[-0.03, -0.012], [-0.042, -0.05]]) kit.line([[s * 0.045, y, 0.1], [s * 0.1, y + 0.004, 0.1], [s * 0.165, end, 0.078]], 0.0028, "#d8cfd8", { ink: 0 }, 8);
  }
  const closed = new Kit();
  const open = new Kit();
  for (const s of [-1, 1]) {
    closed.ring(0.022, 0.0045, "#d8dd8a", { at: [s * 0.05, 0.022, 0.098], rot: [0, s * 0.4, Math.PI], ink: 0 }, Math.PI);
    open
      .ball(0.028, "#dfe27c", { at: [s * 0.05, 0.018, 0.087], scale: [1.05, 0.95, 0.8], rot: [0, 0, s * 0.25], ink: 0 })
      .ball(0.014, DARK, { at: [s * 0.052, 0.018, 0.105], scale: [0.55, 1.35, 0.6], ink: 0 });
  }
  const closedEyes = closed.mesh(material);
  const openEyes = open.mesh(material);
  head.add(kit.mesh(material), closedEyes, openEyes);
  return {
    head,
    eyes(isOpen: boolean) {
      openEyes.visible = isOpen;
      closedEyes.visible = !isOpen;
    },
  };
}

/** Curled up asleep, head towards +x. */
function createCurled(material: THREE.Material) {
  const group = new THREE.Group();
  const kit = new Kit()
    .ball(0.2, FUR, { scale: [1.3, 0.72, 0.95], at: [0, 0.13, 0] })
    .ball(0.13, FUR, { scale: [1, 0.85, 1.1], at: [-0.17, 0.11, 0.05] });
  kit.line([[-0.26, 0.08, 0], [-0.27, 0.06, 0.16], [-0.08, 0.05, 0.24], [0.1, 0.055, 0.23]], 0.036, FUR);
  kit.ball(0.042, BLACK, { at: [0.11, 0.055, 0.23] });
  const body = kit.mesh(material);
  const { head, eyes } = createHead(material);
  head.position.set(0.24, 0.13, 0.1);
  eyes(false);
  group.add(body, head);
  return {
    group,
    update(time: number) {
      const breath = Math.sin(time * 1.7);
      body.scale.set(1 + breath * 0.008, 1 + breath * 0.035, 1);
      head.position.y = 0.13 + breath * 0.003;
      head.rotation.set(0.35, 0.35, -0.25);
    },
  };
}

const { lerp, clamp, smoothstep } = THREE.MathUtils;
const ease = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);

/** How the cat holds itself. Everything is 0 to 1 unless it says otherwise. */
type Pose = {
  sit: number;
  /** Flat to the ground, about to pounce. */
  crouch: number;
  /** Rolled over with its paws in the air. */
  flop: number;
  /** Licking a front paw, or swatting with it. */
  groom: number;
  bat: number;
  /** Rubbing up against a hand. */
  rub: number;
  /** Paddling along with its chin up. */
  swim: number;
  /** Where to look, relative to the way it faces. */
  gaze: { yaw: number; pitch: number } | null;
};
const POSE: Pose = { sit: 0, crouch: 0, flop: 0, groom: 0, bat: 0, rub: 0, swim: 0, gaze: null };

const THIGH = 0.122, SHIN = 0.112, SOLE = 0.028;

/** Up and about, facing +z. */
function createStanding(material: THREE.Material) {
  const group = new THREE.Group();
  const fur = newId();
  const body = new THREE.Group();
  body.rotation.order = "YXZ";
  const kit = new Kit().add(new THREE.CapsuleGeometry(0.088, 0.25, 8, 16), FUR, { rot: [Math.PI / 2, 0, 0], id: fur });
  kit.ball(0.072, FUR, { at: [0, 0.035, 0.16], scale: [0.9, 1.1, 0.9], id: fur });
  const trunk = kit.mesh(material);
  body.add(trunk);
  const { head, eyes } = createHead(material);
  head.scale.setScalar(0.92);
  head.rotation.order = "YXZ";
  eyes(true);
  body.add(head);

  /** A stolen fish, held crosswise in the mouth. */
  const fish = new Kit()
    .ball(0.045, "#8fb4c4", { scale: [2.1, 1, 0.55] })
    .cut([[0, 0], [0.06, 0.045], [0.045, 0], [0.06, -0.045]], 0.012, "#6d93a6", { at: [0.085, 0, 0] })
    .ball(0.008, "#ffffff", { at: [-0.06, 0.012, 0.02], ink: 0 }).ball(0.004, DARK, { at: [-0.061, 0.012, 0.027], ink: 0 })
    .mesh(material);
  fish.position.set(0.02, -0.07, 0.125);
  fish.scale.setScalar(1.4);
  fish.visible = false;
  head.add(fish);

  // The tail is a chain, so a flick at the root travels to the tip.
  const tail: THREE.Group[] = [];
  for (let i = 0; i < 5; i++) {
    const link = new THREE.Group();
    link.position.set(0, i ? 0.086 : 0.04, i ? 0 : -0.2);
    link.add(new Kit().add(new THREE.CapsuleGeometry(0.0225 - i * 0.0012, 0.086, 5, 10), i < 4 ? FUR : BLACK, { at: [0, 0.043, 0], id: fur, ink: 0.8 }).mesh(material));
    (tail[i - 1] ?? body).add(link);
    tail.push(link);
  }

  const legs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([sx, sz]) => {
    const thigh = new THREE.Group(), shin = new THREE.Group(), paw = new THREE.Group();
    thigh.position.set(sx * 0.055, -0.02, sz * 0.14);
    shin.position.y = -THIGH;
    paw.position.y = -SHIN;
    const upper = new Kit().add(new THREE.CapsuleGeometry(0.03, THIGH - 0.02, 5, 10), FUR, { at: [0, -THIGH / 2, 0], id: fur });
    if (sz < 0) upper.ball(0.058, FUR, { at: [sx * 0.008, -0.03, 0.008], scale: [0.62, 1.25, 1.05], id: fur });
    else upper.ball(0.046, FUR, { at: [sx * 0.004, -0.02, 0], scale: [0.62, 1.3, 0.95], id: fur });
    thigh.add(upper.mesh(material), shin);
    shin.add(new Kit().add(new THREE.CapsuleGeometry(0.0235, SHIN - 0.015, 5, 10), FUR, { at: [0, -SHIN / 2, 0], id: fur }).mesh(material), paw);
    paw.add(new Kit().ball(0.031, BLACK, { at: [0, -0.008, 0.012], scale: [0.95, 0.66, 1.3], ink: 0.8 }).mesh(material));
    body.add(thigh);
    return { sx, sz, thigh, shin, paw };
  });
  group.add(body);

  const now = { ...POSE, air: 0, go: 0, gallop: 0, yaw: 0, pitch: 0, turn: 0 };
  let phase = 0, stroke = 0, blink = 2, ears = 0;
  const lag = [0, 0, 0, 0, 0];
  const foot = new THREE.Vector3(), root = new THREE.Vector3();
  const back = new THREE.Vector3();
  return {
    group,
    fish,
    /** The top of the shoulders, where a hand goes. */
    back: () => back,
    update(time: number, dt: number, speed: number, turn: number, happy: number, air: number, rise: number, pose: Pose, onStroke: () => void) {
      for (const key of ["sit", "crouch", "flop", "groom", "bat", "rub", "swim"] as const) now[key] += (pose[key] - now[key]) * ease(key === "bat" ? 16 : key === "crouch" ? 10 : 6.5, dt);
      now.air += (air - now.air) * ease(18, dt);
      now.go += ((speed > 0.08 ? 1 : 0) - now.go) * ease(12, dt);
      now.gallop += (smoothstep(speed, 2, 3.2) - now.gallop) * ease(8, dt);
      now.turn += (clamp(turn, -5, 5) - now.turn) * ease(8, dt);
      const { sit, crouch, flop, groom, bat, rub, swim, go, gallop } = now;

      // Trotting, opposite legs move together. Galloping, the back pair pushes and the front pair reaches.
      const duty = lerp(0.56, 0.3, gallop), reach = Math.min(0.09 + speed * 0.055, lerp(0.17, 0.27, gallop));
      const cycle = clamp(reach / (duty * Math.max(speed, 0.2)), 0.2, 0.9);
      phase = (phase + (dt / cycle) * go) % 1;
      const step = speed * cycle * duty;
      const beat = Math.sin(phase * Math.PI * 2), after = Math.cos(phase * Math.PI * 2);
      const wiggle = crouch * (0.5 + 0.5 * Math.sin(time * 1.9)) * Math.sin(time * 15);

      const low = lerp(0.262, 0.155, crouch);
      body.position.set(
        0,
        lerp(lerp(low, 0.162, sit), 0.1, flop) + go * (gallop * 0.03 * after + (1 - gallop) * 0.007 * Math.sin(phase * Math.PI * 4)) + rub * 0.012 * Math.sin(time * 2.4),
        -crouch * 0.02,
      );
      body.rotation.set(
        -0.78 * sit + go * gallop * 0.15 * beat + crouch * 0.1 - now.air * clamp(rise * 0.16, -0.5, 0.5),
        wiggle * 0.1 + rub * 0.12 * Math.sin(time * 1.3),
        flop * (2.35 + 0.35 * Math.sin(time * 1.7)) + go * now.turn * -0.05 + wiggle * 0.05 + rub * 0.13 * Math.sin(time * 1.3 + 0.5),
      );
      if (swim > 0.001) {
        // Quick little strokes, slower on the spot, never quite even
        const before = stroke;
        stroke += dt * (1.25 + 0.75 * go + 0.12 * Math.sin(time * 0.9));
        if (swim > 0.6 && Math.floor(stroke) !== Math.floor(before)) onStroke();
        const beat = stroke * Math.PI * 2;
        // The rump hangs low, and the whole cat rocks from paw to paw.
        body.position.y = lerp(body.position.y, 0.118 + 0.011 * Math.sin(time * 1.6) + 0.007 * Math.sin(beat * 2), swim);
        body.position.z *= 1 - swim;
        body.rotation.x = lerp(body.rotation.x, -0.36 + 0.06 * go + 0.035 * Math.sin(beat * 2 + 0.8), swim);
        body.rotation.y = lerp(body.rotation.y, 0.07 * Math.sin(beat - 0.6), swim);
        body.rotation.z = lerp(body.rotation.z, 0.1 * Math.sin(beat) - now.turn * 0.07, swim);
      }
      // The spine bunches up and stretches out
      const spring = go * gallop * (1 - swim);
      trunk.scale.set(1, 1 + spring * 0.05 * after, 1 - spring * 0.09 * after);
      const pitch = body.rotation.x, cp = Math.cos(pitch), sp = Math.sin(pitch);

      legs.forEach(({ sx, sz, thigh, shin, paw }, i) => {
        const front = sz > 0;
        const trot = i === 0 || i === 3 ? 0 : 0.5, bound = (front ? 0.5 : 0) + (sx > 0 ? 0.09 : 0);
        const p = (((phase + lerp(trot, bound, Math.round(gallop))) % 1) + 1) % 1;
        // Where this paw wants to be, from the ground up
        let z = sz * 0.14 + lerp(front ? 0.004 : -0.01, front ? 0.03 : 0.1, sit) + crouch * (front ? 0.05 : 0.02), y = 0;
        if (p < duty) z += go * lerp(step / 2, -step / 2, p / duty);
        else {
          const t = (p - duty) / (1 - duty);
          z += go * lerp(-step / 2, step / 2, smoothstep(t, 0, 0.92));
          y += go * Math.sin(t * Math.PI) * lerp(0.045, 0.085, gallop);
        }
        if (now.air > 0.01) {
          // Reaching ahead with the front, trailing the back
          z = lerp(z, sz * 0.14 + (front ? 0.12 : rise > 0 ? -0.12 : 0.03), now.air);
          y = lerp(y, front ? 0.09 : 0.05, now.air);
        }
        const busy = front && sx > 0 ? Math.max(groom, bat) : 0;
        if (busy > 0.01) {
          const lick = groom >= bat;
          z = lerp(z, lick ? 0.215 : 0.26 + 0.05 * Math.sin(time * 17), busy);
          y = lerp(y, lick ? 0.25 + 0.022 * Math.sin(time * 7) : 0.09 + 0.07 * Math.max(0, Math.sin(time * 17 + 1.4)), busy);
        }
        root.set(0, thigh.position.y, thigh.position.z);
        const dy = y + SOLE - body.position.y, dz = z - body.position.z;
        // Undo the tilt of the body, then bend elbows back and knees forward
        foot.set(0, dy * cp + dz * sp, -dy * sp + dz * cp).sub(root);
        const bendWay = front ? -1 : 1, down = -foot.y;
        const far = clamp(Math.hypot(down, foot.z), 0.05, THIGH + SHIN - 0.001);
        const inside = Math.acos(clamp((THIGH ** 2 + SHIN ** 2 - far ** 2) / (2 * THIGH * SHIN), -1, 1));
        const lead = Math.acos(clamp((THIGH ** 2 + far ** 2 - SHIN ** 2) / (2 * THIGH * far), -1, 1));
        // On its back, all four paws paddle at nothing in particular.
        const paddle = Math.sin(time * (3.1 + i * 0.4) + i * 1.9);
        thigh.rotation.x = lerp(-(Math.atan2(foot.z, down) + bendWay * lead), front ? -0.5 + paddle * 0.35 : 0.2 + paddle * 0.3, flop);
        shin.rotation.x = lerp(bendWay * (Math.PI - inside), front ? -1.1 + paddle * 0.4 : 1.2 - paddle * 0.4, flop);
        paw.rotation.x = lerp(-(thigh.rotation.x + shin.rotation.x) - pitch + (p > duty ? go * 0.7 * Math.sin(((p - duty) / (1 - duty)) * Math.PI) : 0), 0.4, Math.max(flop, busy));
        if (swim > 0.001) {
          // Reach out in front with an open paw, pull down and back, fold it up and bring it round again. The back legs do the same, smaller and later.
          const a = stroke * Math.PI * 2 + (sx > 0 ? Math.PI : 0) + (front ? 0 : 2.2), pull = Math.cos(a);
          thigh.rotation.x = lerp(thigh.rotation.x, front ? -0.6 + 0.68 * Math.sin(a) : 0.25 + 0.5 * Math.sin(a), swim);
          shin.rotation.x = lerp(shin.rotation.x, front ? -0.45 + 0.42 * pull : 0.85 - 0.5 * pull, swim);
          paw.rotation.x = lerp(paw.rotation.x, 0.35 - 0.5 * Math.sin(a - 0.7), swim);
        }
      });

      // Eyes on whatever it is up to; otherwise looking about, and holding still in between
      const idle = Math.sin(time * 0.31) + 0.6 * Math.sin(time * 0.83 + 1);
      const yaw = pose.gaze ? clamp(pose.gaze.yaw, -1.2, 1.2) : clamp(idle * 1.4, -0.7, 0.7) * (1 - go * 0.8);
      const nod = pose.gaze?.pitch ?? 0;
      now.yaw += (yaw - now.yaw) * ease(9, dt);
      now.pitch += (nod - now.pitch) * ease(9, dt);
      // Swimming, the neck is stretched to keep the chin dry.
      head.position.set(0, lerp(0.115, 0.05, crouch) - groom * 0.02 + swim * 0.012, lerp(0.235, 0.25, crouch) + swim * 0.012);
      head.rotation.set(
        -pitch * 0.92 + now.pitch - happy * 0.32 + groom * (0.42 + 0.1 * Math.sin(time * 7)) - go * gallop * 0.05 * beat,
        now.yaw * (1 - groom * 0.7) + groom * 0.3,
        swim * -0.05 * Math.sin(stroke * Math.PI * 2 - 0.5) + happy * 0.22 * Math.sin(time * 2.6) + flop * 0.3 * Math.sin(time * 2.1) - now.yaw * 0.12,
      );

      // Up like a flag when pleased, out behind at speed, lashing when plotting something
      const plot = Math.max(crouch, bat);
      const lift = lerp(lerp(lerp(-0.35, -1.25, go * gallop), -1.2, plot), -0.2, Math.max(happy, rub) * (1 - sit));
      const lash = Math.sin(time * lerp(1.5, 6.5, plot)) * lerp(0.22, 0.42, plot) - now.turn * 0.1;
      lag.forEach((_, i) => {
        lag[i] += ((i ? lag[i - 1] : lash) - lag[i]) * ease(lerp(9, 18, plot), dt);
        // Sitting, it lies along the ground and curls round to the side.
        const raise = i === 0 ? lift - pitch : lerp(0.24, 0.1, go * gallop) - (i === 4 ? happy * 0.4 : 0);
        if (swim > 0.001) {
          // The tail stands out of the water and steers.
          const steer = Math.sin(time * 2.6 - i * 0.75) * (0.1 + i * 0.05) - now.turn * 0.07;
          tail[i].rotation.set(lerp(raise, i ? -0.06 + i * 0.13 : -1.1 - pitch, swim), 0, lerp(lag[i] * (i ? 0.8 : 0.5), steer, swim));
          return;
        }
        tail[i].rotation.set(lerp(raise, i === 0 ? -1.5 - pitch : 0, sit), 0, lerp(lag[i] * (i ? 0.8 : 0.5), 0.42 + lag[i] * (0.2 + i * 0.12), sit));
      });

      if (time > blink || blink > time + 9) blink = time + 0.13 + 2 + Math.random() * 4;
      ears = blink - time;
      eyes(happy < 0.4 && ears > 0.13 && !(groom > 0.6));
      back.set(0, body.position.y + 0.085, 0.09);
    },
  };
}

/** What the cat can see of the world each frame. */
type Around = {
  player: THREE.Vector3;
  playerSpeed: number;
  /** The way the player faces, along the ground. */
  ahead: THREE.Vector3;
  ball: { position: THREE.Vector3; hit(direction: THREE.Vector3, speed: number): void };
};
/** A trick runs a frame at a time: every `yield` gives back the seconds since the last one. */
type Trick = Generator<void, void, number>;

/**
 * Sleeps on the scooter until you come close, then hops down and follows, in its own way. Following, it
 * walks the exact path you walked, so it never needs to find its way around walls. Between times it gets
 * up to things. All positions are in the planet's own space.
 */
export function createCat(material: THREE.Material, solids: Solid[][], bed: { p: THREE.Vector3; q: THREE.Quaternion }, onSplash: (p: THREE.Vector3, along: THREE.Vector3) => void, saved?: SavedCat | null) {
  const object = new THREE.Group();
  const curled = createCurled(material);
  const standing = createStanding(material);
  object.add(curled.group, standing.group);
  object.position.copy(bed.p);
  object.quaternion.copy(bed.q);
  const at = object.position;

  const heart = new Kit()
    .cut([[0, -0.09], [0.09, 0.01], [0.085, 0.065], [0.045, 0.08], [0, 0.045], [-0.045, 0.08], [-0.085, 0.065], [-0.09, 0.01]], 0.03, "#e0445a", { glow: 0.6 })
    .mesh(material);
  heart.castShadow = false;
  object.add(heart);
  /** The fish, once it has been laid at your feet */
  const loot = new THREE.Mesh(standing.fish.geometry, material);
  loot.scale.setScalar(1.4);
  loot.castShadow = true;
  loot.visible = false;

  let state: "asleep" | "hopping" | "following" | "tricks" = "asleep";
  let trail: THREE.Vector3[] = [];
  let hop = 0;
  const landing = new THREE.Vector3();
  let still = 0, happy = 0, pettedUntil = -1, pace = 0, lead = LEAD, turning = 0, napping = false;
  const facing = new THREE.Quaternion(), before = new THREE.Quaternion();
  const step = new THREE.Vector3(), way = new THREE.Vector3(), up = new THREE.Vector3(), nose = new THREE.Vector3(), from = new THREE.Vector3();
  const splash = new THREE.Vector3(), heading = new THREE.Vector3();
  const body: Walker = { p: at, vy: 0, grounded: true };

  let trick: Trick | null = null, trickName = "", nextTrick = 3, last = "";
  /** The cat's own path since it left yours, for finding its way back. */
  let crumbs: THREE.Vector3[] = [];
  if (saved) {
    // Already up: carry on after the player from wherever it had got to.
    at.copy(saved.p);
    object.quaternion.copy(saved.q);
    trail = saved.trail.length ? saved.trail : [saved.p.clone()];
    state = "following";
  }
  const pose: Pose = { ...POSE };
  let world: Around;
  let call: { spot: THREE.Vector3; along: THREE.Vector3; ready: boolean; failed: boolean } | null = null;

  const turn = (direction: THREE.Vector3, amount: number) => object.quaternion.slerp(standOn(at, direction, facing), amount);
  /** Along the ground from the cat to somewhere, with the distance as its length. */
  const towards = (p: THREE.Vector3, out: THREE.Vector3) => {
    up.copy(at).normalize();
    out.copy(p).sub(at);
    return out.addScaledVector(up, -out.dot(up));
  };
  /** Runs towards `direction`, turning in a curve. Returns how much of the step really happened. */
  const roam = (direction: THREE.Vector3, speed: number, dt: number) => {
    turn(direction, ease(9, dt));
    pace += (speed - pace) * ease(7, dt);
    up.copy(at).normalize();
    nose.set(0, 0, 1).applyQuaternion(object.quaternion);
    from.copy(at);
    const on = Math.max(0.25, nose.dot(step.copy(direction).normalize()));
    walk(body, nose.multiplyScalar(pace * on), dt, 0.13, 0.3, solids);
    if (at.length() < PADDLE) at.setLength(PADDLE);
    if (at.distanceTo(crumbs[crumbs.length - 1] ?? from) > 0.1) crumbs.push(at.clone());
    const wanted = pace * on * dt;
    return wanted > 1e-5 ? from.distanceTo(at) / wanted : 1;
  };
  const rest = (dt: number) => {
    pace = 0;
    walk(body, nose.set(0, 0, 0), dt, 0.13, 0.3, solids);
    if (at.length() < PADDLE) at.setLength(PADDLE);
  };
  /** Keeps its eyes on something, and turns to it if asked. */
  const watch = (p: THREE.Vector3, dt: number, follow = 0) => {
    towards(p, way);
    if (follow && way.lengthSq() > 0.001) turn(way, ease(follow, dt));
    way.applyQuaternion(before.copy(object.quaternion).invert());
    pose.gaze = { yaw: Math.atan2(way.x, way.z), pitch: way.length() < 0.8 ? 0.15 : -0.2 };
  };

  function* wait(seconds: number, each: (dt: number, t: number) => void): Trick {
    for (let t = 0; t < seconds; ) {
      const dt = yield;
      t += dt;
      rest(dt);
      each(dt, t);
    }
  }
  function* sprint(seconds: number, speed: number, steer: (dt: number) => void, until = () => false): Trick {
    let stuck = 0;
    for (let t = 0; t < seconds && stuck < 0.25 && !until(); ) {
      const dt = yield;
      t += dt;
      steer(dt);
      stuck = roam(way, speed, dt) < 0.35 && t > 0.15 ? stuck + dt : 0;
    }
  }
  /** A leap at something on the ground. */
  function* leap(target: () => THREE.Vector3, short: number): Trick {
    const distance = Math.max(0, towards(target(), way).length() - short);
    body.vy = 2.1;
    body.grounded = false;
    pace = distance / 0.28;
    let t = 0;
    do {
      const dt = yield;
      t += dt;
      towards(target(), way);
      roam(way, way.length() > short ? distance / 0.28 : 0, dt);
    } while (!body.grounded && t < 0.7);
  }

  const TRICKS: Record<string, () => Trick> = {
    /** Goes completely mad for a few seconds. */
    *zoomies() {
      let round = Math.random() < 0.5 ? 1 : -1, stuck = 0;
      const wide = 1.4 + Math.random() * 0.8, length = 3 + Math.random() * 1.6;
      yield* wait(0.45, (dt) => { pose.crouch = 1; watch(world.player, dt); });
      for (let t = 0; t < length; ) {
        const dt = yield;
        t += dt;
        towards(world.player, way);
        const d = way.length();
        up.copy(at).normalize();
        step.crossVectors(up, way).setLength(round);
        way.setLength((d - wide) * 1.1).add(step);
        stuck = roam(way, 4.9, dt) < 0.4 ? stuck + dt : Math.max(0, stuck - dt);
        if (stuck > 0.15) { round = -round; stuck = 0; }
        if (body.grounded && Math.random() < dt * 0.7) { body.vy = 2.2; body.grounded = false; }
      }
      // As if nothing had happened
      yield* wait(2.2, (dt, t) => { pose.sit = 1; if (t < 1.2) watch(world.player, dt, 5); else pose.gaze = { yaw: 1.1, pitch: -0.1 }; });
    },
    /** Your feet, seen from down there, are prey. */
    *ambush() {
      yield* sprint(1.6, 2.6, () => towards(world.player, way).negate(), () => towards(world.player, step).length() > 1.7);
      yield* wait(1.7, (dt) => { pose.crouch = 1; watch(world.player, dt, 7); });
      yield* leap(() => world.player, 0.33);
      yield* wait(1.1, (dt) => { pose.bat = 1; pose.crouch = 0.35; watch(world.player, dt, 9); });
      const aside = Math.random() < 0.5 ? 1 : -1;
      yield* sprint(0.9, 4.4, () => {
        towards(world.player, way).negate();
        step.crossVectors(up, way).multiplyScalar(aside * 0.8);
        way.add(step);
      });
      yield* wait(1.6, (dt) => { pose.sit = 1; watch(world.player, dt, 6); });
    },
    /** Lies down exactly where you were about to go. */
    *flop() {
      const spot = world.player.clone().addScaledVector(world.ahead, 0.95);
      yield* sprint(2.5, 1.7, () => towards(spot, way), () => towards(spot, step).length() < 0.15);
      yield* wait(5, (_, t) => { pose.flop = t < 4.4 ? 1 : 0; });
    },
    *groom() {
      yield* wait(4.4, (_, t) => { pose.sit = 1; pose.groom = t > 0.5 && t < 3.9 ? 1 : 0; });
    },
    *cricket() {
      for (let shots = 0; shots < 3 && towards(world.ball.position, step).length() < 6; shots++) {
        yield* sprint(3, 2.4, () => towards(world.ball.position, way), () => towards(world.ball.position, step).length() < 0.95);
        yield* wait(0.9, (dt) => { pose.crouch = 1; watch(world.ball.position, dt, 8); });
        yield* leap(() => world.ball.position, 0.24);
        yield* wait(0.18, () => { pose.bat = 1; });
        if (towards(world.ball.position, way).length() < 0.6) world.ball.hit(way, 2.2 + Math.random() * 1.4);
      }
    },
    /** Comes back from somewhere with somebody's dinner. */
    *steal() {
      const a = Math.random() * 6.3;
      up.copy(at).normalize();
      const off = world.ahead.clone().applyAxisAngle(up, a);
      yield* sprint(1.3, 5, () => way.copy(off));
      yield* wait(0.5, () => { pose.crouch = 0.8; });
      standing.fish.visible = true;
      loot.visible = false;
      yield* sprint(5, 3, () => towards(world.player, way), () => towards(world.player, step).length() < 0.75);
      yield* wait(0.5, (dt) => { pose.sit = 0.6; watch(world.player, dt, 6); });
      standing.fish.visible = false;
      loot.visible = true;
      loot.position.copy(at).addScaledVector(nose.set(0, 0, 1).applyQuaternion(object.quaternion), 0.32);
      loot.position.setLength(at.length() + 0.025);
      loot.quaternion.copy(object.quaternion).multiply(before.setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0.4)));
      yield* wait(3, (dt) => { pose.sit = 1; watch(world.player, dt, 6); });
    },
    *nap() {
      yield* wait(0.8, () => { pose.crouch = 1; });
      napping = true;
      yield* wait(8 + Math.random() * 7, () => {});
      napping = false;
      yield* wait(0.8, () => { pose.crouch = 0.6; });
    },
    /** Overtakes you just to sit down in your way. */
    *overtake() {
      const goal = () => step.copy(world.player).addScaledVector(world.ahead, 3.2);
      yield* sprint(1.7, 7, () => towards(goal(), way), () => towards(goal(), way).length() < 0.4);
      yield* wait(1.3, (dt) => { pose.sit = 1; watch(world.player, dt, 9); });
    },
    /** Comes when called, for once, and stands where a hand can reach. */
    *come() {
      const mine = call!;
      yield* sprint(3.2, 2.3, () => towards(mine.spot, way), () => towards(mine.spot, step).length() < 0.12);
      if (towards(mine.spot, step).length() > 0.4) {
        mine.failed = true;
        return;
      }
      for (let t = 0; call === mine && t < 9; ) {
        const dt = yield;
        t += dt;
        pace = 0;
        const height = at.length();
        at.lerp(mine.spot, ease(6, dt)).setLength(height);
        turn(mine.along, ease(6, dt));
        mine.ready = t > 0.4;
        pose.rub = 1;
        if (mine.ready) happy = Math.min(1, happy + dt * 3);
      }
    },
  };
  /** What a bored cat does, and how often. */
  const BAG: [string, number][] = [["zoomies", 3], ["ambush", 4], ["flop", 2.5], ["groom", 2], ["cricket", 3], ["steal", 2], ["nap", 1.2]];
  const choose = () => {
    const near = towards(world.ball.position, step).length() < 6;
    const options = BAG.filter(([name]) => name !== last && (name !== "cricket" || near));
    let roll = Math.random() * options.reduce((sum, [, w]) => sum + w, 0);
    return options.find(([, w]) => (roll -= w) <= 0)?.[0] ?? "groom";
  };

  const start = (name: string) => {
    if (state !== "tricks") crumbs = [at.clone()];
    state = "tricks";
    trickName = last = name;
    napping = false;
    standing.fish.visible = false;
    body.grounded = true;
    body.vy = 0;
    trick = TRICKS[name]();
    trick.next();
  };
  /** The way back to the player: its own steps in reverse, leaving out every loop. */
  const wayBack = () => {
    const path = [...crumbs.slice().reverse(), ...trail];
    let nearest = 0;
    path.forEach((p, i) => { if (p.distanceTo(at) < 0.45) nearest = i; });
    return path.slice(nearest);
  };
  /** Gives up on the trick and goes back on to the player's path. */
  const rejoin = () => {
    trick = null;
    trickName = "";
    napping = false;
    standing.fish.visible = false;
    state = "following";
    still = 0;
    trail = wayBack();
    crumbs = [];
    nextTrick = 2.5 + Math.random() * 5;
  };

  const wake = (player: THREE.Vector3) => {
    // Jump off sideways, clear of the wheels, on whichever side the player is.
    const side = new THREE.Vector3(0, 0, 1).applyQuaternion(bed.q);
    const left = step.copy(player).sub(bed.p).dot(side) < 0;
    landing.copy(bed.p).addScaledVector(side, left ? -0.8 : 0.8).setLength(R + (left ? 0.15 : 0));
    trail = [landing.clone(), player.clone()];
    hop = 0;
    state = "hopping";
  };

  return {
    object,
    loot,
    get trick() {
      return trickName;
    },
    get awake() {
      return state !== "asleep" && state !== "hopping";
    },
    /** Enough to put it back where it is, or null if it has never left its bed. */
    get saved(): SavedCat | null {
      if (state === "asleep") return null;
      return { p: state === "hopping" ? landing : at, q: object.quaternion, trail: state === "tricks" ? wayBack() : trail };
    },
    /** For when no hand can reach it. */
    pet(time: number, player: THREE.Vector3) {
      pettedUntil = time + 1.8;
      still = 0;
      if (state === "asleep") wake(player);
    },
    /** Asks the cat over. It stands at `spot`, pointing along `along`, until it is let go. */
    come(spot: THREE.Vector3, along: THREE.Vector3) {
      call = { spot: spot.clone(), along: along.clone(), ready: false, failed: false };
      start("come");
      return call;
    },
    letGo() {
      call = null;
    },
    /** Where a hand would go, on the planet. */
    nape(out: THREE.Vector3) {
      return out.copy(standing.back()).applyQuaternion(object.quaternion).add(at);
    },
    update(around: Around, time: number, dt: number) {
      world = around;
      const { player } = around;
      let speed = 0, air = 0;
      Object.assign(pose, POSE);
      before.copy(object.quaternion);
      const was = nose.set(0, 0, 1).applyQuaternion(before).clone();
      if (state === "asleep" && player.distanceTo(bed.p) < 2.2) wake(player);
      if (state !== "asleep" && afloat(step.copy(player)).distanceTo(trail[trail.length - 1]) > 0.12) trail.push(afloat(player.clone()));

      if (state === "hopping") {
        hop = Math.min(1, hop + dt * 2.2);
        const height = lerp(bed.p.length(), landing.length(), hop) + Math.sin(hop * Math.PI) * 0.35;
        at.lerpVectors(bed.p, landing, hop).setLength(height);
        turn(step.copy(landing).sub(bed.p), ease(12, dt));
        air = hop < 0.95 ? 1 : 0;
        body.vy = Math.cos(hop * Math.PI) * 2;
        if (hop === 1) state = "following";
      } else if (state === "following") {
        let remaining = 0;
        let previous = at;
        for (const p of trail) {
          remaining += p.distanceTo(previous);
          previous = p;
        }
        // Never quite at heel: now dawdling, now catching up in a rush
        lead += (LEAD + (player.length() < R - 0.9 ? (around.playerSpeed > 0.5 ? 1.1 : 0.55) : 0) + 0.55 * Math.sin(time * 0.43) + 0.35 * Math.sin(time * 1.1) - lead) * ease(1.5, dt);
        // Afloat there is no rushing, and it glides a little.
        const swims = at.length() < SWIMS;
        pace += ((remaining > lead ? Math.min((remaining - lead) * (swims ? 1.4 : 3.2), swims ? 2.5 : 6.8) : 0) - pace) * ease(swims ? 2.5 : 10, dt);
        speed = pace > 0.06 ? pace : 0;
        let budget = speed * dt;
        while (budget > 0 && trail.length > 1) {
          step.copy(trail[0]).sub(at);
          const d = step.length();
          if (d > 0.01) turn(step, ease(swims ? 4 : 10, dt));
          if (d <= budget) at.copy(trail.shift()!);
          else at.addScaledVector(step, budget / d);
          budget -= d;
        }
        still = speed > 0.05 ? 0 : still + dt;
        if (speed <= 0.05) {
          // If you stop mid-jump the trail can end in the air: settle to your level.
          at.setLength(at.length() + (Math.max(player.length(), PADDLE) - at.length()) * ease(8, dt));
        }
        const dry = at.length() > R - 0.03;
        if (still > 0.9 && dry) {
          pose.sit = 1;
          if (still < 2.4) watch(player, dt);
        }
        nextTrick -= dt * (around.playerSpeed > 3 ? 0.45 : 1);
        if (nextTrick < 0 && dry && player.length() > R - 0.03) {
          if (around.playerSpeed > 3) start("overtake");
          else if (still > 1.2) start(choose());
        }
      } else if (state === "tricks" && trick) {
        const gone = towards(player, step).length();
        // Left behind: whatever it was, it can wait.
        const over = trick.next(dt).done || gone > 7 || (around.playerSpeed > 1.5 && gone > 2.4 && trickName !== "overtake" && trickName !== "steal");
        speed = pace;
        air = body.grounded ? 0 : 1;
        if (over) rejoin();
      }

      if (at.length() < SWIMS && state !== "hopping") {
        const { gaze } = pose;
        Object.assign(pose, POSE, { swim: 1, gaze });
        // Not letting you out of its sight
        if (state === "following" && still > 0.4) watch(player, dt, 1.2);
      }
      const petted = time < pettedUntil || pose.rub > 0;
      happy += ((petted ? 1 : 0) - happy) * ease(petted ? 4 : 2, dt);
      const lying = state === "asleep" || napping;
      curled.group.visible = lying;
      standing.group.visible = !lying;
      curled.update(time);
      nose.set(0, 0, 1).applyQuaternion(object.quaternion);
      if (dt > 0) turning = was.cross(nose).dot(up.copy(at).normalize()) / dt;
      if (!lying) standing.update(time, dt, speed, turning, happy, air, body.vy, pose, () => {
        // Where the front paws come down
        onSplash(splash.copy(at).addScaledVector(nose, 0.3), heading.copy(nose).multiplyScalar(speed));
      });

      heart.visible = happy > 0.05;
      heart.scale.setScalar(Math.max(happy, 0.001) * 0.8);
      heart.position.set(0, 0.68 + Math.sin(time * 5) * 0.03, 0.1);
      heart.rotation.y = time * 2.5;
    },
  };
}
