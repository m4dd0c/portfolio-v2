import * as THREE from "three";
import { newId, type Kit, type Vec3 } from "./kit";
import { lawnAt } from "./grass";
import { crownId, foliage } from "./leaves";
import { districts, reach, toPlanet } from "./planet";
import { isBare } from "./shore";
import { room, type Site } from "./site";
import { bankAt, heightAt } from "./water";

const WOOD = "#9a5f3c", BARK = "#a3785a", POT = "#b9603a";
const LEAVES = ["#5f8f4e", "#6f9a52", "#7fa85a", "#4f8050"];
const FLOWERS = ["#f2b632", "#e8964a", "#e07a9a", "#c8453c", "#f6e3c0"];

export type Tree = "neem" | "gulmohar" | "ashoka" | "palm" | "pine" | "deodar";

/** One lump of leaves: there are hundreds of these. */
const clump = (kit: Kit, r: number, color: string, at: Vec3, scale: Vec3 = [1, 0.85, 1]) => foliage(kit, [{ at, r, scale }], color);

/** A branch that thins towards its end. */
function limb(kit: Kit, points: Vec3[], thick: number, thin: number, id: number, color = BARK) {
  const segments = 8, sides = 7;
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const g = new THREE.TubeGeometry(curve, segments, 1, sides);
  const { position, normal } = g.attributes;
  const middle = new THREE.Vector3();
  for (let i = 0; i <= segments; i++) {
    curve.getPointAt(i / segments, middle);
    const r = THREE.MathUtils.lerp(thick, thin, i / segments);
    for (let j = i * (sides + 1); j < (i + 1) * (sides + 1); j++) position.setXYZ(j, middle.x + normal.getX(j) * r, middle.y + normal.getY(j) * r, middle.z + normal.getZ(j) * r);
  }
  kit.add(g, color, { id });
}

/** A broad street tree: a forking trunk under a few flattened clouds of leaves. */
export function broadleaf(kit: Kit, x: number, z: number, size: number, tone = 0, lean = 0.6, wide = 1, bloom?: string) {
  const s = (px: number, y: number, pz: number): Vec3 => [x + px * size * wide, y * size, z + pz * size * wide];
  const fork = s(-0.05 * lean, 1.75, 0);
  const id = newId();
  limb(kit, [s(0, -0.05, 0), s(0.09 * lean, 0.9, 0), fork], 0.22 * size, 0.15 * size, id);
  kit.leaf(0.155 * size, BARK, { at: fork, id });
  const lumps: [number, number, number, number][] = [[0.05, 4.15, 0, 1.2], [1.2, 3.35, 0.3, 0.92], [-1.2, 3.5, -0.3, 0.95], [0.25, 3.2, 1.1, 0.82], [-0.25, 3.3, -1.1, 0.85], [0.5, 4.85, -0.15, 0.72]];
  for (const [dx, y, dz] of lumps.slice(0, 5)) limb(kit, [fork, s(dx * 0.42 - 0.04 * lean, 2.4, dz * 0.42), s(dx * 0.85, y - 0.45, dz * 0.85)], 0.115 * size, 0.05 * size, id);
  foliage(kit, lumps.map(([dx, y, dz, r]) => ({ at: s(dx, y, dz), r: r * size, scale: [wide, bloom ? 0.62 : 0.76, wide] })), LEAVES[tone % 4], { bloom, sprigs: 9 });
}

/**
 * One coconut leaf: a rib that rises and then bows under its own weight, with leaflets hanging off both sides.
 * It grows out along +x from the origin.
 */
