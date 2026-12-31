import * as THREE from "three";

const { lerp, smoothstep } = THREE.MathUtils;
const TAU = Math.PI * 2;

/** A smooth closed curve through [time, value] pairs. Time runs from 0 to 1 and starts over. */
function loop(keys: [number, number][]) {
  const n = keys.length;
  const at = (i: number): [number, number] => {
    const turns = Math.floor(i / n), [t, y] = keys[i - turns * n];
    return [t + turns, y];
  };
  const slope = (i: number) => (at(i + 1)[1] - at(i - 1)[1]) / (at(i + 1)[0] - at(i - 1)[0]);
  return (time: number) => {
    let t = time - Math.floor(time);
    if (t < keys[0][0]) t += 1;
    let i = n - 1;
    while (i > 0 && keys[i][0] > t) i--;
    const [t0, a] = at(i), [t1, b] = at(i + 1), w = t1 - t0, u = (t - t0) / w, u2 = u * u, u3 = u2 * u;
    return a * (2 * u3 - 3 * u2 + 1) + slope(i) * w * (u3 - 2 * u2 + u) + b * (3 * u2 - 2 * u3) + slope(i + 1) * w * (u3 - u2);
  };
}

/**
 * One arm of the crawl, in the space of the chest: `y` is the way you swim, `z` is down into the water.
 * 0 is the hand going in. It reaches and glides, catches the water, pulls under the body and pushes past the hip,
 * comes out elbow first and swings forward, loose and wide, low enough to pass under the brim of a hat.
 */
const HAND = {
  x: loop([[0, 0.19], [0.12, 0.16], [0.29, 0.22], [0.42, 0.12], [0.55, 0.15], [0.64, 0.3], [0.75, 0.54], [0.86, 0.57], [0.94, 0.4]]),
  y: loop([[0, 0.91], [0.12, 0.955], [0.29, 0.8], [0.42, 0.45], [0.55, 0.08], [0.64, -0.02], [0.75, 0.2], [0.86, 0.54], [0.94, 0.79]]),
  z: loop([[0, 0.05], [0.12, 0.08], [0.29, 0.28], [0.42, 0.38], [0.55, 0.24], [0.64, 0.05], [0.75, 0], [0.86, 0], [0.94, 0]]),
};

type Reach = { x: number; y: number; z: number; px: number; py: number; pz: number };

/** Where one hand is, and which way its elbow points. `prone` is 1 swimming along and 0 keeping afloat on the spot. */
export function handAt(side: number, stroke: number, prone: number, time: number, out: Reach) {
  const over = smoothstep(stroke, 0.56, 0.7) * (1 - smoothstep(stroke, 0.88, 1));
  // On the spot the hands sweep out and in, just under the surface, and never quite together
  const scull = time * 2.5 + side * 0.35, wide = Math.sin(scull);
  out.x = side * lerp(0.36 + 0.13 * wide, HAND.x(stroke), prone);
  out.y = lerp(0.3 + 0.03 * Math.sin(scull * 2 + 0.6), HAND.y(stroke), prone);
  out.z = lerp(0.23 + 0.09 * Math.cos(scull), HAND.z(stroke), prone);
  out.px = side * lerp(0.8, 1, prone);
  out.py = lerp(-0.8, lerp(0.15, -0.5, over), prone);
  out.pz = lerp(-0.4, lerp(-0.35, -0.45, over), prone);
}

/** Bends of the hip, knee and ankle, and how far the leg is out to the side. */
export function legAt(side: number, kick: number, prone: number, time: number, out: { thigh: number; shin: number; foot: number; tip: number }) {
  // Swimming, a kick starts at the hip and runs down the leg like a whip
  const hip = Math.sin(kick), knee = Math.sin(kick - 0.95), ankle = Math.sin(kick - 1.7);
  // On the spot each leg stirs a circle of its own
  const stir = time * 3.3 + (side > 0 ? Math.PI : 0);
  out.thigh = lerp(-0.72 - 0.26 * Math.sin(stir), 0.03 + 0.17 * hip, prone);
  out.shin = lerp(1.05 + 0.42 * Math.cos(stir), 0.19 + 0.17 * knee, prone);
  out.foot = lerp(0.35 + 0.3 * Math.sin(stir - 0.8), 0.95 + 0.2 * ankle, prone);
  out.tip = side * lerp(0.26 + 0.12 * Math.cos(stir), 0.03, prone);
}

/** The body rolls towards the arm that reaches, so the other shoulder clears the water. For the arm on side 1. */
export const rollAt = (stroke: number, late = 0) => Math.cos(TAU * (stroke - 0.79 - late));
