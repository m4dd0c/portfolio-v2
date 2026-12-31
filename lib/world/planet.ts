import * as THREE from "three";
import { move, type Solid } from "./physics";
import { bedAt, stopAtSea } from "./water";

/**
 * The world is a ball made of six districts, laid out like the faces of a dice.
 * Each district is designed on flat paper (x east, z south, y up) and then wrapped onto
 * the ball. Collision also happens on that flat paper, which keeps it simple.
 */
export const R = 24;
/** From the middle of a district to the middle of its edge. */
export const HALF = (R * Math.PI) / 4;

export type District = { q: THREE.Quaternion; inverse: THREE.Quaternion; centre: THREE.Vector3; ox: number; oz: number };

const X = new THREE.Vector3(1, 0, 0);
const Z = new THREE.Vector3(0, 0, 1);
const UP = new THREE.Vector3(0, 1, 0);

function district(axis: THREE.Vector3, angle: number, ox = 0, oz = 0): District {
  const q = new THREE.Quaternion().setFromAxisAngle(axis, angle);
  return { q, inverse: q.clone().invert(), centre: UP.clone().applyQuaternion(q), ox, oz };
}

export const TAPRI = 0, MARKET = 1, OLD_TOWN = 2, HILL = 3, SEASIDE = 4, PARK = 5;

/** ox/oz: which flat point sits at the district's centre. The ring road runs through the first four. */
export const districts: District[] = [
  district(X, 0, 0, 2.6),
  district(Z, -Math.PI / 2),
  district(Z, Math.PI),
  district(Z, Math.PI / 2),
  district(X, Math.PI / 2),
  district(X, -Math.PI / 2),
];

export function districtAt(p: THREE.Vector3) {
  let best = 0;
  let score = -Infinity;
  districts.forEach((d, i) => {
    const s = p.dot(d.centre);
    if (s > score) {
      score = s;
      best = i;
    }
  });
  return best;
}

/** Flat district position to a point on (or above) the ball. */
export function toPlanet(k: number, x: number, z: number, y = 0, out = new THREE.Vector3()) {
  const d = districts[k];
  const dx = x - d.ox;
  const dz = z - d.oz;
  const r = Math.hypot(dx, dz);
  const s = r > 1e-6 ? Math.sin(r / R) / r : 1 / R;
  return out.set(dx * s, Math.cos(r / R), dz * s).multiplyScalar(R + y).applyQuaternion(d.q);
}

const scratch = new THREE.Vector3();
export function toFlat(k: number, p: THREE.Vector3) {
  const d = districts[k];
  const length = p.length();
  scratch.copy(p).divideScalar(length).applyQuaternion(d.inverse);
  const side = Math.hypot(scratch.x, scratch.z);
  const m = side > 1e-6 ? (R * Math.atan2(side, scratch.y)) / side : R;
  return { x: scratch.x * m + d.ox, y: length - R, z: scratch.z * m + d.oz };
}

const E = 1e-3;
/** A flat velocity as a direction along the ball's surface. */
export function flatToTangent(k: number, x: number, z: number, vx: number, vz: number) {
  return toPlanet(k, x + vx * E, z + vz * E).sub(toPlanet(k, x, z)).divideScalar(E);
}

function tangentToFlat(k: number, p: THREE.Vector3, t: THREE.Vector3) {
  const a = toFlat(k, p);
  const b = toFlat(k, p.clone().setLength(R).addScaledVector(t, E));
  return { vx: (b.x - a.x) / E, vz: (b.z - a.z) / E };
}

/** Stands something upright at p, with its +z facing along `forward`. */
export function standing(p: THREE.Vector3, forward: THREE.Vector3, out = new THREE.Quaternion()) {
  const up = p.clone().normalize();
  const f = forward.clone().addScaledVector(up, -forward.dot(up)).normalize();
  const right = new THREE.Vector3().crossVectors(up, f);
  return out.setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, up, f));
}

export function orient(k: number, x: number, z: number, turn = 0) {
  return standing(toPlanet(k, x, z), flatToTangent(k, x, z, Math.sin(turn), Math.cos(turn)));
}

export type Walker = { p: THREE.Vector3; vy: number; grounded: boolean };

/** Moves a walker along the ball, sliding along whatever it meets. `velocity` is a surface direction. */
export function walk(w: Walker, velocity: THREE.Vector3, dt: number, radius: number, height: number, solids: Solid[][]) {
  const k = districtAt(w.p);
  const flat = toFlat(k, w.p);
  const { vx, vz } = tangentToFlat(k, w.p, velocity);
  const body = { ...flat, vy: w.vy, grounded: w.grounded };
  move(body, vx, vz, dt, radius, height, solids[k], (x, z) => bedAt(toPlanet(k, x, z)));
  toPlanet(k, body.x, body.z, body.y, w.p);
  stopAtSea(w.p);
  w.vy = body.vy;
  w.grounded = body.grounded;
}