function frond(length: number, rise: number, droop: number, seed: number) {
  const positions: number[] = [], normals: number[] = [];
  const rib = (t: number) => new THREE.Vector3(length * (t - 0.16 * droop * t * t), length * (rise * t - droop * t * t), length * 0.08 * Math.sin(seed) * t * t);
  const pairs = 17, up = new THREE.Vector3(0, 1, 0);
  const push = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, n: THREE.Vector3) => {
    for (const v of [a, b, c]) {
      positions.push(v.x, v.y, v.z);
      normals.push(n.x, n.y, n.z);
    }
  };
  for (let i = 0; i <= pairs; i++) {
    const t = 0.13 + (0.87 * i) / pairs;
    const root = rib(t), along = rib(Math.min(1.02, t + 0.02)).sub(rib(t - 0.02)).normalize();
    // Short near the trunk, longest a third of the way out, short again at the tip
    const long = length * 0.36 * Math.sin(Math.PI * Math.min(1, 0.2 + t * 0.72)) ** 0.8 * (1 + 0.1 * Math.sin(i * 2.7 + seed));
    const wide = length * 0.034;
    for (const side of [-1, 1]) {
      const out = new THREE.Vector3(0, 0, side).multiplyScalar(1 - 0.45 * t).addScaledVector(along, 0.45 + 0.6 * t);
      out.y -= 0.34 + 0.12 * Math.sin(i * 1.9 + seed + side);
      out.normalize();
      const tip = root.clone().addScaledVector(out, long).addScaledVector(up, -long * 0.16);
      const waist = root.clone().addScaledVector(out, long * 0.42);
      const a = waist.clone().addScaledVector(along, wide), b = waist.clone().addScaledVector(along, -wide);
      const n = new THREE.Vector3().crossVectors(along, out).multiplyScalar(-side).normalize().lerp(up, 0.35).normalize();
      push(root, a, b, n);
      push(a, tip, b, n);
    }
  }
  // The rib itself: a thin blade standing on edge, and one lying flat
  for (let i = 0; i < 8; i++) for (const [dy, dz] of [[1, 0], [0, 1]]) {
    const a = rib(i / 8), b = rib((i + 1) / 8), w = (s: number) => 0.022 * length * (1 - s * 0.85) * 0.6;
    const edge = (p: THREE.Vector3, s: number, k: number) => p.clone().add(new THREE.Vector3(0, dy * w(s) * k, dz * w(s) * k));
    const [p, q, r, s] = [edge(a, i / 8, 1), edge(a, i / 8, -1), edge(b, (i + 1) / 8, 1), edge(b, (i + 1) / 8, -1)];
    push(p, q, r, up);
    push(q, s, r, up);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(new Array((positions.length / 3) * 2).fill(0), 2));
  return g;
}

/** A coconut palm: a ringed trunk that leans and then straightens, a mop of feathery leaves, and coconuts. */
function palm(kit: Kit, size: number, lean: number, tone: number) {
  const id = newId(), side = lean < 0 ? -1 : 1, bow = (0.55 + Math.abs(lean) * 0.6) * side;
  const middle = (t: number): Vec3 => [bow * Math.sin(t * 1.75) * size * 0.9, 5.3 * t * size, 0.35 * t * t * size];
  const points = Array.from({ length: 9 }, (_, i) => middle(i / 8));
  points[0][1] = -0.05;
  limb(kit, points, 0.15 * size, 0.085 * size, id, "#b08a68");
  kit.turned([[0.27, -0.05], [0.235, 0.12], [0.17, 0.34], [0.14, 0.55]], "#b08a68", { scale: size, id });
  // The scars old leaves leave behind
  for (let i = 1; i < 15; i++) {
    const t = i / 15, at = middle(t), next = middle(t + 0.02);
    const r = THREE.MathUtils.lerp(0.156, 0.09, t) * size;
    kit.tube(r, r * 1.05, 0.035 * size, "#8f6c52", { at, rot: [Math.atan2(next[2] - at[2], next[1] - at[1]), 0, -Math.atan2(next[0] - at[0], next[1] - at[1])], id, ink: 0.4 }, 9);
  }
  const top = middle(1), greens = ["#7fa85a", "#5f8f4e", "#8fb45f", "#4f8050"];
  const crown = crownId();
  const leaf = (n: number, i: number, length: number, rise: number, droop: number, spin: number, color: string) =>
    kit.add(frond(length * size, rise, droop, i + tone), color, { at: [top[0], top[1] + n * size, top[2]], rot: [0, spin, 0], id: crown, ink: 0.9 });
  // Old leaves hang, the next ones arch, and the youngest stand up in the middle.
  for (let i = 0; i < 6; i++) leaf(-0.04, i, 1.95, 0.12, 0.72, i * 1.047 + 0.4, greens[3]);
  for (let i = 0; i < 8; i++) leaf(0.03, i + 6, 2.35 + (i % 3) * 0.12, 0.5, 0.72, i * 0.785 + tone, greens[i % 2]);
  for (let i = 0; i < 4; i++) leaf(0.07, i + 14, 1.7, 0.95, 0.68, i * 1.571 + 0.7 + tone, greens[2]);
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05 + tone, r = 0.2 + (i % 2) * 0.05;
    kit.leaf(0.12 * size, i % 3 ? "#9aa84e" : "#b98146", { at: [top[0] + Math.cos(a) * r * size, top[1] - (0.13 + (i % 2) * 0.13) * size, top[2] + Math.sin(a) * r * size], scale: [1, 1.15, 1], ink: 0.8 });
  }
}

