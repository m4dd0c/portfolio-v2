import * as THREE from "three";
import { BLUE, BRICK, CREAM, DARK, GREEN, MAROON, MUSTARD, RED, STEEL, TEAL, TEAL_DARK, WOOD } from "./parts";
import { PALETTES } from "./palette";
import type { Site } from "./site";
import { text } from "./signs";

/** Everything you'd trip over on an Indian street. Each piece brings its own collision. */

const wheel = (site: Site, x: number, z: number, r = 0.3) =>
  site.props.ring(r - 0.07, 0.075, DARK, { at: [x, r, z] }).tube(r * 0.5, r * 0.5, 0.1, STEEL, { at: [x, r, z], rot: [Math.PI / 2, 0, 0] });

/** A painted goods truck, facing +x. */
export function truck(site: Site, x: number, z: number, turn: number) {
  site.group(x, z, turn, () => {
    const k = site.props;
    for (const wx of [-1.9, -1.1, 1.7]) for (const s of [-1, 1]) wheel(site, wx, s * 0.85, 0.42);
    k.box(5.2, 0.2, 1.5, DARK, { at: [0, 0.68, 0] });
    k.box(3.5, 1.5, 2.0, "#e08a3c", { at: [-0.95, 1.5, 0] }).box(3.3, 0.1, 1.8, WOOD, { at: [-0.95, 2.22, 0] });
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) k.box(0.5, 0.95, 0.04, [TEAL, MAROON, BLUE, MAROON, TEAL][i], { at: [-2.35 + i * 0.7, 1.5, s * 1.02] }).box(0.22, 0.22, 0.04, MUSTARD, { at: [-2.35 + i * 0.7, 1.5, s * 1.04], rot: [0, 0, Math.PI / 4] });
    k.soft(1.4, 1.65, 1.95, 0.12, RED, { at: [1.75, 1.6, 0] }).box(0.05, 0.6, 1.6, "#a9c7d0", { at: [2.46, 1.85, 0] });
    k.soft(1.5, 0.4, 2.1, 0.08, MUSTARD, { at: [1.72, 2.6, 0] }).box(0.05, 0.4, 1.3, STEEL, { at: [2.47, 1.1, 0] });
    for (const s of [-1, 1]) k.ball(0.13, "#ffe9b8", { at: [2.46, 1.0, s * 0.78], scale: [0.5, 1, 1] }).box(0.9, 0.5, 0.04, "#a9c7d0", { at: [1.75, 1.85, s * 0.98] });
    for (let i = 0; i < 7; i++) k.leaf(0.09, i % 2 ? MUSTARD : "#e8964a", { at: [2.5, 2.35 - Math.sin((i / 6) * Math.PI) * 0.22, -0.8 + i * 0.27] });
    site.sign(1.8, 0.5, { at: [-2.715, 1.75, 0], rot: [0, -Math.PI / 2, 0] }, (c, w, h, f) => text(c, f, "HORN OK PLEASE", w / 2, h / 2, h * 0.6, CREAM, w * 0.96, DARK));
    site.sign(1.6, 0.4, { at: [-2.715, 1.25, 0], rot: [0, -Math.PI / 2, 0] }, (c, w, h, f) => text(c, f, "दुख ख़त्म? TATA!", w / 2, h / 2, h * 0.75, MUSTARD, w * 0.96, DARK));
    site.block(0, 0, 5.3, 2.1, 2.7);
  });
}

/** A red double-decker, facing +x. */
export function bus(site: Site, x: number, z: number, turn: number) {
  site.group(x, z, turn, () => {
    const k = site.props;
    for (const wx of [-1.8, 1.9]) for (const s of [-1, 1]) wheel(site, wx, s * 0.8, 0.42);
    k.soft(5.8, 3.4, 1.9, 0.18, RED, { at: [0, 2.05, 0] }).box(5.82, 0.16, 1.93, CREAM, { at: [0, 2.05, 0], ink: 0.5 });
    for (const y of [1.55, 2.85]) for (const s of [-1, 1]) for (let i = 0; i < 5; i++) k.box(0.85, 0.62, 0.04, (i + Math.round(y)) % 3 ? "#5a4a66" : "#ffd27a", { at: [-2.1 + i * 1.02, y, s * 0.95], glow: (i + Math.round(y)) % 3 ? 0 : 0.7 });
    for (const y of [1.55, 2.85]) k.box(0.04, 0.7, 1.5, "#a9c7d0", { at: [2.91, y, 0] });
    for (const s of [-1, 1]) k.ball(0.12, "#ffe9b8", { at: [2.9, 0.8, s * 0.68], scale: [0.5, 1, 1] });
    site.sign(1.5, 0.34, { at: [2.94, 2.2, 0], rot: [0, Math.PI / 2, 0] }, (c, w, h, f) => {
      c.fillStyle = DARK;
      c.fillRect(0, 0, w, h);
      // Hip-hop's birthday, as a bus route.
      text(c, f, "1973 मोहल्ला", w / 2, h * 0.54, h * 0.7, MUSTARD, w * 0.94);
    });
    site.block(0, 0, 5.9, 1.95, 3.8);
  });
}