/** Wraps flat geometry onto the ball, normals included. */
export function wrap(geometry: THREE.BufferGeometry, k: number) {
  const position = geometry.attributes.position;
  const normal = geometry.attributes.normal;
  const d = districts[k];
  const v = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    const dx = position.getX(i) - d.ox;
    const dz = position.getZ(i) - d.oz;
    const nx = normal.getX(i), ny = normal.getY(i), nz = normal.getZ(i);
    const r = Math.hypot(dx, dz);
    const c = r > 1e-6 ? dx / r : 1, s = r > 1e-6 ? dz / r : 0;
    const sin = Math.sin(r / R), cos = Math.cos(r / R);
    const h = R + position.getY(i);
    v.set(sin * c * h, cos * h, sin * s * h).applyQuaternion(d.q);
    position.setXYZ(i, v.x, v.y, v.z);
    const out = nx * c + nz * s, around = -nx * s + nz * c;
    v.set(sin * c * ny + cos * c * out - s * around, cos * ny - sin * out, sin * s * ny + cos * s * out + c * around);
    v.applyQuaternion(d.q).normalize();
    normal.setXYZ(i, v.x, v.y, v.z);
  }
  geometry.computeBoundingSphere();
  return geometry;
}

/** 0 at the middle of a district, 1 at its border. */
export function reach(k: number, x: number, z: number) {
  const dx = x - districts[k].ox;
  const dz = z - districts[k].oz;
  const r = Math.hypot(dx, dz);
  return r < 1e-6 ? 0 : (Math.max(Math.abs(dx), Math.abs(dz)) / r) * Math.tan(r / R);
}

/** Splits long edges so big flat shapes can bend. Shared edges split identically, so no cracks. */
export function subdivide(geometry: THREE.BufferGeometry, longest = 1.5) {
  const names = Object.keys(geometry.attributes);
  const sizes = names.map((n) => geometry.attributes[n].itemSize);
  const stride = sizes.reduce((a, b) => a + b, 0);
  const at = names.indexOf("position");
  const offset = sizes.slice(0, at).reduce((a, b) => a + b, 0);
  const count = geometry.attributes.position.count;
  const arrays = names.map((n) => geometry.attributes[n].array);
  let out = new Float32Array(count * stride * 1.3 + stride * 96);
  let used = 0;
  const reserve = (rows: number) => {
    if (used + rows * stride <= out.length) return;
    const bigger = new Float32Array(out.length * 2);
    bigger.set(out);
    out = bigger;
  };
  const copy = (i: number, target: Float32Array, to: number) => {
    for (let a = 0; a < arrays.length; a++) for (let c = 0; c < sizes[a]; c++) target[to++] = arrays[a][i * sizes[a] + c];
  };
  const read = (i: number) => {
    const row = new Float32Array(stride);
    copy(i, row, 0);
    return row;
  };
  const p = geometry.attributes.position.array;
  const side = (i: number, j: number) => (p[i * 3] - p[j * 3]) ** 2 + (p[i * 3 + 1] - p[j * 3 + 1]) ** 2 + (p[i * 3 + 2] - p[j * 3 + 2]) ** 2;
  const length = (a: Float32Array, b: Float32Array) => Math.hypot(a[offset] - b[offset], a[offset + 1] - b[offset + 1], a[offset + 2] - b[offset + 2]);
  const limit = longest * longest;
  for (let i = 0; i < count; i += 3) {
    reserve(3);
    // Nearly every triangle is already small enough.
    if (side(i, i + 1) <= limit && side(i + 1, i + 2) <= limit && side(i + 2, i) <= limit) {
      for (let j = 0; j < 3; j++, used += stride) copy(i + j, out, used);
      continue;
    }
    const stack = [[read(i), read(i + 1), read(i + 2)]];
    while (stack.length) {
      const [a, b, c] = stack.pop()!;
      const ab = length(a, b), bc = length(b, c), ca = length(c, a);
      const most = Math.max(ab, bc, ca);
      if (most <= longest) {
        reserve(3);
        for (const row of [a, b, c]) {
          out.set(row, used);
          used += stride;
        }
        continue;
      }
      const [q, r, t] = most === ab ? [a, b, c] : most === bc ? [b, c, a] : [c, a, b];
      const m = q.map((n, j) => (n + r[j]) / 2);
      stack.push([q, m, t], [m, r, t]);
    }
  }
  const result = new THREE.BufferGeometry();
  const total = used / stride;
  let start = 0;
  names.forEach((n, a) => {
    const data = new Float32Array(total * sizes[a]);
    for (let i = 0; i < total; i++) for (let c = 0; c < sizes[a]; c++) data[i * sizes[a] + c] = out[i * stride + start + c];
    result.setAttribute(n, new THREE.BufferAttribute(data, sizes[a]));
    start += sizes[a];
  });
  geometry.dispose();
  return result;
}