/** Draws a tree, makes its trunk solid, and keeps the camera out of its crown. */
export function grow(site: Site, kind: Tree, x: number, z: number, size = 1) {
  site.trees.push([x, z, size]);
  site.group(x, z, 0, () => shape(site, kind, size, Math.sin(x * 3 + z * 7), Math.round(Math.abs(x))), heightAt(toPlanet(site.index, x, z)));
}

function shape(site: Site, kind: Tree, size: number, lean: number, tone: number) {
  const kit = site.props;
  const x = 0, z = 0;
  if (kind === "pine") {
    // A tall bare trunk with a few flat clouds of needles near the top
    const tip: [number, number, number] = [lean * 0.7 * size, 6.6 * size, 0.2 * size];
    kit.line([[0, 0, 0], [lean * 0.2 * size, 3 * size, 0], tip], 0.13 * size, "#a87a5c");
    const clouds = [[0, 6.7, 0, 0.95], [0.75, 5.7, 0.3, 0.7], [-0.7, 5.2, -0.3, 0.72], [0.35, 4.5, -0.6, 0.5]].map(([dx, y, dz, r], i) => {
      const px = dx + (lean * 0.7 * y) / 6.6;
      if (i) kit.line([[(lean * 0.7 * (y - 0.6)) / 6.6 * size, (y - 0.6) * size, 0], [px * size, y * size, dz * size]], 0.045 * size, "#a87a5c", { ink: 0.6 }, 4);
      return { at: [px * size, y * size, dz * size] as Vec3, r: r * 1.12 * size, scale: [1.2, 0.66, 1.1] as Vec3 };
    });
    foliage(kit, clouds, LEAVES[tone % 2 ? 3 : 0], { sprigs: 6 });
    site.block(0, 0, 0.36 * size, 0.36 * size, 4);
    return;
  }
  if (kind === "deodar") {
    kit.tube(0.1 * size, 0.15 * size, 1 * size, WOOD, { at: [0, 0.5 * size, 0] }, 8);
    foliage(kit, [[1.35, 1.12], [2.2, 0.92], [3.05, 0.7], [3.8, 0.48], [4.4, 0.27]].map(([y, r], i) => ({ at: [Math.sin(i * 2 + lean) * 0.08 * size, y * size, 0], r: r * size, scale: [1, 0.82, 1] })), LEAVES[tone % 2 ? 3 : 0], { sprigs: 6 });
    site.block(0, 0, 0.5 * size, 0.5 * size, 3);
    site.overhead.push(...site.upstairs(0, 0, 1.6 * size, 1.6 * size, 4.6 * size, 0.8 * size));
    return;
  }
  if (kind === "ashoka") {
    kit.tube(0.09 * size, 0.13 * size, 1.2 * size, WOOD, { at: [x, 0.6 * size, z] }, 8);
    // The tall, narrow kind that lines Delhi driveways
    foliage(kit, [[1.35, 0.5], [2.15, 0.56], [3, 0.5], [3.8, 0.4], [4.5, 0.28]].map(([y, r]) => ({ at: [x, y * size, z], r: r * size, scale: [1, 1.15, 1] })), LEAVES[lean > 0 ? 3 : 0], { sprigs: 5 });
    site.block(x, z, 0.4 * size, 0.4 * size, 3);
    site.overhead.push(...site.upstairs(x, z, 1.1 * size, 1.1 * size, 5 * size, 0.9 * size));
    return;
  }
  if (kind === "palm") {
    palm(kit, size, lean, tone);
    site.block(x, z, 0.34 * size, 0.34 * size, 3);
    return;
  }
  const wide = kind === "gulmohar" ? 1.25 : 1;
  broadleaf(kit, x, z, size, tone, lean, wide, kind === "gulmohar" ? "#e0633f" : undefined);
  site.block(x, z, 0.42 * size, 0.42 * size, 3);
  site.overhead.push(...site.upstairs(x, z, 3.1 * size * wide, 3.1 * size * wide, 5 * size, 2.6 * size));
}