/** A handcart piled with something good. */
export function thela(site: Site, x: number, z: number, turn: number, goods: "fruit" | "coconut" | "panipuri" | "flowers") {
  site.group(x, z, turn, () => {
    const k = site.props;
    k.box(1.7, 0.09, 0.95, goods === "panipuri" ? BLUE : WOOD, { at: [0, 0.8, 0] }).box(1.72, 0.2, 0.04, goods === "flowers" ? TEAL : MUSTARD, { at: [0, 0.72, 0.49] });
    for (const [wx, wz] of [[-0.6, 0.42], [0.6, 0.42], [-0.6, -0.42], [0.6, -0.42]]) k.ring(0.27, 0.03, DARK, { at: [wx, 0.3, wz] });
    k.tube(0.025, 0.025, 1.5, STEEL, { at: [-0.75, 1.55, -0.4] }).add(new THREE.ConeGeometry(1.15, 0.4, 8), { fruit: RED, coconut: GREEN, panipuri: MUSTARD, flowers: "#efdcc0" }[goods], { at: [-0.45, 2.4, -0.2], rot: [0.05, 0, -0.08] });
    if (goods === "panipuri") {
      k.box(0.8, 0.5, 0.5, "#b8d0d4", { at: [0.3, 1.1, -0.1] }).tube(0.17, 0.14, 0.32, STEEL, { at: [-0.45, 1.0, 0.1] });
      for (let i = 0; i < 9; i++) k.leaf(0.075, "#e0b060", { at: [0.02 + (i % 3) * 0.26, 1.4, -0.28 + Math.floor(i / 3) * 0.17] });
    } else {
      const tones = { fruit: [MUSTARD, "#e8964a", RED], coconut: ["#7fa85a", "#8fb45f", GREEN], flowers: [MUSTARD, "#e8964a", "#e07a9a"] }[goods];
      const r = goods === "coconut" ? 0.16 : 0.12;
      for (let i = 0; i < 15; i++) k.leaf(r, tones[i % 3], { at: [-0.62 + (i % 5) * 0.31, 0.84 + r + (i % 2) * 0.05, -0.28 + Math.floor(i / 5) * 0.28] });
    }
    site.overhead.push(...site.upstairs(-0.45, -0.2, 2.1, 2.1, 2.7, 2.1));
    site.block(0, 0, 1.75, 1.0, 1.1);
  });
}

/** A roadside kiosk with a counter and a painted board, facing +z. */
export function kiosk(site: Site, x: number, z: number, turn: number, board: string, color: string, accent: string, crown = false) {
  site.group(x, z, turn, () => {
    const k = site.props;
    k.box(2.0, 2.3, 1.2, color, { at: [0, 1.25, -0.1] }).box(1.75, 1.0, 0.1, "#4b3040", { at: [0, 1.6, 0.48] });
    k.box(2.1, 0.08, 0.45, WOOD, { at: [0, 1.06, 0.62] }).box(2.0, 0.85, 0.06, accent, { at: [0, 0.6, 0.52] });
    k.box(2.35, 0.09, 1.9, accent, { at: [0, 2.48, 0.1], rot: [0.09, 0, 0] });
    for (let i = 0; i < 6; i++) k.tube(0.07, 0.06, 0.2, ["#e8964a", RED, MUSTARD][i % 3], { at: [-0.75 + i * 0.3, 1.2, 0.62] }, 10);
    for (let i = 0; i < 5; i++) k.box(0.2, 0.24, 0.05, [TEAL, MUSTARD, RED, BLUE, CREAM][i], { at: [-0.62 + i * 0.31, 1.87, 0.56] });
    k.box(2.1, 0.55, 0.08, accent, { at: [0, 2.85, 0.7] });
    site.sign(2.0, 0.5, { at: [0, 2.85, 0.75] }, (c, w, h, f) => text(c, f, board, w / 2, h * 0.54, h * 0.8, CREAM, w * 0.92, "#2e1a2a"));
    if (crown) k.cut([[-0.2, 0], [0.2, 0], [0.26, 0.26], [0.1, 0.13], [0, 0.3], [-0.1, 0.13], [-0.26, 0.26]], 0.06, MUSTARD, { at: [0.85, 3.12, 0.72], rot: [0, 0, -0.3] });
    site.block(0, 0.1, 2.1, 1.6, 2.6);
  });
}

