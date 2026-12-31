import * as THREE from "three";
import { blend, freshBank, freshShader } from "./land";
import { R } from "./planet";

const f = (n: number) => n.toFixed(4);
/** The bay: one big rounded pool to the south of the seaside. Metres south of its middle, then half its width and half its height. */
const BAY = { south: 11.2, wide: 17.6, high: 9.3 };
/** Sand is widest in front of the promenade and thins out round the headlands. It happens between `from` and `to` metres south. */
const SAND = { most: 3.8, least: 1.15, from: 6.5, to: 11.5 };
/** The concrete behind the beach: as far inland and as far to each side as this. */
const CONCRETE = { back: 14.4, side: 13.8, south: 8 };

/**
 * Metres to the edge of the sea, negative in the water. A squashed circle with a slow wobble in it,
 * so the shore is one long curve without a corner anywhere.
 */
function bay(x: number, y: number, z: number) {
  if (z < 0.05) return 1000;
  const across = R * Math.asin(x), south = R * Math.asin(-y), v = south - BAY.south;
  const near = Math.hypot(across / BAY.wide, v / BAY.high), steep = Math.hypot(across / BAY.wide ** 2, v / BAY.high ** 2);
  const wobble = 0.42 * Math.sin(across * 0.33 + 0.8) + 0.3 * Math.sin(south * 0.5 + across * 0.17);
  return ((near - 1) * Math.max(near, 0.35)) / Math.max(steep, 0.02) + wobble;
}

/**
 * Metres to the nearest water for a point on the unit ball: the bay, or the river that comes down off
 * the hill and widens into it. The shader below is the same sum; change them together.
 */
function shore(x: number, y: number, z: number) {
  const sea = bay(x, y, z);
  if (x > -0.35 || z < -0.6) return sea;
  // The hill's own flat metres
  const r = Math.hypot(y, z), m = r > 1e-6 ? (R * Math.atan2(r, -x)) / r : R;
  return blend(sea, freshBank(y * m, z * m), 6);
}

export const shoreShader = /* glsl */ `
${freshShader}
float bay(vec3 p) {
  if (p.z < 0.05) return 1000.0;
  float across = PLANET * asin(p.x), south = PLANET * asin(-p.y);
  vec2 at = vec2(across, south - ${f(BAY.south)}), size = vec2(${f(BAY.wide)}, ${f(BAY.high)});
  float near = length(at / size), steep = length(at / (size * size));
  float wobble = 0.42 * sin(across * 0.33 + 0.8) + 0.3 * sin(south * 0.5 + across * 0.17);
  return (near - 1.0) * max(near, 0.35) / max(steep, 0.02) + wobble;
}
/** How wide the beach is here. */
float sandy(vec3 p) {
  return mix(${f(SAND.most)}, ${f(SAND.least)}, smoothstep(${f(SAND.from)}, ${f(SAND.to)}, PLANET * asin(-p.y)));
}
/** Above zero on the concrete behind the beach. */
float concrete(vec3 p, float bayside) {
  if (p.z < 0.05) return -1.0;
  return min(min(bayside - ${f(SAND.most)}, ${f(CONCRETE.back)} - bayside), min(${f(CONCRETE.side)} - abs(PLANET * asin(p.x)), ${f(CONCRETE.south)} + PLANET * asin(p.y)));
}
float shore(vec3 p, out vec3 stream) {
  float sea = bay(p);
  stream = vec3(1000.0, 0.0, 0.0);
  if (p.x > -0.35 || p.z < -0.6) return sea;
  float r = length(p.yz);
  stream = fresh(p.yz * (r > 1e-6 ? PLANET * atan(r, -p.x) / r : PLANET));
  return blend(sea, stream.x, 6.0);
}
`;

const U = new THREE.Vector3();
export const shoreAt = (p: THREE.Vector3) => {
  U.copy(p).normalize();
  return shore(U.x, U.y, U.z);
};
/** The same for the sea alone, leaving out the river and the pond. */
export const seaAt = (p: THREE.Vector3) => {
  U.copy(p).normalize();
  return bay(U.x, U.y, U.z);
};
/** The same for the river and the pond alone, and simply "far" anywhere they never come near. */
export const freshAt = (p: THREE.Vector3) => {
  const { x, y, z } = U.copy(p).normalize();
  if (x > -0.35 || z < -0.6) return 1000;
  const r = Math.hypot(y, z), m = r > 1e-6 ? (R * Math.atan2(r, -x)) / r : R;
  return freshBank(y * m, z * m);
};
/** On the beach. The same sum as `sandy` in the shader. */
export const isSand = (p: THREE.Vector3) => seaAt(p) < THREE.MathUtils.lerp(SAND.most, SAND.least, THREE.MathUtils.smoothstep(-R * Math.asin(U.y), SAND.from, SAND.to));
/** Sand or concrete, where nothing grows. The same sums as `sandy` and `concrete` in the shader. */
export const isBare = (p: THREE.Vector3) => {
  const sea = seaAt(p), { x, y, z } = U;
  if (z < 0.05) return false;
  const south = -R * Math.asin(y);
  if (sea < THREE.MathUtils.lerp(SAND.most, SAND.least, THREE.MathUtils.smoothstep(south, SAND.from, SAND.to)) + 0.6) return true;
  return sea < CONCRETE.back + 0.3 && Math.abs(R * Math.asin(x)) < CONCRETE.side + 0.5 && south < CONCRETE.south;
};

/**
 * The shore as drawn on the paper map. A ball can't be flattened without cutting it, so outer edges
 * that in the world simply carry on into the next district get a coastline too.
 */
export const drawnShoreAt = (p: THREE.Vector3) => {
  const real = shoreAt(p);
  const { x, y, z } = U.copy(p).normalize();
  const s = Math.abs(z) - Math.max(Math.abs(x), -y), e = Math.max(0, y - Math.abs(x)) * 1.8;
  const cut = R * Math.asin(Math.min(1, Math.hypot(s, e) * Math.SQRT1_2)) - 0.8 - 0.28 * Math.sin(x * 17 + y * 9) - 0.22 * Math.sin(z * 23 - y * 13);
  // Rounded where a cut meets the real shore, like the beach itself
  return blend(real, cut, 7);
};

const A = new THREE.Vector3(), B = new THREE.Vector3(), N = new THREE.Vector3();
/** Which way is inland, along the ground. */
export function inland(p: THREE.Vector3, out: THREE.Vector3, edge = shoreAt) {
  const E = 0.05;
  U.copy(p).normalize();
  A.set(Math.abs(U.y) < 0.9 ? 0 : 1, Math.abs(U.y) < 0.9 ? 1 : 0, 0).cross(U).normalize();
  B.crossVectors(U, A);
  const up = U.clone(), a = A.clone(), b = B.clone();
  const slope = (t: THREE.Vector3) => edge(N.copy(up).multiplyScalar(R).addScaledVector(t, E)) - edge(N.copy(up).multiplyScalar(R).addScaledVector(t, -E));
  const da = slope(a), db = slope(b);
  return out.copy(a).multiplyScalar(da).addScaledVector(b, db).normalize();
}
