import * as THREE from "three";
import { Kit } from "./kit";

const BIRDS = 7;
const SIZE = 0.8;
/** `start` is how far round it begins, or sets its rhythm. */
type Flock = { start: number; wide: number; high: number; /** Loops about in front of the player instead of circling them. */ ahead: boolean };
const FLOCKS: Flock[] = [
  { start: 0.4, wide: 18, high: 4, ahead: true },
  { start: 2.6, wide: 20, high: 4.6, ahead: false },
];
/** Radians a second round the circle. */
const PACE = 0.17;

type Bird = { lag: number; aside: number; above: number; seed: number; beat: number };

/** Where a bird is at a given moment: the flock's wandering path, a little late, drifting about its own place in it. */
function whereabouts({ start, wide, high, ahead }: Flock, { lag, aside, above, seed }: Bird, time: number, front: number, out: THREE.Vector3) {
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
  const body = new Kit()
    .ball(0.085, "#8f93ad", { scale: [0.85, 0.8, 1.7], ink: 0.6 })
    .ball(0.05, "#5f7a86", { at: [0, 0.045, 0.14], ink: 0.6 })
    .cut([[-0.035, 0], [0.035, 0], [0.075, -0.17], [-0.075, -0.17]], 0.015, "#5a5a75", { at: [0, 0, -0.1], rot: [Math.PI / 2, 0, 0], ink: 0.6 })
    .mesh(material).geometry;
  const wings = [-1, 1].map((s) =>
    new Kit().cut([[0, 0.1], [s * 0.2, 0.12], [s * 0.42, -0.04], [s * 0.2, -0.08], [0, -0.1]], 0.014, "#c5c8d8", { rot: [Math.PI / 2, 0, 0], ink: 0.6 }).mesh(material).geometry,
  );

  const birds = FLOCKS.flatMap((flock, f) =>
    Array.from({ length: BIRDS }, (_, i) => {
      const chance = (n: number) => Math.abs(Math.sin((i + 1) * 12.99 + f * 78.2 + n * 37.7) * 43758.5) % 1;
      const bird: Bird = {
        lag: i * 0.17 + chance(1) * 0.2,
        aside: (chance(2) - 0.5) * 3,
        above: (chance(3) - 0.5) * 1.3,
        seed: chance(4) * 40,
        beat: 19 + chance(5) * 5,
      };
      const group = new THREE.Group();
      group.scale.setScalar(SIZE);
      group.rotation.order = "YXZ";
      const flaps = wings.map((wing, w) => {
        const mesh = new THREE.Mesh(wing, material);
        mesh.position.set(w ? 0.04 : -0.04, 0.03, 0);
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
      const drift = THREE.MathUtils.clamp(Math.atan2(Math.sin(facing - front), Math.cos(facing - front)) * 0.3, -0.16, 0.16);
      front += drift * dt;
      for (const { flock, bird, group, flaps } of birds) {
        whereabouts(flock, bird, time, front, at);
        before.subVectors(at, whereabouts(flock, bird, time - STEP, front - drift * STEP, before));
        after.subVectors(whereabouts(flock, bird, time + STEP, front + drift * STEP, after), at);
        const heading = Math.atan2(before.x + after.x, before.z + after.z);
        const turn = Math.atan2(after.x * before.z - after.z * before.x, after.x * before.x + after.z * before.z) / STEP;
        const climb = Math.atan2(before.y + after.y, Math.hypot(before.x + after.x, before.z + after.z));

        // Flapping fades into a glide and back, sooner when climbing.
        const effort = THREE.MathUtils.smoothstep(Math.sin(time * 0.8 + bird.seed) + 0.5 * Math.sin(time * 0.33 + bird.seed * 2) + climb * 3, -0.55, 0.15);
        const phase = time * bird.beat + bird.seed;
        const lift = 0.16 * (1 - effort) + effort * (0.12 + 0.72 * Math.sin(phase));
        flaps[0].rotation.z = -lift;
        flaps[1].rotation.z = lift;
        group.position.copy(at);
        // Each downstroke lifts the body a little.
        group.position.y -= 0.03 * effort * Math.sin(phase);
        group.rotation.set(-climb * 0.8, heading, THREE.MathUtils.clamp(-turn * 0.9, -0.7, 0.7));
      }
    },
  };
}
