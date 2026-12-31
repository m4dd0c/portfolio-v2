import * as THREE from "three";
import { toPlanet } from "./planet";

/** Flat leaves standing on the ground: x across and y up, in metres. The shader turns each clump to face you. */
type Point = [number, number];
type Clump = { leaves: Point[][]; buds: Point[] };

/** A leaf along a bent line, pointed at the tip. `lean` is where the tip ends up; `belly` is how far along it is widest. */
function leaf(x: number, y: number, lean: number, length: number, width: number, belly: number, sag = 0): Point[] {
  const steps = 5, left: Point[] = [], right: Point[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, a = lean * (0.45 + 0.55 * t) + sag * t * t;
    const cx = x + Math.sin(a) * length * t, cy = y + Math.cos(a) * length * t;
    const w = (width / 2) * (t < belly ? 0.45 + 0.55 * Math.sin((t / belly) * Math.PI * 0.5) : Math.cos(((t - belly) / (1 - belly)) * Math.PI * 0.5));
    left.push([cx - Math.cos(a) * w, cy + Math.sin(a) * w]);
    right.push([cx + Math.cos(a) * w, cy - Math.sin(a) * w]);
  }
  return [...left, ...right.reverse()];
}

/** A stem with pairs of small round leaves. */
function sprig(x: number, lean: number, height: number, pairs: number): Clump {
  const leaves = [leaf(x, 0, lean, height, 0.012, 0.3)];
  for (let i = 1; i <= pairs; i++) {
    const t = i / (pairs + 0.4), a = lean * (0.45 + 0.55 * t), size = 0.075 * (1.15 - t * 0.5);
    for (const s of [-1, 1]) leaves.push(leaf(x + Math.sin(a) * height * t, Math.cos(a) * height * t, a + s * 1.05, size, size * 0.55, 0.55));
  }
  leaves.push(leaf(x + Math.sin(lean) * height * 0.96, Math.cos(lean) * height * 0.96, lean, 0.05, 0.028, 0.5));
  return { leaves, buds: [[x + Math.sin(lean) * height * 1.08, Math.cos(lean) * height * 1.08]] };
}

const CLUMPS: Clump[] = [
  // Long blades, bending over
  { leaves: [leaf(-0.03, 0, -0.75, 0.2, 0.034, 0.35, -0.4), leaf(-0.01, 0, -0.22, 0.3, 0.038, 0.35), leaf(0.015, 0, 0.3, 0.24, 0.036, 0.35, 0.3), leaf(0.035, 0, 0.95, 0.17, 0.032, 0.35, 0.4)], buds: [] },
  { leaves: [leaf(-0.02, 0, -0.45, 0.25, 0.036, 0.4, -0.3), leaf(0, 0, 0.12, 0.33, 0.04, 0.35, 0.15), leaf(0.03, 0, 0.62, 0.22, 0.036, 0.4, 0.35)], buds: [] },
  // Short, broad and rounded, leaning the same way
  { leaves: [leaf(-0.09, 0, 0.45, 0.14, 0.055, 0.6), leaf(-0.02, 0, 0.5, 0.17, 0.06, 0.6), leaf(0.06, 0, 0.6, 0.12, 0.05, 0.6)], buds: [] },
  { leaves: [leaf(-0.05, 0, -0.5, 0.13, 0.058, 0.6), leaf(0, 0, 0.05, 0.17, 0.062, 0.62), leaf(0.05, 0, 0.6, 0.12, 0.055, 0.6)], buds: [] },
  // A seedling
  { leaves: [leaf(0, 0, 0.08, 0.12, 0.014, 0.3), leaf(0.008, 0.11, -1.2, 0.09, 0.05, 0.6), leaf(0.01, 0.11, 1.25, 0.1, 0.052, 0.6)], buds: [] },
  sprig(0, 0.18, 0.3, 4),
  sprig(0.02, -0.28, 0.24, 3),
  // A sprig in a nest of blades
  { leaves: [...sprig(0, 0.1, 0.27, 3).leaves, leaf(-0.03, 0, -0.8, 0.17, 0.034, 0.4, -0.3), leaf(0.03, 0, 0.75, 0.19, 0.036, 0.4, 0.3)], buds: [[0.03, 0.3]] },
];
const GREENS = ["#47702c", "#5b8433", "#38602f", "#6d9440"].map((c) => new THREE.Color(c));
const BUDS = ["#f2b13c", "#ef7f8e", "#f6ead0", "#e0445a"].map((c) => new THREE.Color(c));