/** Yellow phone booth from before everyone had a phone. */
export function phoneBooth(site: Site, x: number, z: number, turn: number) {
  site.group(x, z, turn, () => {
    const k = site.props;
    k.box(1.0, 2.2, 0.9, MUSTARD, { at: [0, 1.1, 0] }).box(0.75, 1.25, 0.06, "#a9c7d0", { at: [0, 1.35, 0.44] }).box(1.1, 0.12, 1.0, RED, { at: [0, 2.24, 0] });
    k.soft(0.22, 0.28, 0.12, 0.03, RED, { at: [0.12, 1.25, 0.5] });
    k.box(0.95, 0.34, 0.05, RED, { at: [0, 2.48, 0.29] });
    site.sign(0.95, 0.34, { at: [0, 2.48, 0.32], ink: 1 }, (c, w, h, f) => {
      c.fillStyle = RED;
      c.fillRect(0, 0, w, h);
      text(c, f, "STD · PCO", w / 2, h * 0.54, h * 0.62, CREAM, w * 0.9);
    });
    site.block(0, 0, 1.0, 0.9, 2.3);
  });
}

export function postBox(site: Site, x: number, z: number, turn: number) {
  site.group(x, z, turn, () => {
    site.props.tube(0.2, 0.2, 1.1, RED, { at: [0, 0.65, 0] }).tube(0.24, 0.24, 0.12, DARK, { at: [0, 0.08, 0] }).ball(0.23, RED, { at: [0, 1.2, 0], scale: [1, 0.55, 1] });
    site.props.box(0.22, 0.035, 0.04, DARK, { at: [0, 1.02, 0.19] }).box(0.2, 0.22, 0.03, CREAM, { at: [0, 0.75, 0.2] });
    // One letter never quite went in.
    site.props.box(0.16, 0.015, 0.14, CREAM, { at: [0.01, 1.035, 0.25], rot: [0.25, 0.1, 0] });
    site.block(0, 0, 0.42, 0.42, 1.35);
  });
}

/** A yellow-topped milestone. This one is exactly eight miles from somewhere. */
export function milestone(site: Site, x: number, z: number, turn: number) {
  site.group(x, z, turn, () => {
    site.props.box(0.5, 0.45, 0.2, CREAM, { at: [0, 0.25, 0] }).tube(0.25, 0.25, 0.2, MUSTARD, { at: [0, 0.48, 0], rot: [Math.PI / 2, 0, 0] });
    site.sign(0.46, 0.38, { at: [0, 0.27, 0.106] }, (c, w, h, f) => {
      text(c, f, "8", w / 2, h * 0.32, h * 0.55, DARK, w * 0.9);
      text(c, f, "MILE", w / 2, h * 0.76, h * 0.32, DARK, w * 0.9);
    });
    site.block(0, 0, 0.5, 0.2, 0.7);
  });
}

/** A money plant that took its name seriously. */
export function moneyPlant(site: Site, x: number, z: number) {
  const k = site.props;
  k.tube(0.2, 0.14, 0.34, BRICK, { at: [x, 0.17, z] });
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4;
    const r = 0.1 + (i % 4) * 0.07;
    const y = 0.5 + i * 0.075;
    k.box(0.2, 0.012, 0.1, i % 3 ? "#8fb08a" : "#b5949a", { at: [x + Math.cos(a) * r, y, z + Math.sin(a) * r], rot: [0.5 * Math.sin(a), -a, 0.5], ink: 0.8 });
  }
  k.line([[x, 0.3, z], [x + 0.05, 0.8, z], [x - 0.03, 1.3, z]], 0.018, GREEN);
  site.block(x, z, 0.4, 0.4, 1);
}

