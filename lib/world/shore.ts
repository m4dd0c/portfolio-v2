import * as THREE from "three";
import { R } from "./planet";

/**
 * Water runs along six of the cube's edges, leaving the park and the seaside as peninsulas
 * joined to the rest at the tapri. South of the seaside it opens into a wide, round bay.
 *
 * `shore` gives metres to the water's edge for a point on the unit ball, negative in the water.
 * The shader below is the same sum; change them together.
 */
export function shore(x: number, y: number, z: number) {
  const s = Math.abs(z) - Math.max(Math.abs(x), -y);
  // The channels taper off at the tapri's corners.
  const e = Math.max(0, y - Math.abs(x)) * 1.8;
  const d = R * Math.asin(Math.min(1, Math.hypot(s, e) * Math.SQRT1_2));
  const t = Math.min(1, Math.max(0, (s + 0.1) / 0.2));
  const width = 2.2 + 0.4 * t * t * (3 - 2 * t);
  const land = d - width - 0.28 * Math.sin(x * 17 + y * 9) - 0.22 * Math.sin(z * 23 - y * 13);
  if (s < 0 || z < 0) return land;
  const across = R * Math.asin(x), south = R * Math.asin(-y);
  return Math.min(land, (2 + 0.02 * across * across - south) / Math.hypot(1, 0.04 * across));
}

export const shoreShader = /* glsl */ `
float shore(vec3 p) {
  float s = abs(p.z) - max(abs(p.x), -p.y);
  float e = max(0.0, p.y - abs(p.x)) * 1.8;
  float d = PLANET * asin(min(1.0, length(vec2(s, e)) * 0.70710678));
  float width = mix(2.2, 2.6, smoothstep(-0.1, 0.1, s));
  float land = d - width - 0.28 * sin(p.x * 17.0 + p.y * 9.0) - 0.22 * sin(p.z * 23.0 - p.y * 13.0);
  if (s < 0.0 || p.z < 0.0) return land;
  float across = PLANET * asin(p.x), south = PLANET * asin(-p.y);
  return min(land, (2.0 + 0.02 * across * across - south) / length(vec2(1.0, 0.04 * across)));
}
`;

const U = new THREE.Vector3();
export const shoreAt = (p: THREE.Vector3) => {
  U.copy(p).normalize();
  return shore(U.x, U.y, U.z);
};

const A = new THREE.Vector3(), B = new THREE.Vector3(), N = new THREE.Vector3();
/** Which way is inland, along the ground. */
export function inland(p: THREE.Vector3, out: THREE.Vector3) {
  const E = 0.05;
  U.copy(p).normalize();
  A.set(Math.abs(U.y) < 0.9 ? 0 : 1, Math.abs(U.y) < 0.9 ? 1 : 0, 0).cross(U).normalize();
  B.crossVectors(U, A);
  const up = U.clone(), a = A.clone(), b = B.clone();
  const slope = (t: THREE.Vector3) => shoreAt(N.copy(up).multiplyScalar(R).addScaledVector(t, E)) - shoreAt(N.copy(up).multiplyScalar(R).addScaledVector(t, -E));
  const da = slope(a), db = slope(b);
  return out.copy(a).multiplyScalar(da).addScaledVector(b, db).normalize();
}
