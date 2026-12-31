import * as THREE from "three";
import { blend, freshBank, freshShader } from "./land";
import { R } from "./planet";

/** Metres inland from the bay. It opens to the south of the seaside, wide and round. */
function bay(x: number, y: number, z: number) {
  if (z < 0) return 1000;
  const across = R * Math.asin(x), south = R * Math.asin(-y);
  return (2 + 0.02 * across * across - south) / Math.hypot(1, 0.04 * across);
}

/**
 * Water runs round the seaside, which hangs on to the rest at the tapri. To its south it opens into
 * the bay, and from the west the river comes down off the hill to join it.
 *
 * `shore` gives metres to the water's edge for a point on the unit ball, negative in the water.
 * The shader below is the same sum; change them together.
 */
function salt(x: number, y: number, z: number) {
  let sea = 1000;
  if (z > 0) {
    const s = z - Math.max(Math.abs(x), -y);
    // The channels taper off at the tapri's corners.
    const e = Math.max(0, y - Math.abs(x)) * 1.8;
    const d = R * Math.asin(Math.min(1, Math.hypot(s, e) * Math.SQRT1_2));
    const t = Math.min(1, Math.max(0, (s + 0.1) / 0.2));
    sea = d - 2.2 - 0.4 * t * t * (3 - 2 * t) - 0.28 * Math.sin(x * 17 + y * 9) - 0.22 * Math.sin(z * 23 - y * 13);
    if (s > 0) sea = Math.min(sea, bay(x, y, z));
  }
  return sea;
}

function shore(x: number, y: number, z: number) {
  const sea = salt(x, y, z);
  if (x > -0.35 || z < -0.6) return sea;
  // The hill's own flat metres
  const r = Math.hypot(y, z), m = r > 1e-6 ? (R * Math.atan2(r, -x)) / r : R;
  return blend(sea, freshBank(y * m, z * m), 1.6);
}

export const shoreShader = /* glsl */ `
${freshShader}
float bay(vec3 p) {
  if (p.z < 0.0) return 1000.0;
  float across = PLANET * asin(p.x), south = PLANET * asin(-p.y);
  return (2.0 + 0.02 * across * across - south) / length(vec2(1.0, 0.04 * across));
}
float shore(vec3 p, out vec3 stream) {
  float sea = 1000.0;
  stream = vec3(1000.0, 0.0, 0.0);
  if (p.z > 0.0) {
    float s = p.z - max(abs(p.x), -p.y);
    float e = max(0.0, p.y - abs(p.x)) * 1.8;
    float d = PLANET * asin(min(1.0, length(vec2(s, e)) * 0.70710678));
    sea = d - mix(2.2, 2.6, smoothstep(-0.1, 0.1, s)) - 0.28 * sin(p.x * 17.0 + p.y * 9.0) - 0.22 * sin(p.z * 23.0 - p.y * 13.0);
    if (s > 0.0) sea = min(sea, bay(p));
  }
  if (p.x > -0.35 || p.z < -0.6) return sea;
  float r = length(p.yz);
  stream = fresh(p.yz * (r > 1e-6 ? PLANET * atan(r, -p.x) / r : PLANET));
  return blend(sea, stream.x, 1.6);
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
  return salt(U.x, U.y, U.z);
};
export const bayAt = (p: THREE.Vector3) => {
  U.copy(p).normalize();
  return bay(U.x, U.y, U.z);
};

/**
 * The shore as drawn on the paper map. A ball can't be flattened without cutting it, so the park's
 * outer edges, which in the world simply carry on into the next district, get a coastline too.
 */
export const drawnShoreAt = (p: THREE.Vector3) => {
  const real = shoreAt(p);
  const { x, y, z } = U.copy(p).normalize();
  if (z > 0) return real;
  const s = -z - Math.max(Math.abs(x), -y), e = Math.max(0, y - Math.abs(x)) * 1.8;
  return Math.min(real, R * Math.asin(Math.min(1, Math.hypot(s, e) * Math.SQRT1_2)) - 0.8 - 0.28 * Math.sin(x * 17 + y * 9) - 0.22 * Math.sin(z * 23 - y * 13));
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