export function dog(site: Site, x: number, z: number, turn: number, color = "#c98a55") {
  site.group(x, z, turn, () => {
    const k = site.props;
    k.ball(0.2, color, { at: [0, 0.12, 0], scale: [1.5, 0.62, 0.95] }).ball(0.11, color, { at: [0.3, 0.13, 0.08], scale: [1.1, 0.85, 0.9] }).ball(0.055, CREAM, { at: [0.4, 0.1, 0.1], scale: [1.2, 0.8, 0.9], ink: 0.5 }).ball(0.018, DARK, { at: [0.46, 0.115, 0.11], ink: 0 });
    for (const s of [-1, 1]) k.ball(0.05, "#8a5a3a", { at: [0.25, 0.2, 0.08 + s * 0.085], scale: [0.9, 0.5, 0.8] });
    k.line([[-0.27, 0.1, 0], [-0.38, 0.06, 0.12], [-0.25, 0.05, 0.24]], 0.03, color).line([[0.1, 0.05, 0.16], [0.28, 0.04, 0.24]], 0.035, color);
    site.block(0, 0, 0.6, 0.35, 0.3);
  });
}

/** A woven cot. */
export function charpai(site: Site, x: number, z: number, turn: number) {
  site.group(x, z, turn, () => {
    const k = site.props;
    for (const lx of [-0.85, 0.85]) for (const lz of [-0.4, 0.4]) k.tube(0.045, 0.035, 0.5, MAROON, { at: [lx, 0.25, lz] }, 10);
    k.box(1.75, 0.05, 0.85, CREAM, { at: [0, 0.42, 0] });
    for (let i = 0; i < 6; i++) k.box(0.05, 0.055, 0.86, "#d9a56b", { at: [-0.7 + i * 0.28, 0.422, 0], ink: 0 });
    k.soft(0.35, 0.12, 0.65, 0.05, BLUE, { at: [-0.62, 0.5, 0] });
    site.block(0, 0, 1.8, 0.9, 0.46);
  });
}

export function cycle(site: Site, x: number, z: number, turn: number, color = BLUE) {
  site.group(x, z, turn, () => {
    const k = site.props;
    for (const wx of [-0.5, 0.5]) k.ring(0.3, 0.022, DARK, { at: [wx, 0.32, 0], rot: [0.12, 0, 0] });
    k.line([[-0.5, 0.32, 0], [-0.18, 0.75, -0.03], [0.32, 0.78, -0.03], [0.5, 0.32, 0]], 0.022, color, {}, 24).line([[-0.18, 0.75, -0.03], [0, 0.32, 0], [0.32, 0.78, -0.03]], 0.02, color, {}, 24);
    k.soft(0.24, 0.06, 0.12, 0.025, DARK, { at: [-0.2, 0.86, -0.04] }).line([[0.36, 0.95, -0.28], [0.32, 0.98, -0.04], [0.36, 0.95, 0.2]], 0.016, STEEL).box(0.32, 0.03, 0.18, STEEL, { at: [-0.52, 0.7, -0.03] });
    site.block(0, 0, 1.5, 0.25, 0.9);
  });
}

export function sacks(site: Site, x: number, z: number, turn: number) {
  site.group(x, z, turn, () => {
    [["#e8b04a", -0.42], ["#c8543c", 0], ["#8a9a4a", 0.42]].forEach(([spice, dx]) => {
      site.props.soft(0.38, 0.42, 0.38, 0.1, "#d9b98a", { at: [dx as number, 0.21, 0] }).add(new THREE.ConeGeometry(0.17, 0.2, 14), spice as string, { at: [dx as number, 0.5, 0] });
    });
    site.block(0, 0, 1.25, 0.4, 0.5);
  });
}

