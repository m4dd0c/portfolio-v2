import * as THREE from "three";
import { paint } from "./kit";
import { hump } from "./land";
import { toon } from "./materials";
import { OLD_TOWN, MARKET, districts, HILL, HALF, TAPRI, R } from "./planet";
import type { Site } from "./site";

/** Half the width of the tarmac. */
export const VERGE = 1.9;
const KERB = 0.17;

/** How far each district pushes the road sideways. */
const SWING: Record<number, number> = { [TAPRI]: -0.8, [MARKET]: 0.9, [OLD_TOWN]: 0.6, [HILL]: 0.5 };

/** Sideways offset of the road, `x` metres from a district's middle. Zero and level at both borders, so districts join up. */
export function bend(k: number, x: number) {
  const t = (Math.PI * x) / HALF;
  return (SWING[k] ?? 0) * Math.sin(t) * Math.cos(t / 2) ** 2;
}

/** The same, for an angle round the whole ring road starting at the tapri. */
export function bendAt(angle: number) {
  const quarter = Math.round(angle / (Math.PI / 2));
  return bend(((quarter % 4) + 4) % 4, R * (angle - (quarter * Math.PI) / 2));
}

/** A flat strip following a line of points, between two distances to its left (negative) and right. */
export function strip(line: [number, number][], from: number, to: number, y: number | ((x: number, z: number) => number), color: string) {
  let along = 0;
  const edges = line.map(([x, z], i) => {
    const [ax, az] = line[Math.max(i - 1, 0)], [bx, bz] = line[Math.min(i + 1, line.length - 1)];
    const length = Math.hypot(bx - ax, bz - az);
    if (i) along += Math.hypot(x - line[i - 1][0], z - line[i - 1][1]);
    const nx = -(bz - az) / length, nz = (bx - ax) / length;
    return [from, to].map((side) => ({ x: x + nx * side, z: z + nz * side, u: along, side }));
  });
  const positions: number[] = [];
  const uvs: number[] = [];
  for (let i = 0; i + 1 < edges.length; i++) {
    const [a, b] = edges[i], [c, d] = edges[i + 1];
    for (const p of [a, b, c, c, b, d]) {
      positions.push(p.x, typeof y === "number" ? y : y(p.x, p.z), p.z);
      uvs.push(p.u, p.side);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  if (typeof y === "number") g.setAttribute("normal", new THREE.Float32BufferAttribute(positions.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  else g.computeVertexNormals();
  return paint(g, color, 0.7);
}

/** The narrow road through a district: tarmac, a kerb each side, and a zebra crossing. */
export function buildRoad(site: Site, tarmac: THREE.Material, kerb: THREE.Material, crossing: number) {
  const k = site.index;
  const { oz } = districts[k];
  const reach = HALF + 0.05;
  const line = Array.from({ length: 65 }, (_, i): [number, number] => [-reach + (i / 32) * reach, oz + bend(k, -reach + (i / 32) * reach)]);
  const lay = (geometry: THREE.BufferGeometry, material: THREE.Material) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.receiveShadow = true;
    site.place(mesh, 0.9);
  };
  // It climbs over the river on the hill side.
  const level = (y: number) => (k === HILL ? (x: number) => hump(x) + y : y);
  lay(strip(line, -VERGE, VERGE, level(0.03), "#828a92"), tarmac);
  for (const s of [-1, 1]) {
    const edges = [s * VERGE, s * (VERGE + KERB)].sort((a, b) => a - b);
    lay(strip(line, edges[0], edges[1], level(0.05), "#e6d3b8"), kerb);
  }
  site.clear.push([0, oz, HALF * 2, 2 * (VERGE + KERB) + 1.3]);

  const middle = oz + bend(k, crossing);
  for (let i = -2; i <= 2; i++) site.props.box(1.7, 0.012, 0.36, "#f1e4cb", { at: [crossing, 0.036, middle + i * 0.68], ink: 0 });
  for (const [x, side] of [[-8.2, 0.7], [6.4, -0.6]]) {
    const z = oz + bend(k, x) + side;
    site.props.tube(0.34, 0.34, 0.014, "#666d74", { at: [x, 0.036, z], ink: 0.8 }, 20).tube(0.24, 0.24, 0.014, "#737a81", { at: [x, 0.042, z], ink: 0.8 }, 20);
  }
}

export const tarmacMaterial = () => toon({ defines: { ROAD: "" } });
export const slabMaterial = () => toon({ defines: { TILES: "" } });
