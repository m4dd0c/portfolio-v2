import * as THREE from "three";
import { Kit, newId } from "./kit";

const BIRDS = 7;
/** Two sorts: long-winged grey gulls with dark tips, and little blue birds that flutter. */
type Kind = "gull" | "blue";
/** Below 1 slows the whole flight down without changing its shape. */
const CALM = 0.5;
/** `start` is how far round it begins, or sets its rhythm. */
type Flock = { start: number; wide: number; high: number; /** Loops about in front of the player instead of circling them. */ ahead: boolean; kind: Kind };
const FLOCKS: Flock[] = [
  { start: 0.4, wide: 16, high: 3.7, ahead: true, kind: "gull" },
  { start: 2.6, wide: 18, high: 4.2, ahead: false, kind: "blue" },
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

const SORTS: Record<Kind, { size: number; back: string; tip: string; belly: string; beak: string; /** Along the inner half of a wing, then the outer. */ inner: [number, number][]; outer: [number, number][]; bend: number; tail: [number, number][]; long: number; beat: number }> = {
  gull: {
    size: 0.72, back: "#d9d7de", tip: "#40536b", belly: "#f6f0e8", beak: "#f2a04e", long: 1, beat: 6.2, bend: 0.21,
    inner: [[0, 0.085], [0.1, 0.112], [0.21, 0.125], [0.21, 0.01], [0.1, -0.022], [0, -0.055]],
    outer: [[-0.03, 0.12], [0, 0.125], [0.08, 0.1], [0.155, 0.035], [0.235, -0.085], [0.12, -0.045], [0, 0.01], [-0.03, 0.005]],
    tail: [[-0.022, 0.04], [0.022, 0.04], [0.058, -0.085], [0.03, -0.108], [0, -0.1], [-0.03, -0.108], [-0.058, -0.085]],
  },
  blue: {
    size: 0.55, back: "#5fa9d8", tip: "#3b7bb0", belly: "#f3dcc0", beak: "#3a3547", long: 0.78, beat: 10.5, bend: 0.12,
    inner: [[0, 0.09], [0.06, 0.112], [0.12, 0.112], [0.12, -0.065], [0.05, -0.075], [0, -0.05]],
    outer: [[-0.02, 0.11], [0, 0.112], [0.07, 0.085], [0.135, 0.02], [0.15, -0.045], [0.09, -0.085], [0, -0.065], [-0.02, -0.066]],
    tail: [[-0.02, 0.04], [0.02, 0.04], [0.075, -0.13], [0.045, -0.125], [0, -0.045], [-0.045, -0.125], [-0.075, -0.13]],
  },
};

/** Body, inner wings and outer wings, facing +z. */
function createSort(material: THREE.Material, kind: Kind) {
  const { back, tip, belly, beak, inner, outer, tail, long } = SORTS[kind];
  const feathers = newId(), soft = { id: feathers, ink: 0.7, glow: 0.45 };
  // A drawn outline laid flat, front edge towards +z
  const flat = { rot: [Math.PI / 2, 0, 0] as [number, number, number] };
  const body = new Kit()
    .turned([[0.001, -0.2], [0.026, -0.165], [0.05, -0.08], [0.056, 0.01], [0.044, 0.08], [0.001, 0.14]], back, { ...soft, rot: [Math.PI / 2, 0, 0], scale: [1, long, 0.88] })
    .turned([[0.001, -0.15], [0.04, -0.07], [0.047, 0.01], [0.036, 0.08], [0.001, 0.12]], belly, { ...soft, at: [0, -0.013, 0], rot: [Math.PI / 2, 0, 0], scale: [0.95, long, 0.85] })
    .ball(0.043, back, { ...soft, at: [0, 0.016, 0.125 * long], scale: [0.9, 0.9, 1.12] })
    .add(new THREE.ConeGeometry(0.0135, 0.052, 8), beak, { at: [0, 0.01, 0.125 * long + 0.066], rot: [Math.PI / 2 + 0.12, 0, 0], ink: 0.4 })
    .cut(tail, 0.01, kind === "gull" ? belly : tip, { ...soft, at: [0, 0.004, -0.17 * long], ...flat, id: newId() });
  for (const s of [-1, 1]) body.ball(0.0075, "#2b2130", { at: [s * 0.033, 0.024, 0.125 * long + 0.022], ink: 0 });
  const wing = (s: number, points: [number, number][]) => points.map(([x, z]): [number, number] => [s * x, z]);
  return {
    body: body.mesh(material).geometry,
    wings: [-1, 1].map((s) => ({
      s,
      inner: new Kit().cut(wing(s, inner), 0.012, back, { ...soft, ...flat }).mesh(material).geometry,
      // The outer third is dark
      outer: new Kit().cut(wing(s, outer), 0.01, back, { ...soft, ...flat }).cut(wing(s, kind === "gull" ? [[0.105, 0.0785], [0.155, 0.036], [0.236, -0.086], [0.14, -0.053]] : [[0, -0.0655], [0.09, -0.0855], [0.15, -0.0455], [0.137, 0.0205], [0.1, -0.03], [0.05, -0.04]]), 0.0135, tip, { ...soft, ...flat, ink: 0.3 }).mesh(material).geometry,
    })),
  };
}

/**
 * Birds over the rooftops. The player is always at the top of the ball, so paths are laid round that point.
 * Each bird points and leans the way its own path bends.
 */
export function createPigeons(material: THREE.Material) {
  const object = new THREE.Group();
  const birds = FLOCKS.flatMap((flock, f) => {
    const { size, bend, beat } = SORTS[flock.kind], sort = createSort(material, flock.kind);
    return Array.from({ length: BIRDS }, (_, i) => {
      const chance = (n: number) => Math.abs(Math.sin((i + 1) * 12.99 + f * 78.2 + n * 37.7) * 43758.5) % 1;
      const bird: Bird = {
        lag: i * 0.17 + chance(1) * 0.2,
        aside: (chance(2) - 0.5) * 3,
        above: (chance(3) - 0.5) * 1.3,
        seed: chance(4) * 40,
        beat: beat * (0.88 + chance(5) * 0.24),
      };
      const group = new THREE.Group();
      group.scale.setScalar(size * (0.88 + chance(6) * 0.24));
      group.rotation.order = "YXZ";
      const flaps = sort.wings.map(({ s, inner, outer }) => {
        const shoulder = new THREE.Group(), wrist = new THREE.Group();
        shoulder.position.set(s * 0.03, 0.02, 0.01);
        wrist.position.x = s * bend;
        shoulder.add(new THREE.Mesh(inner, material), wrist);
        wrist.add(new THREE.Mesh(outer, material));
        group.add(shoulder);
        return { s, shoulder, wrist };
      });
      group.add(new THREE.Mesh(sort.body, material));
      object.add(group);
      return { flock, bird, group, flaps };
    });
  });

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
        // The beat starts at the shoulder and reaches the tip a moment later. Going up, the wing folds and slips through the air.
        const lift = 0.1 * (1 - effort) + effort * (0.08 + 0.52 * Math.sin(phase));
        const trail = -0.16 * (1 - effort) + effort * (-0.1 + 0.62 * Math.sin(phase - 1.05));
        for (const { s, shoulder, wrist } of flaps) {
          shoulder.rotation.set(-0.14 * effort * Math.cos(phase), 0, s * lift);
          wrist.rotation.set(0, s * 0.12 * effort * Math.max(0, Math.cos(phase - 0.6)), s * trail);
        }
        group.position.copy(at);
        // Each downstroke lifts the body a little.
        group.position.y -= 0.03 * effort * Math.sin(phase);
        group.rotation.set(-climb * 0.8, heading, THREE.MathUtils.clamp(-turn * 1.6, -0.7, 0.7));
      }
    },
  };
}
