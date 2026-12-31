import * as THREE from "three";
import { avenue, bush } from "./green";
import { Kit, paint } from "./kit";
import { BRIDGE, BROOK, FALLS, hillAt, PLUNGE, trail } from "./land";
import { toon } from "./materials";
import { CREAM, WOOD } from "./parts";
import { HILL, toPlanet } from "./planet";
import type { Site } from "./site";
import { hoarding } from "./street";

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
  const [x0, x1, z0, z1, step] = [-16.4, 14.6, -16.6, -4.6, 0.25];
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

/** A rocky hill with a stream along the top, two waterfalls, a pool to swim in and a brook to the sea. */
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
    const points = trail(line, 0.07);
    // Over a lip water leaves the rock behind, so it hangs a little in front of it.
    const surface = (x: number, z: number) => Math.max(hillAt(x, z - 0.28), hillAt(x, z)) + 0.1;
    place(stream(points, (i) => width * (0.8 + 0.2 * Math.min(1, i / 40)), surface), water, false);
  }
  place(stream(trail(BROOK.line, 0.3).filter(([, z]) => z < BRIDGE.from + 0.2), () => BROOK.width, () => 0.045), water, false);
  place(stream(trail(BROOK.line, 0.3).filter(([, z]) => z > BRIDGE.to - 0.2), () => BROOK.width, () => 0.045), water, false);
  // The pool: rings of water spreading from the foot of the fall
  const rim: [number, number][] = Array.from({ length: 49 }, (_, i) => [Math.sin((i / 24) * Math.PI), Math.cos((i / 24) * Math.PI)]);
  const pool = new THREE.BufferGeometry();
  const at: number[] = [], uv: number[] = [];
  for (let i = 0; i < 48; i++) for (const [s, k] of [[0, i], [1, i], [1, i + 1]]) {
    at.push(PLUNGE.x + rim[k][0] * s * PLUNGE.rx, 0.055, PLUNGE.z + rim[k][1] * s * PLUNGE.rz);
    uv.push(s * 0.97, s * 2 + rim[k][0] * 0.3);
  }
  pool.setAttribute("position", new THREE.Float32BufferAttribute(at, 3));
  pool.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  pool.computeVertexNormals();
  place(paint(pool, "#3f8f98", 0.5), water, false);

  // Stones round the pool and along the brook. The big flat one is for sitting on (and, one day, singing).
  const banks: [number, number, number][] = [[-3.4, -5.1, 0.62], [-2.7, -3.9, 0.4], [4.5, -4.9, 0.55], [3.8, -3.75, 0.36], [-1.9, -6.9, 0.5], [1.9, -7, 0.42], [2.2, 3.6, 0.3], [-0.6, 4.6, 0.26], [3.3, 6.2, 0.4], [-0.7, 8.9, 0.36], [2, 9.8, 0.3], [-2.4, 11.8, 0.42], [1.6, 13.4, 0.34], [-13.2, 3.9, 0.5], [12.6, 4.6, 0.8], [13.6, 5.4, 0.5], [-12.6, 13.2, 0.8], [8, 14.4, 0.6]];
  banks.forEach(([x, z, r], i) => boulder(site, x, z, r, i));
  [[-3.8, -13, 0.5], [2.6, -13.2, 0.6], [4.2, -11.2, 0.45], [-2.6, -8.8, 0.4], [1.8, -9.5, 0.32], [0.4, -10.9, 0.16], [2.2, -12.1, 0.2]].forEach(([x, z, r], i) => boulder(site, x, z, r, i + 5, r > 0.3));
  props.soft(1.7, 0.55, 1.2, 0.2, "#c4a78c", { at: [6.2, 0.26, -4.1], rot: [0, 0.4, 0.03] });
  site.block(6.2, -4.1, 1.7, 1.2, 0.54, 0.4);

  // Where the road crosses the brook: two low stone parapets with an arch below
  for (const z of [BRIDGE.from, BRIDGE.to]) {
    const face = z < 0 ? -1 : 1;
    props.box(3.2, 0.5, 0.3, "#c9a08f", { at: [0.7, 0.25, z] }).box(3.4, 0.1, 0.42, CREAM, { at: [0.7, 0.54, z] });
    props.tube(0.62, 0.62, 0.04, "#4b3a55", { at: [0.7, 0.03, z + face * 0.16], rot: [Math.PI / 2, 0, 0] }, 20);
    site.block(0.7, z, 3.3, 0.36, 0.58);
  }
  // A plank bridge on the meadow
  site.group(0.75, 8.1, 0.15, () => {
    for (let i = 0; i < 9; i++) props.box(0.24, 0.07, 1.1, i % 2 ? WOOD : "#a86a44", { at: [-1.08 + i * 0.27, 0.14, 0], ink: 0.8 });
    for (const s of [-1, 1]) {
      props.box(2.5, 0.05, 0.05, WOOD, { at: [0, 0.66, s * 0.52] });
      for (const e of [-1, 0, 1]) props.box(0.07, 0.6, 0.07, WOOD, { at: [e * 1.15, 0.36, s * 0.52] });
      site.block(0, s * 0.55, 2.4, 0.08, 0.7);
    }
    site.block(0, 0, 2.5, 1.1, 0.17);
  });
  hoarding(site, -10.2, 3.9, Math.PI - 0.25, "ऊपर चलो", "TAKE THE RAMP. JUMP IN.", "#2f6b68");

  site.clear.push([PLUNGE.x, PLUNGE.z, 7.4, 3.6], [-7.6, 9, 7, 6.6], [-15, -7.4, 3.6, 9], [-8, -11.5, 15, 3.4], [-1, -10, 4, 3.4], [6.2, -4.1, 2.4, 2]);
  avenue(site, [
    ["pine", -4.8, -14, 1.05], ["pine", -2.2, -13.6, 0.8], ["pine", 3.3, -9.9, 0.7], ["deodar", 5.4, -14.2, 0.8], ["deodar", -5.6, -9.2, 0.7], ["pine", 9, -12.6, 0.75], ["deodar", 7.4, -11.2, 0.7],
    ["pine", -5.2, -4.4, 1.1], ["deodar", 8.6, -4.2, 1.1], ["pine", 11.6, -5.2, 1.15], ["pine", -9.4, -5.2, 1], ["deodar", -12.6, -5.4, 1.1], ["deodar", 14.4, -5.6, 1],
    ["pine", 5.8, 4.6, 1.15], ["deodar", 8.6, 8.4, 1.25], ["pine", 10.4, 10.6, 1.1], ["deodar", -14.2, 6.6, 1.2], ["pine", -3.2, 14.2, 1.1], ["gulmohar", 5, 12.4, 1.2],
  ]);
  for (const [x, z] of [[-4.2, -6], [5.4, -5.7], [-2.6, -10.4], [6.6, -9]]) site.group(0, 0, 0, () => bush(props, x, z, 1, "#f2b632"), hillAt(x, z));

  // Spray where the water lands
  const spray = new THREE.Group();
  const drops = Array.from({ length: 16 }, (_, i) => {
    const drop = new Kit().add(new THREE.IcosahedronGeometry(0.2, 1), "#fff4e2", { ink: 0.35, glow: 0.35 }).mesh(water);
    drop.material = mist;
    drop.castShadow = false;
    spray.add(drop);
    return { drop, small: i > 11, a: i * 2.4 };
  });
  site.root.add(spray);
  return (time: number) => {
    drops.forEach(({ drop, small, a }, i) => {
      const t = (time * (0.7 + (i % 4) * 0.12) + i * 0.37) % 1;
      const [cx, cz, spread] = small ? [3.9, -5.6, 0.4] : [0, -6.75, 1.1];
      toPlanet(HILL, cx + Math.sin(a) * spread * (0.6 + t * 0.6), cz + Math.abs(Math.cos(a)) * 0.35 + t * 0.4, 0.05 + Math.sin(t * Math.PI) * 0.32, drop.position);
      drop.scale.setScalar(Math.sin(t * Math.PI) * (small ? 0.6 : 1.1) + 0.01);
    });
  };
}
const mist = toon();
