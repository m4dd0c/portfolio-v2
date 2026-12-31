import * as THREE from "three";
import { HILL, MARKET, PARK, R, TAPRI, toPlanet } from "./planet";

/** Where feet have worn the grass away: district, then a line from x, z to x, z and how far to each side of it. */
const WORN: [number, number, number, number, number, number][] = [
  // The cricket pitch, and the way in through the gate
  [TAPRI, -2.4, 12.4, 6.6, 12.4, 2.3],
  [TAPRI, 3, 5.6, 3, 11, 0.95],
  // Either end of the market's gully
  [MARKET, 0, -16.6, 0, -9, 1.95],
  [MARKET, 0, 9, 0, 16, 1.95],
  // Round and round the meadow, playing tag
  [HILL, -8.4, 8.8, -6.8, 8.8, 2.5],
  // Under the banyan, the swings and the carrom table
  [PARK, 0, -8.6, 0, -7.4, 4.8],
  [PARK, 11.4, 5.2, 12.2, 6, 1.2],
  [PARK, 6.4, -4.4, 6.5, -4.4, 1.6],
];

const lines = WORN.map(([k, ax, az, bx, bz, r]) => ({ a: toPlanet(k, ax, az), b: toPlanet(k, bx, bz), r }));
const ripple = (x: number, y: number, z: number) => 0.2 * Math.sin(x * 1.7 + y * 1.1) + 0.16 * Math.sin(z * 2.3 - x * 1.3 + y);

const P = new THREE.Vector3(), D = new THREE.Vector3();
/** Whether the ground is bare here. The same sum as `worn` in the shader; change them together. */
export function wornAt(p: THREE.Vector3) {
  P.copy(p).setLength(R);
  const edge = ripple(P.x, P.y, P.z);
  return lines.some(({ a, b, r }) => {
    D.copy(b).sub(a);
    const t = THREE.MathUtils.clamp((P.dot(D) - a.dot(D)) / D.lengthSq(), 0, 1);
    return D.multiplyScalar(t).add(a).distanceTo(P) < r + edge;
  });
}

const vec = (v: THREE.Vector3, w: number) => `vec4(${[v.x, v.y, v.z, w].map((n) => n.toFixed(3)).join(",")})`;
export const wornShader = /* glsl */ `
const vec4 WORN[${lines.length * 2}] = vec4[${lines.length * 2}](${lines.map(({ a, b, r }) => `${vec(a, r)}, ${vec(b, r)}`).join(", ")});
bool worn(vec3 p) {
  float edge = 0.2 * sin(p.x * 1.7 + p.y * 1.1) + 0.16 * sin(p.z * 2.3 - p.x * 1.3 + p.y);
  for (int i = 0; i < ${lines.length}; i++) {
    vec4 a = WORN[i * 2];
    vec3 way = WORN[i * 2 + 1].xyz - a.xyz, off = p - a.xyz;
    if (distance(off, way * clamp(dot(off, way) / dot(way, way), 0.0, 1.0)) < a.w + edge) return true;
  }
  return false;
}
`;
