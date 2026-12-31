import * as THREE from "three";
import { Kit, newId } from "./kit";

const BIRDS = 7;
const GREY = "#b4b7d2";
const SIZE = 0.62;
/** Below 1 slows the whole flight down without changing its shape. */
const CALM = 0.5;
/** `start` is how far round it begins, or sets its rhythm. */
type Flock = { start: number; wide: number; high: number; /** Loops about in front of the player instead of circling them. */ ahead: boolean };
const FLOCKS: Flock[] = [
  { start: 0.4, wide: 16, high: 3.7, ahead: true },
  { start: 2.6, wide: 18, high: 4.2, ahead: false },
];
/** Radians a second round the circle. */
const PACE = 0.17;

type Bird = { lag: number; aside: number; above: number; seed: number; beat: number };

/** Where a bird is at a given moment: the flock's wandering path, a little late, drifting about its own place in it. */
function whereabouts({ start, wide, high, ahead }: Flock, { lag, aside, above, seed }: Bird, time: number, front: number, out: THREE.Vector3) {
  time *= CALM;
  const t = time - lag;
  // A long figure of eight, or right round
  const loop = t * 0.24 + start;
  const course = ahead ? front + 0.72 * Math.sin(loop) : start + t * PACE;
  const angle = course + 0.1 * Math.sin(t * 0.23 + start) + 0.07 * Math.sin(t * 0.61 + start * 2);
  const r = wide + (ahead ? 4.2 * Math.sin(loop * 2) : 2.4 * Math.sin(t * 0.29 + start * 3)) + 0.9 * Math.sin(t * 0.67 + start)
    + aside + 0.45 * Math.sin(time * 0.53 + seed) + 0.2 * Math.sin(time * 1.27 + seed * 2.3);
  const y = high + 0.9 * Math.sin(t * 0.37 + start * 2) + 0.35 * Math.sin(t * 0.83 + start)
    + above + 0.25 * Math.sin(time * 0.71 + seed * 1.7) + 0.1 * Math.sin(time * 1.6 + seed);
  return out.set(Math.sin(angle) * r, y, Math.cos(angle) * r);
}

/**
 * Pigeons wheeling over the rooftops. The player is always at the top of the ball, so paths are laid round that point.
 * Each bird points and leans the way its own path bends.
 */
export function createPigeons(material: THREE.Material) {
  const object = new THREE.Group();
  // Round as a dumpling: one plump shape with a pale tummy, dots for eyes, pink cheeks and stubby wings
  const plump = newId();
  const kit = new Kit()
    .ball(0.15, GREY, { scale: [0.98, 0.92, 1.12], id: plump, ink: 0.7, glow: 0.55 })
    .ball(0.118, GREY, { at: [0, 0.068, 0.1], id: plump, ink: 0.7, glow: 0.55 })
    .ball(0.128, "#fbf3e6", { at: [0, -0.034, 0.045], scale: [0.95, 0.9, 1.1], id: plump, ink: 0.7, glow: 0.55 })
    .add(new THREE.ConeGeometry(0.026, 0.06, 8), "#f2a65a", { at: [0, 0.05, 0.232], rot: [Math.PI / 2, 0, 0], ink: 0.4 })
    .soft(0.13, 0.03, 0.13, 0.014, "#7f82a3", { at: [0, 0.03, -0.19], rot: [0.25, 0, 0], ink: 0.6 });
  for (const s of [-1, 1]) {
    kit.ball(0.024, "#2b2130", { at: [s * 0.066, 0.085, 0.19], ink: 0 }).ball(0.009, "#ffffff", { at: [s * 0.066, 0.095, 0.212], ink: 0, glow: 1 });
    kit.ball(0.022, "#f0a3a0", { at: [s * 0.088, 0.045, 0.176], scale: [1, 0.7, 0.6], ink: 0 });
  }
  const body = kit.mesh(material).geometry;
  const wings = [-1, 1].map((s) =>
    new Kit().ball(0.13, "#dfe0ee", { at: [s * 0.12, 0, -0.01], scale: [1.05, 0.16, 0.68], ink: 0.7, glow: 0.55 }).ball(0.075, "#8d90b0", { at: [s * 0.215, 0.002, -0.025], scale: [0.72, 0.24, 0.8], ink: 0 }).mesh(material).geometry,
  );

  const birds = FLOCKS.flatMap((flock, f) =>
    Array.from({ length: BIRDS }, (_, i) => {
      const chance = (n: number) => Math.abs(Math.sin((i + 1) * 12.99 + f * 78.2 + n * 37.7) * 43758.5) % 1;
      const bird: Bird = {
        lag: i * 0.17 + chance(1) * 0.2,
        aside: (chance(2) - 0.5) * 3,
        above: (chance(3) - 0.5) * 1.3,
        seed: chance(4) * 40,
        beat: 11 + chance(5) * 3,
      };
      const group = new THREE.Group();
      group.scale.setScalar(SIZE);
      group.rotation.order = "YXZ";
      const flaps = wings.map((wing, w) => {
        const mesh = new THREE.Mesh(wing, material);
        mesh.position.set(w ? 0.1 : -0.1, 0.05, 0);
        group.add(mesh);
        return mesh;
      });
      group.add(new THREE.Mesh(body, material));
      object.add(group);
      return { flock, bird, group, flaps };
    }),
  );

  const at = new THREE.Vector3(), before = new THREE.Vector3(), after = new THREE.Vector3();
  const STEP = 0.12;
  /** The way the first flock keeps to. It drifts after the view, slowly enough that turning round never drags the birds along. */
  let front: number | null = null;
  return {
    object,
    /** `facing` is the way the camera looks. */
    update(facing: number, time: number, dt: number) {
      front ??= facing;
      const drift = THREE.MathUtils.clamp(Math.atan2(Math.sin(facing - front), Math.cos(facing - front)) * 0.2, -0.09, 0.09);
      front += drift * dt;
      for (const { flock, bird, group, flaps } of birds) {
        whereabouts(flock, bird, time, front, at);
        before.subVectors(at, whereabouts(flock, bird, time - STEP, front - drift * STEP, before));
        after.subVectors(whereabouts(flock, bird, time + STEP, front + drift * STEP, after), at);
        const heading = Math.atan2(before.x + after.x, before.z + after.z);
        const turn = Math.atan2(after.x * before.z - after.z * before.x, after.x * before.x + after.z * before.z) / STEP;
        const climb = Math.atan2(before.y + after.y, Math.hypot(before.x + after.x, before.z + after.z));

        // Flapping fades into a glide and back, sooner when climbing.
        const effort = THREE.MathUtils.smoothstep(Math.sin(time * 0.45 + bird.seed) + 0.5 * Math.sin(time * 0.19 + bird.seed * 2) + climb * 3, -0.55, 0.15);
        const phase = time * bird.beat + bird.seed;
        const lift = 0.16 * (1 - effort) + effort * (0.12 + 0.72 * Math.sin(phase));
        flaps[0].rotation.z = -lift;
        flaps[1].rotation.z = lift;
        group.position.copy(at);
        // Each downstroke lifts the body a little.
        group.position.y -= 0.03 * effort * Math.sin(phase);
        group.rotation.set(-climb * 0.8, heading, THREE.MathUtils.clamp(-turn * 1.6, -0.7, 0.7));
      }
    },
  };
}