export function handPump(site: Site, x: number, z: number, turn: number) {
  site.group(x, z, turn, () => {
    site.props.tube(0.75, 0.8, 0.1, "#c9a08f", { at: [0, 0.05, 0] }).tube(0.07, 0.09, 1.0, GREEN, { at: [0, 0.6, 0] }).tube(0.11, 0.11, 0.2, GREEN, { at: [0, 1.15, 0] });
    site.props.line([[0, 0.85, 0], [0.22, 0.88, 0], [0.3, 0.74, 0]], 0.035, GREEN).line([[0, 1.25, 0], [-0.35, 1.3, 0], [-0.75, 0.95, 0]], 0.028, STEEL).tube(0.17, 0.13, 0.26, BLUE, { at: [0.34, 0.24, 0] });
    site.block(0, 0, 0.5, 0.4, 1.3);
  });
}

/** Carrom, with four plastic chairs around it. */
export function carrom(site: Site, x: number, z: number, turn: number) {
  site.group(x, z, turn, () => {
    const k = site.props;
    k.box(0.95, 0.07, 0.95, WOOD, { at: [0, 0.74, 0] }).box(0.8, 0.02, 0.8, "#e8bd8b", { at: [0, 0.78, 0] }).tube(0.06, 0.2, 0.7, DARK, { at: [0, 0.36, 0] });
    for (let i = 0; i < 9; i++) k.tube(0.028, 0.028, 0.02, i % 2 ? DARK : CREAM, { at: [Math.cos(i * 2.4) * 0.05 * Math.sqrt(i), 0.8, Math.sin(i * 2.4) * 0.05 * Math.sqrt(i)], ink: 0.5 }, 10);
    site.block(0, 0, 0.95, 0.95, 0.8);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + 0.2;
      chair(site, Math.sin(a) * 1.05, Math.cos(a) * 1.05, a, [RED, BLUE, RED, GREEN][i]);
    }
  });
}

/** Drawn relative to the current group. */
function chair(site: Site, x: number, z: number, turn: number, color: string) {
  const c = Math.cos(turn), s = Math.sin(turn);
  const at = (lx: number, y: number, lz: number): [number, number, number] => [x + lx * c + lz * s, y, z - lx * s + lz * c];
  site.props.soft(0.42, 0.05, 0.42, 0.02, color, { at: at(0, 0.44, 0), rot: [0, turn, 0] }).soft(0.42, 0.42, 0.05, 0.02, color, { at: at(0, 0.7, 0.2), rot: [0, turn, 0] });
  for (const lx of [-0.17, 0.17]) for (const lz of [-0.17, 0.17]) site.props.tube(0.022, 0.02, 0.43, color, { at: at(lx, 0.22, lz) }, 8);
  site.block(x, z, 0.42, 0.42, 0.46, turn);
}

/** A big painted advertisement on poles, facing +z. */
export function hoarding(site: Site, x: number, z: number, turn: number, top: string, bottom: string | (() => string), color = MAROON) {
  let board: THREE.Mesh | undefined;
  site.group(x, z, turn, () => {
    for (const s of [-1, 1]) {
      site.props.tube(0.07, 0.08, 4.4, DARK, { at: [s * 1.7, 2.2, -0.12] });
      site.block(s * 1.7, -0.12, 0.2, 0.2, 4);
    }
    site.props.box(4.4, 2.2, 0.12, CREAM, { at: [0, 3.3, 0] });
    board = site.sign(4.2, 2.0, { at: [0, 3.3, 0.065] }, (c, w, h, f) => {
      c.fillStyle = color;
      c.fillRect(0, 0, w, h);
      c.fillStyle = MUSTARD;
      for (let i = 0; i < 18; i++) {
        c.save();
        c.translate(w * 0.5, h * 1.15);
        c.rotate((i / 18) * Math.PI * 2);
        c.globalAlpha = 0.28;
        c.fillRect(-w * 0.03, 0, w * 0.06, w);
        c.restore();
      }
      text(c, f, top, w / 2, h * 0.38, h * 0.36, CREAM, w * 0.9, DARK);
      const live = typeof bottom === "function";
      text(c, f, live ? bottom() : bottom, w / 2, h * 0.74, h * (live ? 0.27 : 0.19), MUSTARD, w * 0.86, DARK);
    });
  });
  return board!;
}

