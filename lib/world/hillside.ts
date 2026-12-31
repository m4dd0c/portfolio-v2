import * as THREE from "three";
import { avenue, bush } from "./green";
import { Kit, paint } from "./kit";
import { BRIDGE, FALLS, freshBank, hillAt, hump, lane, MASSIF, RIVER, trail } from "./land";
import { toon } from "./materials";
import { CREAM, WOOD } from "./parts";
import { slabMaterial, strip } from "./road";
import { HILL, reach, toPlanet } from "./planet";
import type { Site } from "./site";
import { cliffSign } from "./wordplay";
import { hoarding, milestone, speedSign } from "./street";
import { bankAt, heightAt } from "./water";

const STONES = ["#b59a86", "#a68c80", "#c4a78c"];

function boulder(site: Site, x: number, z: number, r: number, n: number, solid = true) {
  const y = hillAt(x, z);
  site.props.add(new THREE.IcosahedronGeometry(r, 1), STONES[n % 3], { at: [x, y + r * 0.3, z], rot: [n, n * 2.1, n * 0.7], scale: [1.15, 0.8, 1], ink: 0.8 });
  if (solid) site.block(x, z, r * 1.7, r * 1.6, y + r * 0.95, n, y);
}

/** A flat strip of water between two banks, laid over whatever is underneath. */
function stream(line: [number, number][], width: (i: number) => number, height: (x: number, z: number) => number) {
  const across = 4;
  const positions: number[] = [], uvs: number[] = [], index: number[] = [];
  let along = 0;
  line.forEach(([x, z], i) => {
    const [ax, az] = line[Math.max(i - 1, 0)], [bx, bz] = line[Math.min(i + 1, line.length - 1)];
    const length = Math.hypot(bx - ax, bz - az) || 1;
    if (i) along += Math.hypot(x - line[i - 1][0], z - line[i - 1][1], height(x, z) - height(line[i - 1][0], line[i - 1][1]));
    for (let j = 0; j <= across; j++) {
      const side = (j / across) * 2 - 1;
      const px = x + (-(bz - az) / length) * side * width(i), pz = z + ((bx - ax) / length) * side * width(i);
      positions.push(px, height(px, pz), pz);
      uvs.push(side, along);
      if (i && j) {
        const a = i * (across + 1) + j;
        index.push(a, a - across - 1, a - across - 2, a, a - across - 2, a - 1);
      }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return paint(g, "#3f8f98", 0.5);
}

/** The rock itself, as a fine net over `hillAt`. */
function massif() {
  const { x0, x1, z0, z1 } = MASSIF, step = 0.25;
  const nx = Math.round((x1 - x0) / step), nz = Math.round((z1 - z0) / step);
  const positions: number[] = [], index: number[] = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = x0 + i * step, z = z0 + j * step;
    // Bare edges are tucked under the lawn.
    positions.push(x, hillAt(x, z) || -0.12, z);
    if (!i || !j) continue;
    const a = j * (nx + 1) + i;
    const corners = [a, a - 1, a - nx - 1, a - nx - 2];
    if (corners.every((c) => positions[c * 3 + 1] < 0)) continue;
    index.push(a, a - nx - 1, a - nx - 2, a, a - nx - 2, a - 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(new Array((positions.length / 3) * 2).fill(0), 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return paint(g, "#c4a07c", 0.9);
}

/** The road's stone bridge: an open arch on each side, with walls along the top that follow the hump. */
function bridge(site: Site) {
  const { props } = site;
  const { x: cx, reach, half } = BRIDGE;
  const profile = (lift: number, from = -reach, to = reach) => Array.from({ length: 25 }, (_, i): [number, number] => {
    const x = from + ((to - from) * i) / 24;
    return [x, hump(cx + x) + lift];
  });
  const arch = Array.from({ length: 21 }, (_, i): [number, number] => [Math.cos((i / 20) * Math.PI) * 2.05, Math.sin((i / 20) * Math.PI) * 0.72 - 0.03]);
  for (const s of [-1, 1]) {
    site.group(cx, lane(cx) + s * (half - 0.14), -Math.atan(lane(cx + 0.5) - lane(cx - 0.5)), () => {
      props.cut([...profile(0.42), [reach, -0.03], ...arch, [-reach, -0.03]], 0.28, "#c9a08f");
      props.cut([...profile(0.53), ...profile(0.41).reverse()], 0.42, CREAM);
      const ring = Array.from({ length: 21 }, (_, i): [number, number] => [Math.cos((i / 20) * Math.PI) * 2.3, Math.max(0, Math.sin((i / 20) * Math.PI)) * 0.89 - 0.03]);
      props.cut([...ring, ...[...arch].reverse()], 0.36, "#a87d74", { ink: 0.8 });
      for (const e of [-1, 1]) {
        props.box(0.5, 0.78, 0.5, "#c9a08f", { at: [e * reach, 0.39, 0] }).box(0.6, 0.1, 0.6, CREAM, { at: [e * reach, 0.8, 0] });
        site.block(e * reach, 0, 0.5, 0.5, 0.85);
      }
      for (let x = -reach + 0.4; x < reach; x += 0.8) site.block(x, 0, 0.82, 0.32, hump(cx + x) + 0.53);
    });
  }
}

/** An arched footbridge of planks, for crossing in the meadow. */
function footbridge(site: Site, x: number, z: number, turn: number) {
  const { props } = site;
  const span = 5.6, n = 21;
  const rise = (t: number) => 0.1 + 0.58 * Math.cos((t * Math.PI) / span) ** 2;
  site.group(x, z, turn, () => {
    for (let i = 0; i < n; i++) {
      const at = ((i + 0.5) / n - 0.5) * span;
      props.box(span / n - 0.03, 0.07, 1.25, i % 2 ? WOOD : "#a86a44", { at: [at, rise(at) - 0.035, 0], ink: 0.8 });
      site.block(at, 0, span / n + 0.02, 1.25, rise(at), 0, rise(at) - 0.1);
    }
    for (const s of [-1, 1]) {
      const rail = (lift: number, r: number) => props.line([-0.5, -0.25, 0, 0.25, 0.5].map((t): [number, number, number] => [t * span, rise(t * span) + lift, s * 0.6]), r, WOOD);
      rail(0.62, 0.035);
      rail(-0.06, 0.06);
      for (const t of [-0.48, -0.24, 0, 0.24, 0.48]) props.box(0.08, 0.68, 0.08, WOOD, { at: [t * span, rise(t * span) + 0.3, s * 0.6] });
      for (const t of [-0.375, -0.125, 0.125, 0.375]) site.block(t * span, s * 0.64, span / 4, 0.08, rise(t * span) + 0.65, 0, rise(t * span));
    }
  });
}

/** From the seaside's promenade, up the river bank to the footbridge. */
const PATH = trail([[0, 18.85], [1.5, 16.6], [3.6, 13.9], [5.2, 11.2], [5.2, 8.6]], 1);

/** A rocky hill: a river from under its summit, waterfalls, a pond to wade in and a bridge on the way to the sea. */
export function buildHillSide(site: Site) {
  const { props } = site;
  const place = (geometry: THREE.BufferGeometry, material: THREE.Material, shadow: boolean) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    site.place(mesh, 0.9);
  };
  place(massif(), toon({ defines: { ROCK: "" } }), true);

  const water = toon({ defines: { FLOW: "" } });
  for (const { width, line } of FALLS) {
    // Over a lip water leaves the rock behind, so it hangs a little in front of it.
    const surface = (x: number, z: number) => Math.max(hillAt(x, z - 0.28), hillAt(x, z)) + 0.1;
    place(stream(trail(line, 0.07), (i) => width * (0.8 + 0.2 * Math.min(1, i / 40)), surface), water, false);
  }

  // The spring: big stones and trees heaped over the place where the river starts, so nobody ever quite sees it
  ([[2.1, -18, 1.25], [0.7, -17.7, 0.8], [3.4, -17.2, 0.85], [2.9, -18.5, 0.9]] as const).forEach(([x, z, r], i) => boulder(site, x, z, r, i));

  // Stones round the pond and down both banks. The big flat one is for sitting on (and, one day, singing).
  const banks: [number, number, number][] = [[-13.2, 3.9, 0.5], [12.6, 4.6, 0.8], [13.6, 5.4, 0.5], [-12.6, 13.2, 0.8], [8, 14.4, 0.6]];
  for (let i = 0; i < 90; i++) {
    const a = i * 2.4, [rx, rz] = RIVER[Math.floor((i / 90) * RIVER.length)];
    const pond = i % 3 === 0;
    const x = pond ? Math.sin(a) * (2 + (i % 7) * 0.65) - 0.4 : rx + (i % 2 ? 1 : -1) * (1.7 + (i % 5) * 0.32);
    const z = pond ? -5.4 + Math.cos(a) * (1 + (i % 5) * 0.5) : rz + Math.sin(a) * 0.5;
    const r = 0.18 + (i % 6) * 0.07, bank = freshBank(x, z);
    if (bank < r * 0.2 || bank > 0.8 || hillAt(x, z) > 0.4 || bankAt(toPlanet(HILL, x, z)) < r * 0.2 || reach(HILL, x, z) > 0.94 || (Math.abs(z) < 3.4 && Math.abs(x - BRIDGE.x) < 6) || Math.abs(z - 8.1) < 1.3) continue;
    if (banks.every(([bx, bz, br]) => Math.hypot(bx - x, bz - z) > br + r + 0.35)) banks.push([x, z, r]);
  }
  banks.forEach(([x, z, r], i) => boulder(site, x, z, r, i, r > 0.24));
  ([[-3.4, -14, 0.5], [2.6, -13.6, 0.5], [2.4, -10.4, 0.45], [-2.8, -9.8, 0.4], [-4.8, -13, 0.6], [6.6, -11, 0.5], [-1.4, -11.4, 0.2], [1.5, -11.2, 0.22]] as const).forEach(([x, z, r], i) => boulder(site, x, z, r, i + 5, r > 0.3));
  props.soft(1.7, 0.55, 1.2, 0.2, "#c4a78c", { at: [6.4, 0.26, -4.4], rot: [0, 0.4, 0.03] });
  site.block(6.4, -4.4, 1.7, 1.2, 0.54, 0.4);

  bridge(site);
  place(strip(PATH, -0.85, 0.85, 0.02, "#d8c0a6"), slabMaterial(), false);
  footbridge(site, 2.3, 8.1, 0.12);
  // Slow down for the hump. And a stone where the road comes in from the old town
  speedSign(site, -7.1, lane(-7.1) - 2.75, -Math.PI / 2 + 0.25);
  cliffSign(site, -4.4, -9.8, -2.4);
  milestone(site, -16.4, lane(-16.4) - 2.65, -Math.PI / 2 + 0.6);
  hoarding(site, -10.2, 3.9, Math.PI - 0.25, "कुछ तूफ़ानी करते हैं", "TAKE THE RAMP. JUMP IN.", "#2f6b68");

  // Lily pads in the still corners of the pond
  for (const [x, z, r] of [[-3.6, -5.4, 0.3], [-3.1, -5.9, 0.2], [-4.4, -6.3, 0.22], [3.9, -5.2, 0.28], [3.5, -4.8, 0.18]] as const) props.tube(r, r, 0.02, "#6f9a52", { at: [x, 0.03, z], ink: 0.8 }, 14);

  site.clear.push([-7.6, 9, 7, 6.6], ...PATH.map(([x, z]): [number, number, number, number] => [x, z, 2.4, 2.4]), [-15, -7.4, 3.6, 9], [-8, -11.5, 15, 3.4], [-1, -11, 7, 4.4], [6.4, -4.4, 2.4, 2], [2.3, 8.1, 7.4, 2]);
  avenue(site, [
    ["pine", -4.6, -15.6, 1.05], ["pine", 3.6, -11.6, 0.6], ["deodar", 3.9, -18.2, 0.62], ["deodar", 0.2, -18.4, 0.55], ["pine", 4.6, -16.6, 0.5], ["pine", -5.6, -18, 0.8], ["deodar", -7.2, -17.6, 0.7], ["deodar", 9, -15.2, 0.85], ["pine", 10.6, -13.8, 0.9], ["deodar", 7.4, -14.2, 0.7],
    ["pine", -6.4, -4.6, 1.1], ["deodar", 8.8, -4.4, 1.1], ["pine", 11.6, -5.2, 1.15], ["pine", -9.4, -5.2, 1], ["deodar", -12.6, -5.4, 1.1], ["deodar", 14.4, -5.6, 1],
    ["pine", 9.8, 4.6, 1.15], ["deodar", 8.6, 8.4, 1.25], ["pine", 10.4, 10.6, 1.1], ["deodar", -14.2, 6.6, 1.2], ["pine", -4.4, 14, 1.1], ["gulmohar", 7.4, 13, 1.2],
  ]);
  for (const [x, z] of [[-5.4, -5.2], [5.6, -6.4], [-3.4, -10.6], [6.6, -10]]) site.group(0, 0, 0, () => bush(props, x, z, 1, "#f2b632"), hillAt(x, z));

  // Flecks of water thrown up wherever it lands: x, z, how wide, how high
  const spray = new THREE.Group();
  const landings = [[0, -7.6, 1.4, 1], [0, -7.6, 1.4, 1], [0.4, -13.1, 1.1, 0.7], [4.4, -7, 0.45, 0.6]] as const;
  const fleck = new Kit().add(new THREE.OctahedronGeometry(0.024, 1), "#fff4e2", { ink: 0, glow: 0.4, scale: [1, 1.5, 1] }).mesh(mist);
  const drops = Array.from({ length: 56 }, (_, i) => {
    const drop = new THREE.Mesh(fleck.geometry, mist);
    spray.add(drop);
    const [x, z, spread, size] = landings[i % 4], a = i * 2.4;
    return { drop, size, x: x + Math.sin(a) * spread * 0.9, z: z + Math.abs(Math.cos(a)) * 0.35, ground: 0 };
  });
  for (const d of drops) d.ground = Math.min(heightAt(toPlanet(HILL, d.x, d.z)), 4.4);
  site.root.add(spray);
  return (time: number) => {
    drops.forEach(({ drop, size, x, z, ground }, i) => {
      // Up and over, each on its own throw
      const t = (time * (1.25 + (i % 5) * 0.14) + i * 0.37) % 1, throwUp = (0.75 + (i % 7) * 0.22) * size;
      toPlanet(HILL, x + Math.sin(i * 1.9) * t * 0.35, z + 0.05 + t * (0.25 + (i % 4) * 0.13), ground + 0.02 + 4 * throwUp * 0.3 * t * (1 - t), drop.position);
      drop.scale.setScalar((0.7 + (i % 3) * 0.35) * Math.min(1, (1 - t) * 4));
    });
  };
}
const mist = toon();
