import * as THREE from "three";
import { newId, type Vec3 } from "./kit";
import { CREAM, DARK, MAROON, MUSTARD, RED, STEEL, WOOD } from "./parts";
import type { Site } from "./site";
import { text } from "./signs";

const PAINT = "#4b3f50", SEAM = "#2a2029", GLASS = "#a9cbd0", CHROME = "#dcd8e0";
const SIDES = 28;

/** Skins a row of rings, each a closed loop of points, and closes both ends. */
function loft(rings: Vec3[][]) {
  const n = rings[0].length;
  const index: number[] = [];
  for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < n; j++) {
    const a = i * n + j, b = i * n + ((j + 1) % n);
    index.push(a, b, a + n, b, b + n, a + n);
  }
  for (let j = 1; j + 1 < n; j++) {
    const top = (rings.length - 1) * n;
    index.push(0, j + 1, j, top, top + j, top + j + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(rings.flat(2), 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(rings.length * n * 2), 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** A square with generously rounded corners, as [across, up] from -1 to 1. */
const rounded = (j: number, square = 4): [number, number] => {
  const a = (j / SIDES) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
  return [Math.sign(c) * Math.abs(c) ** (2 / square), Math.sign(s) * Math.abs(s) ** (2 / square)];
};

/** Fills in smooth steps between a few measured ones. */
function eased(keys: number[][], steps: number) {
  const at = (t: number, k: number) => {
    const i = Math.min(Math.floor(t), keys.length - 2), f = t - i;
    const [a, b, c, d] = [keys[Math.max(i - 1, 0)][k], keys[i][k], keys[i + 1][k], keys[Math.min(i + 2, keys.length - 1)][k]];
    return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
  };
  return Array.from({ length: steps + 1 }, (_, i) => keys[0].map((_, k) => at((i / steps) * (keys.length - 1), k)));
}

/** Rings standing across the car: x, half width, bottom, top. */
const along = (keys: number[][], steps: number) =>
  loft(eased(keys, steps).map(([x, w, y0, y1]) => Array.from({ length: SIDES }, (_, j): Vec3 => {
    const [a, b] = rounded(j);
    return [x, (y0 + y1) / 2 + (b * (y1 - y0)) / 2, -a * w];
  })));
/** Rings lying flat, one above another: y, back, front, half width. */
const upwards = (keys: number[][], steps: number) =>
  loft(eased(keys, steps).map(([y, x0, x1, w]) => Array.from({ length: SIDES }, (_, j): Vec3 => {
    const [a, b] = rounded(j, 5);
    return [(x0 + x1) / 2 + (a * (x1 - x0)) / 2, y, -b * w];
  })));

/** Mumbai's black and yellow taxi, small and round, facing +x. With `luggage` somebody is off on holiday. */
export function taxi(site: Site, x: number, z: number, turn: number, luggage = false) {
  site.group(x, z, turn, () => {
    const k = site.props;
    const paint = newId(), roof = newId();
    // Bonnet, doors and boot in one smooth shape
    k.add(along([[-1.57, 0.46, 0.46, 0.7], [-1.5, 0.61, 0.35, 0.84], [-1.15, 0.68, 0.28, 0.92], [-0.5, 0.7, 0.26, 0.95], [0.45, 0.7, 0.26, 0.95], [1.1, 0.67, 0.28, 0.89], [1.47, 0.61, 0.35, 0.82], [1.55, 0.48, 0.45, 0.7]], 28), PAINT, { id: paint });
    // Cabin: all glass, with yellow pillars and roof over it
    k.add(upwards([[0.86, -1.04, 0.86, 0.61], [1.14, -0.95, 0.66, 0.59], [1.48, -0.76, 0.36, 0.52]], 6), GLASS, { ink: 0.7 });
    k.add(upwards([[1.42, -0.83, 0.43, 0.555], [1.48, -0.84, 0.44, 0.56], [1.55, -0.76, 0.35, 0.5], [1.595, -0.5, 0.1, 0.3]], 8), MUSTARD, { id: roof });
    for (const s of [-1, 1]) {
      k.line([[0.73, 0.9, s * 0.575], [0.57, 1.16, s * 0.555], [0.33, 1.46, s * 0.5]], 0.036, MUSTARD, { id: roof }, 8);
      k.line([[-0.93, 0.9, s * 0.575], [-0.85, 1.16, s * 0.555], [-0.7, 1.46, s * 0.5]], 0.052, MUSTARD, { id: roof }, 8);
      k.line([[-0.13, 0.92, s * 0.622], [-0.15, 1.16, s * 0.6], [-0.17, 1.46, s * 0.535]], 0.03, MUSTARD, { id: roof }, 8);
      // Light catching the windows
      for (const [wx, l] of [[0.22, 0.2], [0.31, 0.12], [-0.56, 0.2]]) k.line([[wx, 1.05, s * 0.606], [wx + l * 0.7, 1.05 + l, s * 0.587]], 0.011, "#eef6f2", { ink: 0, glow: 0.4 }, 2);

      // Chrome along the waist, door seams, handles
      k.line([[-1.4, 0.73, s * 0.625], [-1.1, 0.77, s * 0.664], [-0.5, 0.795, s * 0.682], [0.45, 0.79, s * 0.682], [1.05, 0.755, s * 0.657], [1.38, 0.72, s * 0.614]], 0.014, CHROME, { ink: 0 }, 16);
      for (const dx of [-0.86, -0.13, 0.62]) k.line([[dx, 0.88, s * 0.683], [dx, 0.62, s * 0.703], [dx + (dx < -0.5 ? 0.12 : 0), 0.38, s * 0.688]], 0.009, SEAM, { ink: 0 }, 6);
      for (const dx of [-0.32, 0.42]) k.soft(0.15, 0.035, 0.035, 0.015, CHROME, { at: [dx, 0.7, s * 0.706], ink: 0.4 });
      // Mirror on the wing
      k.line([[0.82, 0.86, s * 0.58], [0.84, 0.98, s * 0.64]], 0.012, CHROME, { ink: 0 }, 3).ball(0.06, CHROME, { at: [0.84, 1.01, s * 0.65], scale: [0.5, 0.9, 1.1], ink: 0.7 });

      for (const wx of [-0.98, 0.98]) {
        const arch = Array.from({ length: 15 }, (_, i): [number, number] => [Math.cos((i / 14) * Math.PI) * 0.37, Math.sin((i / 14) * Math.PI) * 0.35]);
        k.cut([...arch, [-0.35, -0.04], [0.35, -0.04]], 0.05, SEAM, { at: [wx, 0.3, s * 0.672], ink: 0.6 });
        k.ring(0.2, 0.088, DARK, { at: [wx, 0.288, s * 0.665] }).ring(0.145, 0.022, CREAM, { at: [wx, 0.288, s * 0.728], ink: 0 });
        k.ball(0.12, CHROME, { at: [wx, 0.288, s * 0.7], scale: [1, 1, 0.5], ink: 0.6 }).ball(0.04, RED, { at: [wx, 0.288, s * 0.752], scale: [1, 1, 0.5], ink: 0 });
      }
      // Big round eyes in front, small round lamps behind
      k.tube(0.135, 0.135, 0.09, CHROME, { at: [1.5, 0.66, s * 0.44], rot: [0, 0, Math.PI / 2] }, 22).ball(0.112, "#fff0c4", { at: [1.54, 0.66, s * 0.44], scale: [0.45, 1, 1], ink: 0.5, glow: 0.35 });
      k.ball(0.042, "#ee8d3c", { at: [1.53, 0.475, s * 0.47], scale: [0.5, 1, 1.3], ink: 0.4 });
      k.ball(0.075, RED, { at: [-1.53, 0.68, s * 0.46], scale: [0.45, 1.2, 0.9], ink: 0.7 });
      // Bumpers bend round the corners
      const e = s * 1.6;
      k.line([[e - s * 0.32, 0.36, -0.7], [e - s * 0.04, 0.36, -0.6], [e + s * 0.03, 0.36, 0], [e - s * 0.04, 0.36, 0.6], [e - s * 0.32, 0.36, 0.7]], 0.05, CHROME, {}, 20);
      for (const bz of [-0.3, 0.3]) k.soft(0.07, 0.17, 0.07, 0.03, CHROME, { at: [e + s * 0.05, 0.38, bz], ink: 0.8 });
    }
    // Smiling grille with a marigold string across it, and a plate from both cities
    k.soft(0.07, 0.22, 0.56, 0.03, CHROME, { at: [1.535, 0.64, 0] }).box(0.03, 0.15, 0.48, SEAM, { at: [1.565, 0.64, 0], ink: 0 });
    for (const y of [0.6, 0.64, 0.68]) k.box(0.02, 0.013, 0.48, CHROME, { at: [1.582, y, 0], ink: 0 });
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      k.leaf(0.034, i % 2 ? "#f0a02e" : "#f3c24a", { at: [1.58 - Math.abs(t - 0.5) * 0.12, 0.83 - Math.sin(t * Math.PI) * 0.13, (t - 0.5) * 0.92], ink: 0.45 });
    }
    k.line([[1.12, 0.885, 0], [1.36, 0.852, 0], [1.46, 0.825, 0]], 0.014, CHROME, { ink: 0 }, 6);
    for (const s of [-1, 1]) site.sign(0.42, 0.12, { at: [s * 1.692, 0.36, 0], rot: [0, s * (Math.PI / 2), 0], ink: 0.5 }, (c, w, h, f) => {
      c.fillStyle = MUSTARD;
      c.fillRect(0, 0, w, h);
      text(c, f, "DL 01 MH", w / 2, h * 0.55, h * 0.8, DARK, w * 0.9);
    });
    // Wipers and the lit box on the roof
    for (const wz of [-0.3, 0.12]) k.line([[0.84, 0.95, wz], [0.71, 1.14, wz + 0.22]], 0.009, DARK, { ink: 0 }, 3);
    k.soft(0.16, 0.17, 0.5, 0.05, "#fff0c4", { at: [0.16, 1.655, 0], glow: 0.3 });
    for (const s of [-1, 1]) site.sign(0.42, 0.13, { at: [0.16 + s * 0.084, 1.655, 0], rot: [0, s * (Math.PI / 2), 0], ink: 0 }, (c, w, h, f) => {
      c.fillStyle = "#fff0c4";
      c.fillRect(0, 0, w, h);
      text(c, f, "TAXI", w / 2, h * 0.55, h * 0.95, MAROON, w * 0.9);
    });
    if (luggage) {
      for (const rx of [-0.72, -0.12]) k.line([[rx, 1.52, -0.46], [rx, 1.65, -0.44], [rx, 1.65, 0.44], [rx, 1.52, 0.46]], 0.016, STEEL, { ink: 0.5 }, 12);
      for (const rz of [-0.42, 0, 0.42]) k.tube(0.014, 0.014, 0.66, STEEL, { at: [-0.42, 1.66, rz], rot: [0, 0, Math.PI / 2], ink: 0 }, 6);
      k.soft(0.46, 0.2, 0.62, 0.05, MAROON, { at: [-0.45, 1.78, 0.06], rot: [0, 0.12, 0] }).soft(0.36, 0.15, 0.46, 0.05, "#5fa39a", { at: [-0.46, 1.955, 0.02], rot: [0, -0.2, 0] });
      k.tube(0.075, 0.075, 0.5, WOOD, { at: [-0.43, 2.1, 0], rot: [Math.PI / 2, 0, 0.3] }, 12);
    }
    site.block(0, 0, 3.3, 1.45, 1.6);
  });
}