export class Grass {
  private readonly position: number[] = [];
  private readonly normal: number[] = [];
  private readonly uv: number[] = [];
  private readonly color: number[] = [];

  /** Several clumps close together, the tallest in the middle. */
  patch(k: number, x: number, z: number, n: number, random: () => number, open: (x: number, z: number) => number | null) {
    const count = 6 + Math.floor(random() * 8), spread = 0.35 + random() * 0.65;
    for (let i = 0; i < count; i++) {
      const a = i * 2.4 + n, d = spread * Math.sqrt(i / count);
      const at: Point = [x + Math.cos(a) * d, z + Math.sin(a) * d * 0.8];
      const height = open(...at);
      const kind = CLUMPS[Math.floor(random() * CLUMPS.length)], size = (1.45 - (d / spread) * 0.5) * (0.75 + random() * 0.45), flip = random() < 0.5 ? -1 : 1;
      if (height === null) continue;
      const root = toPlanet(k, ...at, height - 0.01), up = root.clone().normalize();
      const tone = GREENS[Math.floor(random() * 4)], bud = BUDS[n % 4];
      const corner = ([px, py]: Point, c: THREE.Color, shade: number) => {
        this.position.push(root.x, root.y, root.z);
        this.normal.push(up.x, up.y, up.z);
        this.uv.push(px * size * flip, py * size);
        this.color.push(c.r * shade, c.g * shade, c.b * shade);
      };
      kind.leaves.forEach((points, j) => {
        const shade = 0.88 + (j % 3) * 0.11, last = points.length - 1;
        for (let p = 0; p < points.length / 2 - 1; p++) for (const q of [p, p + 1, last - p, p + 1, last - p - 1, last - p]) corner(points[q], tone, shade);
      });
      if (n % 4 === 0) for (const [bx, by] of kind.buds) for (let p = 0; p < 6; p++) {
        corner([bx, by], bud, 1);
        for (const q of [p, p + 1]) corner([bx + Math.cos((q * Math.PI) / 3) * 0.026, by + Math.sin((q * Math.PI) / 3) * 0.026], bud, 1);
      }
    }
  }

  mesh(material: THREE.Material) {
    if (!this.position.length) return null;
    const g = new THREE.BufferGeometry(), count = this.position.length / 3;
    for (const [name, data, size] of [["position", this.position, 3], ["normal", this.normal, 3], ["uv", this.uv, 2], ["aColor", this.color, 3], ["aId", new Array(count).fill(0), 1], ["aInk", new Array(count).fill(0), 1], ["aGlow", new Array(count).fill(0), 1]] as const)
      g.setAttribute(name, new THREE.Float32BufferAttribute(data, size));
    const mesh = new THREE.Mesh(g, material);
    mesh.receiveShadow = true;
    return mesh;
  }
}

const fract = (n: number) => n - Math.floor(n);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const hash = (x: number, y: number, z: number) => {
  const [a, b, c] = [x, y, z].map((n) => fract(n * 0.3183099 + 0.1) * 17);
  return fract(a * b * c * (a + b + c));
};
const noise = (x: number, y: number, z: number) => {
  const [i, j, k] = [x, y, z].map(Math.floor);
  const [u, v, w] = [x - i, y - j, z - k].map((f) => f * f * (3 - 2 * f));
  const along = (b: number, c: number) => mix(hash(i, j + b, k + c), hash(i + 1, j + b, k + c), u);
  return mix(mix(along(0, 0), along(1, 0), v), mix(along(0, 1), along(1, 1), v), w);
};
/** Whether the ground is painted green here. The same sum as `lawn` in materials.ts; change them together. */
export function lawnAt({ x, y, z }: THREE.Vector3) {
  const layer = (s: number, o: number) => noise((x * 0.33 + 21) * s + o, (y * 0.33 + 21) * s + o, (z * 0.33 + 21) * s + o);
  return (layer(1, 0) * 0.6 + layer(2.1, 7) * 0.27 + layer(4.7, 3) * 0.13) * 0.75 + noise(x * 2.2, y * 2.2, z * 2.2) * 0.25 > 0.41;
}
