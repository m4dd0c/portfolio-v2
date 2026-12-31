import { type Kit } from "./kit";
import type { House } from "./parts";
import type { Site } from "./site";

/** Small things that collect on the walls of old houses. Each group is meant to have its wall to itself. */

const CREAM = "#f6e3c0", DARK = "#3f2c3c", STEEL = "#c9c6cf", BRICK = "#b9705a", PIPE = "#8f8a8c";

/** An air conditioner, its pipe, and the drip that has been running down the wall since it was fitted. */
export function cooler(kit: Kit, x: number, y: number) {
  kit.soft(0.85, 0.55, 0.32, 0.03, CREAM, { at: [x, y, 0.18] }).ring(0.18, 0.016, DARK, { at: [x - 0.12, y, 0.345] }).tube(0.03, 0.03, 0.05, DARK, { at: [x - 0.12, y, 0.345], rot: [Math.PI / 2, 0, 0], ink: 0 });
  kit.line([[x + 0.36, y - 0.2, 0.1], [x + 0.5, y - 0.35, 0.05], [x + 0.5, y - 0.8, 0.05]], 0.022, DARK, { ink: 0.5 });
  kit.cut([[-0.07, 0], [0.09, 0], [0.06, -0.55], [0.02, -1.25], [-0.02, -0.7]], 0.008, "#8d8482", { at: [x + 0.18, y - 0.28, 0.006], ink: 0 });
}

/** Two electricity meters on a board, a switch box, and the conduit that feeds them. */
export function meters(kit: Kit, x: number, y: number) {
  kit.box(0.95, 0.62, 0.05, "#7a5140", { at: [x, y, 0.03] });
  for (const dx of [-0.22, 0.22]) kit.soft(0.3, 0.4, 0.13, 0.03, "#5b5661", { at: [x + dx, y + 0.02, 0.12] }).box(0.2, 0.12, 0.01, CREAM, { at: [x + dx, y + 0.09, 0.19], ink: 0.6 }).ball(0.016, "#ffcf6b", { at: [x + dx, y - 0.08, 0.19], glow: 1, ink: 0 });
  kit.line([[x, y + 0.31, 0.04], [x, y + 0.9, 0.04], [x, y + 1.3, 0.04]], 0.022, PIPE, { ink: 0.7 }, 3);
  kit.box(0.3, 0.38, 0.12, "#8a9a9c", { at: [x + 0.72, y - 0.12, 0.07] }).box(0.05, 0.08, 0.03, DARK, { at: [x + 0.8, y - 0.12, 0.14], ink: 0 });
}

/** Plaster fallen off in one place, bricks showing, and a crack running away from it. */
export function brickPatch(kit: Kit, x: number, y: number) {
  kit.cut([[-0.62, -0.1], [-0.5, 0.24], [-0.2, 0.36], [0.12, 0.3], [0.5, 0.38], [0.66, 0.06], [0.42, -0.18], [0.3, -0.36], [-0.16, -0.3], [-0.4, -0.38]], 0.012, "#9a6a5a", { at: [x, y, 0.004] });
  for (const [bx, by] of [[-0.3, 0.17], [0.05, 0.17], [0.4, 0.17], [-0.14, 0], [0.22, 0], [-0.32, -0.17], [0.04, -0.17]]) kit.box(0.31, 0.13, 0.02, BRICK, { at: [x + bx, y + by, 0.014], ink: 0.7 });
  crack(kit, x + 0.58, y + 0.25);
}

/** A single thin crack, climbing to the right. */
export function crack(kit: Kit, x: number, y: number) {
  const way: [number, number][] = [[0, 0], [0.13, 0.2], [0.08, 0.36], [0.27, 0.58], [0.24, 0.78], [0.38, 1.02]];
  kit.cut([...way, ...way.slice(1, -1).reverse().map(([a, b], i): [number, number] => [a + 0.022 - i * 0.002, b])], 0.006, "#4c3a44", { at: [x, y, 0.004], ink: 0 });
}

/** A kitchen vent with soot above it. */
export function vent(kit: Kit, x: number, y: number) {
  kit.cut([[-0.2, 0], [0.2, 0], [0.13, 0.45], [0.02, 0.8], [-0.12, 0.5]], 0.006, "#8d8482", { at: [x, y + 0.2, 0.004], ink: 0 });
  kit.box(0.5, 0.42, 0.06, STEEL, { at: [x, y, 0.03] });
  for (const dy of [-0.11, 0, 0.11]) kit.box(0.4, 0.05, 0.03, DARK, { at: [x, y + dy, 0.07], ink: 0 });
}

/** A name plate, a bell and a letterbox somebody painted blue. */
export function nameplate(kit: Kit, x: number, y: number) {
  kit.box(0.5, 0.26, 0.03, "#fffaf0", { at: [x, y, 0.02] }).box(0.36, 0.035, 0.01, DARK, { at: [x, y + 0.04, 0.04], ink: 0 }).box(0.24, 0.025, 0.01, DARK, { at: [x, y - 0.05, 0.04], ink: 0 });
  kit.box(0.09, 0.14, 0.04, CREAM, { at: [x + 0.42, y, 0.02], ink: 0.8 }).ball(0.022, DARK, { at: [x + 0.42, y, 0.045], ink: 0 });
  kit.box(0.34, 0.42, 0.14, "#5f7f93", { at: [x + 0.02, y - 0.48, 0.07] }).box(0.22, 0.03, 0.02, DARK, { at: [x + 0.02, y - 0.38, 0.145], ink: 0 });
}

