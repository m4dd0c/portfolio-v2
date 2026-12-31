/** The shape of the Hill Side: pure sums on that district's flat paper, shared by its look, the physics and the map. */

const smooth = (from: number, to: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/** A rounded block of rock: flat on top, falling away over the outer `edge` of its size. */
const rock = (x: number, z: number, cx: number, cz: number, rx: number, rz: number, height: number, edge: number) =>
  height * (1 - smooth(1 - edge, 1, (Math.abs((x - cx) / rx) ** 3 + Math.abs((z - cz) / rz) ** 3) ** (1 / 3)));

export const PLATEAU = 4.4;

/** Height of the rock in metres. The west side is a ramp you can walk up. */
export function hillAt(x: number, z: number) {
  if (z > -4 || z < -17 || Math.abs(x) > 17) return 0;
  const lumps = 0.3 * Math.sin(x * 0.9 + 1) + 0.25 * Math.sin(x * 1.7 + z);
  const main = rock(x, z + lumps, -0.5, -11.5, 7.8, 4.3, PLATEAU, 0.2);
  const ramp = PLATEAU * Math.min(1, Math.max(0, (x + 15.6) / 8.2)) * (1 - smooth(1.7, 2.9, Math.abs(z + 11.6))) * (x < 0 ? 1 : 0);
  const peak = rock(x, z + lumps * 1.5, 8.4, -12, 5.6, 4.1, 7.6, 0.72);
  const ledge = rock(x + lumps, z, 5.2, -7.6, 2.5, 1.7, 2.1, 0.45);
  const knee = rock(x, z + lumps, -6, -7.6, 2.2, 1.6, 1.5, 0.6);
  return Math.max(main, ramp, peak, ledge, knee);
}

type Point = [number, number];
/** Along the top, over the lip and down into the pool. */
export const FALLS: { width: number; line: Point[] }[] = [
  { width: 1.15, line: [[5.4, -12.4], [3.2, -12.3], [1.2, -11.6], [0.1, -10.2], [0, -8.6], [0, -7.4], [0, -6.5]] },
  { width: 0.42, line: [[2.2, -12], [3.4, -11], [4.1, -9.6], [4.2, -8.2], [4.2, -7], [4, -5.8], [3.6, -5.2]] },
];
export const PLUNGE = { x: 0.7, z: -5.3, rx: 3.6, rz: 1.85 };
/** From the pool, under the road, across the meadow and out to sea. */
export const BROOK: { width: number; line: Point[] } = { width: 0.8, line: [[0.7, -4], [0.7, -2], [0.7, 0.4], [0.8, 3], [2, 5.6], [0.6, 8.4], [-1, 11], [0.4, 14], [0.2, 17.6]] };
/** The road's bridge over the brook. */
export const BRIDGE = { from: -2.95, to: 3.15 };

/** Metres to the edge of the pool under the falls, negative inside. */
export const plungeBank = (x: number, z: number) => (Math.hypot((x - PLUNGE.x) / PLUNGE.rx, (z - PLUNGE.z) / PLUNGE.rz) - 1) * PLUNGE.rz;

/** A smooth line through points, sampled about every `step` metres. */
export function trail(points: Point[], step: number): Point[] {
  const out: Point[] = [];
  for (let i = 0; i + 1 < points.length; i++) {
    const [a, b, c, d] = [points[Math.max(i - 1, 0)], points[i], points[i + 1], points[Math.min(i + 2, points.length - 1)]];
    const n = Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / step);
    const at = (j: 0 | 1, t: number) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3);
    for (let k = 0; k < n; k++) out.push([at(0, k / n), at(1, k / n)]);
  }
  out.push(points[points.length - 1]);
  return out;
}

const brook = trail(BROOK.line, 0.3);
/** The same for the brook. It counts as dry under the bridge. */
export function brookBank(x: number, z: number) {
  if (z < PLUNGE.z || (z > BRIDGE.from && z < BRIDGE.to)) return Infinity;
  let best = Infinity;
  for (const [bx, bz] of brook) best = Math.min(best, Math.hypot(x - bx, z - bz));
  return best - BROOK.width;
}
