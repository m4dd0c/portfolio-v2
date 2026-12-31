/** The shape of the Hill Side: pure sums on that district's flat paper, shared by its look, the physics and the map. */

const smooth = (from: number, to: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/** A rounded block of rock: flat on top, falling away over the outer `edge` of its size. */
const rock = (x: number, z: number, cx: number, cz: number, rx: number, rz: number, height: number, edge: number) =>
  height * (1 - smooth(1 - edge, 1, (Math.abs((x - cx) / rx) ** 3 + Math.abs((z - cz) / rz) ** 3) ** (1 / 3)));

export const PLATEAU = 4.4;
/** Everything rocky fits in here. It runs well past the district's own edge, into the back of the park. */
export const MASSIF = { x0: -16.4, x1: 15.6, z0: -26, z1: -5.4 };

/**
 * Height of the rock in metres. The west side is a ramp up to a wide ledge you can walk on.
 * Behind that the summit and its shoulders are too steep to climb from any side.
 */
export function hillAt(x: number, z: number) {
  if (x < MASSIF.x0 || x > MASSIF.x1 || z < MASSIF.z0 || z > MASSIF.z1) return 0;
  const lumps = 0.3 * Math.sin(x * 0.9 + 1) + 0.25 * Math.sin(x * 1.7 + z);
  const ledge = rock(x, z + lumps, -0.5, -14.5, 8.4, 6.2, PLATEAU, 0.14);
  const ramp = PLATEAU * Math.min(1, Math.max(0, (x + 15.6) / 8.2)) * (1 - smooth(1.7, 2.9, Math.abs(z + 11.6))) * (x < 0 ? 1 : 0);
  const summit = rock(x, z + lumps * 1.4, 1.5, -17, 5.6, 3.9, 11, 0.42);
  const west = rock(x + lumps, z + lumps, -5.4, -18.4, 5.4, 4.3, 7.4, 0.5);
  const east = rock(x, z + lumps * 1.5, 9, -15, 6.2, 5.9, 7.2, 0.5);
  const north = rock(x + lumps, z + lumps, 1, -21.4, 9.4, 3.7, 5.2, 0.55);
  const step = rock(x + lumps, z, 5.4, -8.9, 2.5, 1.6, 2.1, 0.45);
  const knee = rock(x, z + lumps, -6.4, -8.8, 2.2, 1.6, 1.5, 0.6);
  return Math.max(ledge, ramp, summit, west, east, north, step, knee);
}

type Point = [number, number];
/** From under the summit rocks, over the ledge and down into the pond, with a smaller fall beside it. */
export const FALLS: { width: number; line: Point[] }[] = [
  { width: 1.35, line: [[2, -17.8], [1.5, -16.4], [0.9, -15.2], [0.6, -14.2], [0.4, -13.2], [0.1, -12], [-0.2, -10.6], [0, -9.4], [0, -8.4], [0, -7.3]] },
  { width: 0.5, line: [[1, -12.8], [2.6, -12], [3.8, -11], [4.5, -9.8], [4.7, -8.8], [4.6, -7.8], [4.2, -6.8]] },
];

/** The pond under the falls: a few circles run together, so no side matches another. x, z, radius. */
const POND: [number, number, number][] = [[0.2, -6.4, 2.3], [-2.9, -5.9, 1.35], [3.2, -5.6, 1.55], [1.4, -4.5, 1.2], [-4.6, -6.7, 0.75]];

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

/** From the pond, under the road, across the meadow and round into the bay, wider all the way: x, z, half width, metres so far. */
export const RIVER = (() => {
  const line = trail([[1, -4.6], [1.3, -2.4], [1.3, 0], [1.4, 2.4], [2.2, 4.8], [2.6, 7.2], [2, 9.8], [0.2, 12.5], [-2.5, 14.8], [-5.6, 16.6], [-8.8, 18.2], [-12, 19.8]], 1.1);
  let along = 0;
  return line.map(([x, z], i): [number, number, number, number] => {
    if (i) along += Math.hypot(x - line[i - 1][0], z - line[i - 1][1]);
    return [x, z, 1.55 + 0.4 * smooth(3, 10, z) + 1 * smooth(12, 18, z), along];
  });
})();

/** The smaller of two distances, with the corner between them rounded off. */
export function blend(a: number, b: number, k: number) {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - (h * h * k) / 4;
}

/** Metres to the edge of the pond or the river, negative in the water, and simply "far" away from both. `freshShader` is the same sum; change them together. */
export function freshBank(x: number, z: number) {
  if (x < -22 || x > 9.5 || z < -12 || z > 32) return 1000;
  let river = 1000;
  for (let i = 0; i + 1 < RIVER.length; i++) {
    const [ax, az, aw] = RIVER[i], [bx, bz, bw] = RIVER[i + 1];
    const dx = bx - ax, dz = bz - az;
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    river = Math.min(river, Math.hypot(x - ax - dx * t, z - az - dz * t) - aw - (bw - aw) * t);
  }
  let pond = 1000;
  for (const [cx, cz, r] of POND) pond = blend(pond, Math.hypot(x - cx, z - cz) - r, 1);
  return blend(river, pond, 1) + 0.15 * Math.sin(x * 2.1 + z * 1.3) + 0.12 * Math.sin(z * 2.9 - x * 1.7);
}

const f = (n: number) => n.toFixed(3);
/** Gives metres to the bank, metres downstream, and metres from the middle of the stream. */
export const freshShader = /* glsl */ `
const vec4 RIVER[${RIVER.length}] = vec4[${RIVER.length}](${RIVER.map((p) => `vec4(${p.map(f).join(",")})`).join(",")});
const vec3 POND[${POND.length}] = vec3[${POND.length}](${POND.map((p) => `vec3(${p.map(f).join(",")})`).join(",")});
float blend(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}
vec3 fresh(vec2 p) {
  vec3 river = vec3(1000.0, 0.0, 0.0);
  if (p.x < -22.0 || p.x > 9.5 || p.y < -12.0 || p.y > 32.0) return river;
  for (int i = 0; i < ${RIVER.length - 1}; i++) {
    vec4 a = RIVER[i], b = RIVER[i + 1];
    vec2 way = b.xy - a.xy, off = p - a.xy;
    float t = clamp(dot(off, way) / dot(way, way), 0.0, 1.0);
    vec2 gap = off - way * t;
    float bank = length(gap) - mix(a.z, b.z, t);
    if (bank < river.x) river = vec3(bank, mix(a.w, b.w, t), length(gap) * sign(way.x * off.y - way.y * off.x));
  }
  float pond = 1000.0;
  for (int i = 0; i < ${POND.length}; i++) pond = blend(pond, length(p - POND[i].xy) - POND[i].z, 1.0);
  river.x = blend(river.x, pond, 1.0) + 0.15 * sin(p.x * 2.1 + p.y * 1.3) + 0.12 * sin(p.y * 2.9 - p.x * 1.7);
  return river;
}
`;

/** The humpback bridge that carries the road over the river. */
export const BRIDGE = { x: 1.35, reach: 4.6, rise: 0.95, half: 2.42 };
/** The road's middle line here; the same curve as `bend` in road.ts, which can't be imported this far down. */
export const lane = (x: number) => 0.5 * Math.sin(x / 6) * Math.cos(x / 12) ** 2;
/** How far the road climbs, `x` metres along it. */
export const hump = (x: number) => (Math.abs(x - BRIDGE.x) < BRIDGE.reach ? BRIDGE.rise * Math.cos((Math.PI * (x - BRIDGE.x)) / 2 / BRIDGE.reach) ** 2 : 0);
/** Height of the bridge's deck, or 0 where there is none. */
export const deckAt = (x: number, z: number) => (Math.abs(z - lane(x)) < BRIDGE.half ? hump(x) : 0);