export function bush(kit: Kit, x: number, z: number, size: number, flower?: string) {
  const lumps = [0, 1, 2, 3].map((i) => {
    const a = i * 1.7 + x;
    return { at: [x + Math.cos(a) * 0.27 * size, (0.22 + (i % 2) * 0.1) * size, z + Math.sin(a) * 0.27 * size] as Vec3, r: (0.34 + (i % 3) * 0.06) * size, scale: [1, 0.85, 1] as Vec3 };
  });
  foliage(kit, lumps, LEAVES[Math.abs(Math.round(x * 3 + z)) % 4], { sprigs: 2 });
  if (flower) for (let i = 0; i < 8; i++) {
    const a = i * 0.85 + x;
    kit.add(new THREE.IcosahedronGeometry(0.06, 0), flower, { at: [x + Math.cos(a) * 0.46 * size, (0.42 + (i % 3) * 0.09) * size, z + Math.sin(a) * 0.46 * size], ink: 0.5 });
  }
}

/** A clipped hedge along x, relative to the current group. */
export function hedge(site: Site, x: number, z: number, length: number, height = 0.75, turn = 0) {
  const n = Math.round(length / 0.5);
  foliage(site.props, Array.from({ length: n }, (_, i) => {
    const d = ((i + 0.5) / n - 0.5) * (length - 0.2);
    return { at: [x + Math.cos(turn) * d, height * 0.5, z - Math.sin(turn) * d], r: 0.4, scale: [1, height * 1.25, 0.8] };
  }), LEAVES[0], { sprigs: Math.round(length) });
  site.block(x, z, length, 0.5, height, turn);
}

/** A round brick-edged bed. */
export function flowerBed(site: Site, x: number, z: number, r: number, color: string) {
  const kit = site.props;
  kit.tube(r, r, 0.16, "#c4704f", { at: [x, 0.08, z] }, 22).tube(r - 0.12, r - 0.12, 0.06, "#7a5040", { at: [x, 0.16, z], ink: 0.4 }, 22);
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4, d = (r - 0.22) * Math.sqrt((i + 0.5) / 16);
    const at: [number, number, number] = [x + Math.cos(a) * d, 0.27, z + Math.sin(a) * d];
    clump(kit, 0.16, LEAVES[i % 4], at);
    kit.add(new THREE.IcosahedronGeometry(0.085, 0), i % 4 ? color : FLOWERS[4], { at: [at[0], 0.42, at[2]], ink: 0.6 });
  }
  site.block(x, z, r * 1.7, r * 1.7, 0.4);
}

export function pot(kit: Kit, x: number, y: number, z: number, size: number, n: number) {
  kit.tube(0.15 * size, 0.1 * size, 0.24 * size, n % 3 ? POT : "#3d78a8", { at: [x, y + 0.12 * size, z] }, 10);
  for (let i = 0; i < 3; i++) clump(kit, 0.16 * size, LEAVES[(i + n) % 4], [x + Math.cos(i * 2.1 + n) * 0.09 * size, y + (0.34 + i * 0.09) * size, z + Math.sin(i * 2.1 + n) * 0.09 * size]);
  if (n % 2) kit.add(new THREE.IcosahedronGeometry(0.06 * size, 0), FLOWERS[n % 5], { at: [x + 0.06, y + 0.62 * size, z + 0.08], ink: 0.5 });
}