export function barricade(site: Site, x: number, z: number, turn: number) {
  site.group(x, z, turn, () => {
    for (const y of [0.45, 0.85]) for (let i = 0; i < 6; i++) site.props.box(0.3, 0.2, 0.05, i % 2 ? RED : CREAM, { at: [-0.75 + i * 0.3, y, 0], ink: 0.7 });
    for (const s of [-1, 1]) site.props.box(0.07, 1.05, 0.07, DARK, { at: [s * 0.8, 0.52, 0] }).box(0.08, 0.06, 0.6, DARK, { at: [s * 0.8, 0.03, 0] });
    site.block(0, 0, 1.8, 0.2, 1);
  });
}

/** Powder pattern on the ground. */
export function rangoli(site: Site, x: number, z: number, size = 1) {
  const k = site.props;
  k.tube(size, size, 0.014, CREAM, { at: [x, 0.04, z], ink: 0 }, 32);
  for (let ring = 0; ring < 3; ring++) {
    const n = 8 + ring * 4;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const r = size * (0.28 + ring * 0.28);
      k.tube(size * 0.11, size * 0.11, 0.012, [RED, "#7a3b8b", TEAL_DARK, MUSTARD][(ring + (i % 2) * 2) % 4], { at: [x + Math.cos(a) * r, 0.052, z + Math.sin(a) * r], ink: 0 }, 10);
    }
  }
  k.tube(size * 0.14, size * 0.14, 0.012, MUSTARD, { at: [x, 0.055, z], ink: 0 }, 16);
}

/** Clothes on a rope between two points, at height y. */
export function laundry(site: Site, x1: number, z1: number, x2: number, z2: number, y: number, seed = 0) {
  const k = site.props, cloth = PALETTES[site.index]?.cloth ?? [RED, CREAM, BLUE, MUSTARD, "#e07a9a", TEAL];
  const length = Math.hypot(x2 - x1, z2 - z1);
  const turn = -Math.atan2(z2 - z1, x2 - x1);
  k.wire([x1, y, z1], [x2, y, z2], 0.12);
  const n = Math.floor(length / 0.62);
  for (let i = 1; i < n; i++) {
    const t = i / n;
    const h = 0.45 + ((i * 7 + seed) % 4) * 0.14;
    const sag = 0.12 * (1 - (2 * t - 1) ** 2);
    k.box(0.42, h, 0.025, cloth[(i * 5 + seed) % cloth.length], { at: [x1 + (x2 - x1) * t, y - sag - h / 2, z1 + (z2 - z1) * t], rot: [0, turn, 0], ink: 0.8 });
  }
}

/** Marigold garland hanging in loops. */
export function garland(site: Site, a: [number, number, number], b: [number, number, number], loops: number) {
  const n = loops * 7;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const dip = Math.abs(Math.sin(t * loops * Math.PI)) * 0.28;
    site.props.leaf(0.055, i % 2 ? "#e8964a" : MUSTARD, { at: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - dip, a[2] + (b[2] - a[2]) * t], ink: 0.5 });
  }
}

/** Every Indian town has one, and it is never right. */
export function clockTower(site: Site, x: number, z: number, turn: number) {
  site.group(x, z, turn, () => {
    const k = site.props;
    k.box(3.0, 0.4, 3.0, "#c9a08f", { at: [0, 0.2, 0] });
    site.walls.box(1.9, 5.6, 1.9, "#d9a08c", { at: [0, 3.2, 0] });
    for (const y of [2.4, 4.4, 6.0]) k.box(2.15, 0.16, 2.15, CREAM, { at: [0, y, 0] });
    k.box(2.0, 1.7, 2.0, CREAM, { at: [0, 6.9, 0] }).tube(0.25, 1.25, 1.1, MAROON, { at: [0, 8.3, 0], rot: [0, Math.PI / 4, 0] }, 4).tube(0.03, 0.03, 0.7, MUSTARD, { at: [0, 9.1, 0] });
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const s = Math.sin(a), c = Math.cos(a);
      const face = (px: number, py: number, d: number): [number, number, number] => [px * c + d * s, py, -px * s + d * c];
      k.add(new THREE.CylinderGeometry(0.68, 0.68, 0.06, 24).rotateX(Math.PI / 2), "#fffaf0", { at: face(0, 6.9, 1.02), rot: [0, a, 0] });
      // 3:20 or 15:20: the building where hip-hop began is number 1520.
      for (const [length, angle, w] of [[0.36, -Math.PI * 0.555 - 0.0, 0.07], [0.54, -Math.PI * 0.667, 0.05]]) {
        k.add(new THREE.BoxGeometry(w, length, 0.03).translate(0, length / 2, 0).rotateZ(angle), DARK, { at: face(0, 6.9, 1.07), rot: [0, a, 0], ink: 0 });
      }
      k.box(0.7, 1.3, 0.06, "#4b3a55", { at: face(0, 3.3, 0.96), rot: [0, a, 0] });
    }
    site.block(0, 0, 3.0, 3.0, 0.4);
    site.block(0, 0, 2.0, 2.0, 9);
  });
}