/** One group for a side wall, at the origin and facing +z. */
export function wallGroup(site: Site, kind: number, seed: number) {
  const kit = site.props;
  if (kind === 1) meters(kit, seed % 2 ? 0.5 : -0.6, 1.55);
  else if (kind === 2) cooler(kit, seed % 2 ? 0.4 : -0.4, 2.2);
  else if (seed % 2) brickPatch(kit, -0.3, 0.95);
  else nameplate(kit, 0.2, 1.6);
}

/** An iron stair to a door on the first floor. */
function stair(site: Site, w: number, color: string) {
  const kit = site.props, IRON = "#5d6b69", COUNT = 11, RUN = 0.27, top = 3, rise = top / COUNT, x0 = -w * 0.26, out = 0.48;
  kit.box(0.95, 1.95, 0.08, color, { at: [x0, top + 0.98, 0.03] }).box(1.1, 0.06, 0.95, STEEL, { at: [x0, top - 0.03, out] });
  site.block(x0, out, 1.1, 0.95, top, 0, top - 0.2);
  const foot = x0 + 0.55 + COUNT * RUN;
  for (let i = 0; i < COUNT; i++) {
    const x = foot - (i + 0.5) * RUN, y = rise * (i + 1);
    kit.box(RUN + 0.02, 0.05, 0.8, STEEL, { at: [x, y - 0.03, out], ink: 0.8 });
    site.block(x, out, RUN + 0.02, 0.85, y);
  }
  for (const z of [out - 0.42, out + 0.42]) kit.line([[foot, 0.02, z], [x0 + 0.55, top - 0.1, z]], 0.05, IRON, {}, 1);
  kit.line([[foot, 0.95, out + 0.42], [x0 + 0.55, top + 0.9, out + 0.42], [x0 - 0.52, top + 0.9, out + 0.42]], 0.028, IRON, {}, 24);
  for (const [x, y] of [[foot - 0.05, 0.05], [(foot + x0 + 0.55) / 2, top / 2], [x0 + 0.5, top], [x0 - 0.52, top]]) kit.box(0.04, 0.95, 0.04, IRON, { at: [x, y + 0.47, out + 0.42], ink: 0.8 });
  for (const x of [x0 - 0.5, x0 + 0.5]) kit.box(0.07, top - 0.1, 0.07, IRON, { at: [x, (top - 0.1) / 2, out + 0.42] });
  site.block(x0, out + 0.46, 1.1, 0.06, top + 0.9, 0, top);
}

/** Backs are seen too on a round world: a drainpipe, a kitchen, and every second one a stair or some washing. */
export function back(site: Site, { w, d, h, accent = "#2f6b68", cloth = [CREAM, STEEL], rear }: House, seed: number) {
  site.group(0, -d / 2, Math.PI, () => {
    const kit = site.props;
    for (let y = 4.4; y < h - 0.6; y += 2.7) for (const x of w > 4.6 ? [-w * 0.24, w * 0.12] : [-w * 0.1]) {
      const lit = (seed + Math.round(x + y)) % 3 === 0;
      kit.box(0.95, 1.1, 0.08, accent, { at: [x, y, 0.02] }).box(0.75, 0.9, 0.04, lit ? "#ffd27a" : "#4b3a55", { at: [x, y, 0.06], glow: lit ? 0.85 : 0 }).box(1.15, 0.07, 0.3, CREAM, { at: [x, y + 0.66, 0.12] });
    }
    // The drain, with an elbow at the bottom
    kit.tube(0.055, 0.055, h - 0.35, PIPE, { at: [w * 0.4, h / 2 + 0.1, 0.07] }, 8).tube(0.055, 0.055, 0.22, PIPE, { at: [w * 0.4, 0.26, 0.15], rot: [1, 0, 0] }, 8);
    for (let y = 1.2; y < h; y += 1.8) kit.box(0.2, 0.05, 0.1, DARK, { at: [w * 0.4, y, 0.05], ink: 0 });
    kit.box(0.9, 1.95, 0.08, accent, { at: [-w * 0.26, 0.98, 0.03] });
    if (rear) return stair(site, w, accent);
    vent(kit, w * 0.14, 2.0);
    if (seed % 2 && h > 4.6) {
      // A line between two brackets
      const y = 3.35;
      for (const s of [-1, 1]) kit.box(0.04, 0.04, 0.62, DARK, { at: [s * w * 0.28, y, 0.3] });
      kit.wire([-w * 0.28, y, 0.58], [w * 0.28, y, 0.58], 0.05);
      for (let i = 0; i < 3; i++) kit.box(0.5, 0.62 + (i % 2) * 0.16, 0.03, cloth[(seed + i) % cloth.length], { at: [(i - 1) * w * 0.17, y - 0.38 - (i % 2) * 0.08, 0.58], ink: 0.8 });
    }
  });
}
