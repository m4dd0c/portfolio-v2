import * as THREE from "three";
import { newId, type Kit, type Vec3 } from "./kit";
import { foliage } from "./leaves";
import { districts, reach, toPlanet } from "./planet";
import type { Site } from "./site";
import { bankAt, heightAt } from "./water";

const WOOD = "#9a5f3c", BARK = "#a3785a", POT = "#b9603a";
const LEAVES = ["#5f8f4e", "#6f9a52", "#7fa85a", "#4f8050"];
const FLOWERS = ["#f2b632", "#e8964a", "#e07a9a", "#c8453c", "#f6e3c0"];

export type Tree = "neem" | "gulmohar" | "ashoka" | "palm" | "pine" | "deodar";

/** One lump of leaves: there are hundreds of these. */
const clump = (kit: Kit, r: number, color: string, at: Vec3, scale: Vec3 = [1, 0.85, 1]) => foliage(kit, [{ at, r, scale }], color);

/** A branch that thins towards its end. */
function limb(kit: Kit, points: Vec3[], thick: number, thin: number, id: number) {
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
  kit.add(g, BARK, { id });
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
    const top: [number, number, number] = [x + lean * 0.7 * size, 5.2 * size, z + 0.35 * size];
    kit.line([[x, 0, z], [x + lean * 0.15 * size, 2.4 * size, z], top], 0.13 * size, "#a8805c");
    for (let i = 0; i < 9; i++) {
      const frond = new THREE.ConeGeometry(0.34, 2.3, 4).scale(1, 1, 0.16).translate(0, 1.1, 0).rotateY(Math.PI / 2).rotateZ(-(Math.PI / 2 + (i % 2 ? 0.55 : 0.12))).rotateY(i * 0.7);
      kit.add(frond, LEAVES[i % 3], { at: top, scale: size, ink: 0.8 });
    }
    for (let i = 0; i < 3; i++) kit.leaf(0.13 * size, "#8a9a4a", { at: [top[0] + Math.cos(i * 2.1) * 0.18, top[1] - 0.16, top[2] + Math.sin(i * 2.1) * 0.18] });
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

/** A few blades, sometimes with a flower. */
function tuft(kit: Kit, x: number, z: number, n: number) {
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4 + n;
    kit.add(new THREE.ConeGeometry(0.035, 0.24 + (i % 3) * 0.08, 3), LEAVES[(i + n) % 4], { at: [x + Math.cos(a) * 0.08, 0.13, z + Math.sin(a) * 0.08], rot: [Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35], ink: 0.5 });
  }
  if (n % 3 === 0) for (let i = 0; i < 3; i++) kit.add(new THREE.IcosahedronGeometry(0.05, 0), FLOWERS[n % 5], { at: [x + Math.cos(i * 2.1) * 0.15, 0.24 + i * 0.04, z + Math.sin(i * 2.1) * 0.15], ink: 0.5 });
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

/** Distance from a point to the nearest thing standing there. */
function room(site: Site, x: number, z: number) {
  let best = Infinity;
  for (const b of site.solids) {
    if (b.top < 0.3) continue;
    const dx = x - b.x, dz = z - b.z;
    const u = Math.abs(dx * b.cos - dz * b.sin) - b.hx, v = Math.abs(dx * b.sin + dz * b.cos) - b.hz;
    best = Math.min(best, Math.hypot(Math.max(u, 0), Math.max(v, 0)));
  }
  return best;
}

/** Trees at chosen spots, skipping any that turn out to be taken. */
export function avenue(site: Site, spots: [Tree, number, number, number][]) {
  for (const [kind, x, z, size] of spots) if (room(site, x, z) > 0.3 * size && bankAt(toPlanet(site.index, x, z)) > 0.5) grow(site, kind, x, z, size);
}

/** Fills whatever is still empty with trees, bushes and grass, always in the same places. */
export function meadow(site: Site, seed: number, trees: number, bushes: number, tufts: number, kinds: Tree[] = ["neem", "gulmohar", "neem", "ashoka"]) {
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
      if (bankAt(p) < gap + 0.45) continue;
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
  spread(tufts, 0.15, 0.55, (x, z, n, height) => site.group(0, 0, 0, () => tuft(site.props, x, z, n), height));
}