/** A small wooden boat with a sail. */
export function boat(site: Site, x: number, z: number, turn: number, color: string) {
  site.group(x, z, turn, () => {
    site.props.ball(1, color, { at: [0, 0.18, 0], scale: [1.4, 0.35, 0.5] }).box(1.8, 0.06, 0.65, CREAM, { at: [0, 0.5, 0] }).tube(0.04, 0.04, 2.0, WOOD, { at: [0.2, 1.4, 0] });
    site.props.cut([[0, 0], [0.9, 0.1], [0, 1.5]], 0.02, CREAM, { at: [0.25, 0.75, 0] });
    site.block(0, 0, 2.5, 0.8, 0.55);
  });
}

/** Empty cold-drink crates, stacked by someone in a hurry. */
export function crates(site: Site, x: number, z: number, turn: number) {
  site.group(x, z, turn, () => {
    ([[-0.3, 0, 0, "#b5673f"], [0.32, 0, 0.12, "#6f8a93"], [-0.24, 1, -0.1, "#6f8a93"], [-0.3, 2, 0.16, "#b5673f"]] as const).forEach(([cx, row, r, color]) => {
      const y = 0.17 + row * 0.34;
      site.props.box(0.56, 0.32, 0.42, color, { at: [cx, y, 0], rot: [0, r, 0] });
      for (const dy of [-0.06, 0.07]) site.props.box(0.44, 0.045, 0.44, DARK, { at: [cx, y + dy, 0], rot: [0, r, 0], ink: 0 });
    });
    site.block(0, 0, 1.25, 0.5, 0.36);
    site.block(-0.28, 0, 0.6, 0.5, 1.05);
  });
}

/** Raftaar means speed: an ordinary "keep your speed low" sign, facing +z. */
export function speedSign(site: Site, x: number, z: number, turn: number) {
  site.group(x, z, turn, () => {
    site.props.tube(0.035, 0.035, 2.4, STEEL, { at: [0, 1.2, -0.05] }).box(1.15, 0.8, 0.05, "#e9a92c", { at: [0, 2.05, 0] });
    site.sign(1.08, 0.73, { at: [0, 2.05, 0.032] }, (c, w, h, f) => {
      c.fillStyle = MUSTARD;
      c.fillRect(0, 0, w, h);
      c.strokeStyle = DARK;
      c.lineWidth = h * 0.045;
      c.strokeRect(h * 0.06, h * 0.06, w - h * 0.12, h * 0.88);
      text(c, f, "रफ़्तार", w / 2, h * 0.37, h * 0.42, DARK, w * 0.84);
      text(c, f, "धीमी रखें", w / 2, h * 0.73, h * 0.26, DARK, w * 0.84);
    });
    site.block(0, -0.05, 0.1, 0.1, 2.4);
  });
}

/** KR$NA, "Vyanjan": a school chart of Hindi consonants, 0.72 wide and facing +z. */
export function schoolChart(site: Site) {
  site.sign(0.72, 0.97, { at: [0, 0, 0.03], ink: 1 }, (c, w, h, f) => {
    c.fillStyle = CREAM;
    c.fillRect(0, 0, w, h);
    c.fillStyle = MAROON;
    c.fillRect(0, 0, w, h * 0.18);
    text(c, f, "व्यंजन", w / 2, h * 0.1, h * 0.13, CREAM, w * 0.8);
    "कखगघङचछजझञटठडढणतथदधन".split("").forEach((l, i) => {
      const col = i % 5, row = Math.floor(i / 5);
      text(c, f, l, w * (0.13 + col * 0.185), h * (0.31 + row * 0.185), h * 0.125, [MAROON, TEAL_DARK, "#a55a24", "#3f5f94"][(col + row) % 4], w * 0.17);
    });
  });
}