/** Bougainvillea climbing a wall corner, relative to the current group. */
export function creeper(kit: Kit, x: number, z: number, height: number, n: number) {
  const steps = Math.floor(height / 0.42);
  for (let i = 0; i < steps; i++) {
    const t = i / steps;
    const dx = Math.sin(i * 1.3 + n) * 0.22 * (0.4 + t);
    clump(kit, 0.26 + t * 0.12, LEAVES[(i + n) % 4], [x + dx, 0.2 + i * 0.42, z], [1, 0.9, 0.5]);
    if (i % 2) clump(kit, 0.14 + t * 0.07, n % 2 ? "#d8487a" : "#e8784a", [x + dx * 1.6, 0.36 + i * 0.42, z + 0.1], [1, 0.8, 0.5]);
  }
}

/** Trees at chosen spots, skipping any that turn out to be taken. */
export function avenue(site: Site, spots: [Tree, number, number, number][]) {
  for (const [kind, x, z, size] of spots) if (room(site, x, z) > 0.3 * size && bankAt(toPlanet(site.index, x, z)) > 0.5) grow(site, kind, x, z, size);
}

/** Fills whatever is still empty with trees, bushes and grass, always in the same places. */
export function meadow(site: Site, seed: number, trees: number, bushes: number, patches: number, kinds: Tree[] = ["neem", "gulmohar", "neem", "ashoka"]) {
  let s = seed;
  const { ox, oz } = districts[site.index];
  const random = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const taken: [number, number, number][] = [];
  const spread = (count: number, gap: number, apart: number, draw: (x: number, z: number, n: number, height: number) => void) => {
    let done = 0;
    for (let tries = 0; done < count && tries < count * 25; tries++) {
      const x = (random() - 0.5) * 40 + ox, z = (random() - 0.5) * 40 + oz;
      if (reach(site.index, x, z) > 0.96 - gap * 0.03) continue;
      if (site.clear.some(([cx, cz, w, d]) => Math.abs(x - cx) < w / 2 + gap * 0.5 && Math.abs(z - cz) < d / 2 + gap * 0.5)) continue;
      if (taken.some(([tx, tz, r]) => Math.hypot(tx - x, tz - z) < Math.max(apart, r))) continue;
      const p = toPlanet(site.index, x, z);
      if (bankAt(p) < gap + 0.45 || isBare(p)) continue;
      const height = heightAt(p);
      // Nothing takes root on a cliff.
      if ([[0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4]].some(([a, b]) => Math.abs(heightAt(toPlanet(site.index, x + a, z + b)) - height) > 0.35)) continue;
      if (room(site, x, z) < gap) continue;
      taken.push([x, z, apart * 0.4]);
      draw(x, z, done++, height);
    }
  };
  spread(trees, 0.75, 2.7, (x, z, n) => grow(site, kinds[n % kinds.length], x, z, 0.85 + random() * 0.4));
  spread(bushes, 0.45, 1.1, (x, z, n, height) => site.group(0, 0, 0, () => bush(site.props, x, z, 0.8 + random() * 0.5, n % 2 ? FLOWERS[n % 5] : undefined), height));
  const paved = (x: number, z: number) => site.clear.some(([cx, cz, w, d]) => Math.abs(x - cx) < w / 2 && Math.abs(z - cz) < d / 2);
  /** Height of the ground where grass can grow, and nothing where it can't. */
  const open = (x: number, z: number) => {
    const p = toPlanet(site.index, x, z);
    if (paved(x, z) || bankAt(p) < 0.7 || room(site, x, z) < 0.03) return null;
    const height = heightAt(p);
    if (height < 0.02 && !lawnAt(p)) return null;
    if (isBare(p)) return null;
    return height;
  };
  spread(patches, 0.15, 0.9, (x, z, n) => site.grass.patch(site.index, x, z, n, random, open));
}