/** One rose, growing where it shouldn't. For 2Pac. */
export function rose(site: Site, x: number, z: number) {
  site.group(x, z, 0, () => {
    const k = site.props;
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05;
      k.cut([[0, 0], [0.09, 0.32], [-0.06, 0.38]], 0.03, "#a8958c", { at: [Math.sin(a) * 0.05, 0.045, Math.cos(a) * 0.05], rot: [-Math.PI / 2, 0, a] });
    }
    k.line([[0, 0, 0], [0.035, 0.26, 0], [0, 0.52, 0]], 0.014, "#4f7f46");
    k.ball(0.075, "#e0304a", { at: [0, 0.57, 0], scale: [1, 0.9, 1] }).ring(0.062, 0.025, "#b81f3a", { at: [0, 0.6, 0], rot: [1.3, 0, 0] });
    k.ball(0.05, GREEN, { at: [0.075, 0.28, 0], scale: [1.3, 0.4, 0.8] }).ball(0.04, GREEN, { at: [-0.05, 0.38, 0.02], scale: [1.3, 0.4, 0.8] });
  });
}

/** Somebody is in, then. */
export function slippers(site: Site, x: number, z: number, turn: number) {
  site.group(x, z, turn, () => {
    for (const [dx, dz, r] of [[-0.09, 0, 0.1], [0.12, 0.07, -0.35]]) site.props.soft(0.1, 0.03, 0.26, 0.014, "#5f7f93", { at: [dx, 0.035, dz], rot: [0, r, 0], ink: 0.8 }).ring(0.045, 0.01, CREAM, { at: [dx, 0.05, dz + 0.02], rot: [0, r, 0], ink: 0.4 }, Math.PI);
  });
}

/** A tap that has never quite closed, and a bucket that knows it. Facing +z. */
export function tap(site: Site, x: number, z: number, turn: number) {
  site.group(x, z, turn, () => {
    const k = site.props;
    k.line([[0, 0.52, 0], [0, 0.55, 0.13], [0, 0.46, 0.17]], 0.024, "#b58a45").box(0.12, 0.025, 0.03, "#b58a45", { at: [0, 0.6, 0.1] }).ball(0.014, "#cfe6e8", { at: [0, 0.38, 0.17], ink: 0 });
    k.tube(0.15, 0.115, 0.25, "#6f8a93", { at: [0, 0.14, 0.2] }).tube(0.13, 0.13, 0.01, "#9cc4c8", { at: [0, 0.262, 0.2], ink: 0.5 }).ring(0.15, 0.009, STEEL, { at: [0, 0.27, 0.2], rot: [0.5, 0, 0], ink: 0.5 }, Math.PI);
    k.tube(0.42, 0.42, 0.008, "#8f8a8c", { at: [0.1, 0.03, 0.28], scale: [1, 1, 0.7], ink: 0 }, 20);
  });
}

/** Three chalk stumps on a wall. Whoever drew them could not reach very high. Facing +z. */
export function chalkStumps(site: Site) {
  for (const dx of [-0.1, 0, 0.1]) site.props.box(0.026, 0.66, 0.006, CREAM, { at: [dx, 0.36, 0.006], rot: [0, 0, dx * 0.3], ink: 0 });
  site.props.box(0.27, 0.024, 0.006, CREAM, { at: [0, 0.71, 0.006], rot: [0, 0, 0.05], ink: 0 });
}

/** A basket tipped over, and marigolds all the way to where it stopped. */
export function spilled(site: Site, x: number, z: number, turn: number) {
  site.group(x, z, turn, () => {
    site.props.tube(0.2, 0.14, 0.18, "#b98a5e", { at: [0, 0.17, 0], rot: [0, 0, -1.35] }).tube(0.17, 0.17, 0.01, "#6b4a3a", { at: [0.092, 0.19, 0], rot: [0, 0, -1.35], ink: 0 });
    for (let i = 0; i < 11; i++) site.props.leaf(0.05, i % 3 ? "#f09a35" : MUSTARD, { at: [0.2 + Math.sqrt(i) * 0.17, 0.05, Math.sin(i * 2.4) * (0.06 + i * 0.022)], scale: [1, 0.75, 1], ink: 0.6 });
  });
}
