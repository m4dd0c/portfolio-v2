import * as THREE from "three";
import { corrugated, type Kit } from "./kit";
import { creeper, pot } from "./green";
import type { Site } from "./site";
import { text } from "./signs";

/** Reusable pieces of neighbourhood. */
export const CREAM = "#f6e3c0", WOOD = "#9a5f3c", DARK = "#3f2c3c", MAROON = "#8e2f3b", TEAL = "#5fa39a", TEAL_DARK = "#2f6b68";
export const MUSTARD = "#f2b632", RED = "#c8453c", BLUE = "#3d78a8", STEEL = "#c9c6cf", BRICK = "#c4704f", GREEN = "#5f8f4e";

export function tree(kit: Kit, x: number, z: number, size: number) {
  kit.line([[x, 0, z], [x + 0.08 * size, 1.4 * size, z], [x - 0.1 * size, 2.8 * size, z + 0.05]], 0.19 * size, WOOD);
  kit.line([[x, 1.8 * size, z], [x + 0.7 * size, 2.7 * size, z + 0.2]], 0.09 * size, WOOD);
  const blobs = [[0, 3.6, 0, 1.25], [1.0, 3.2, 0.3, 0.9], [-1.0, 3.3, -0.2, 0.95], [0.3, 3.3, 0.9, 0.85], [-0.2, 3.2, -0.9, 0.85], [0.4, 4.4, 0, 0.8]];
  blobs.forEach(([dx, y, dz, r], i) => {
    kit.leaf(r * size, i % 2 ? "#6f9a52" : GREEN, { at: [x + dx * size, y * size, z + dz * size], scale: [1, 0.78, 1], ink: 0.85 });
  });
}

export type House = { w: number; d: number; h: number; color: string; accent?: string; shop?: string; shutter?: string; awning?: string; tank?: boolean };

/** A house facing +z in its own space. With `shop` it gets a sign and a shutter. */
/** Hand-painted on side walls: big line, small line, wall colour, letter colour. */
const NOTICES = [
  ["पोस्टर न चिपकाएँ", "STICK NO BILLS", CREAM, MAROON],
  ["ट्यूशन", "MATHS · SCIENCE · BEATS", MUSTARD, DARK],
  ["देसी हिप हॉप", "EVERY EVENING IN THE GULLY", MAROON, CREAM],
  ["हँसते रहो", "KEEP SMILING", TEAL_DARK, CREAM],
  ["किराए पर कमरा", "ROOM TO LET. CAT INCLUDED.", CREAM, BLUE],
] as const;

export function house(site: Site, x: number, z: number, turn: number, o: House, y = 0) {
  const { w, d, h, color, accent = TEAL_DARK } = o;
  site.group(x, z, turn, () => {
    const { props, walls } = site;
    walls.box(w, h, d, color, { at: [0, h / 2, 0] });
    props.box(w + 0.25, 0.16, d + 0.25, CREAM, { at: [0, h + 0.05, 0] });
    props.box(w, 0.4, 0.06, accent, { at: [0, 0.2, d / 2 + 0.02] });
    site.block(0, 0, w, d, h + 0.1);
    const front = d / 2;
    if (o.shop) {
      const sw = w * 0.72;
      props.box(sw + 0.3, 2.45, 0.1, DARK, { at: [0, 1.25, front + 0.02] });
      props.add(corrugated(2.2, sw, 12, 0.02), o.shutter ?? "#7ea3b5", { at: [0, 1.15, front + 0.1], rot: [0, 0, Math.PI / 2], ink: 0.55 });
      const board = o.shop;
      site.sign(w * 0.86, 0.66, { at: [0, 2.86, front + 0.16], ink: 1 }, (c, cw, ch, f) => {
        c.fillStyle = accent;
        c.fillRect(0, 0, cw, ch);
        c.strokeStyle = MUSTARD;
        c.lineWidth = ch * 0.06;
        c.strokeRect(ch * 0.08, ch * 0.08, cw - ch * 0.16, ch * 0.84);
        text(c, f, board, cw / 2, ch * 0.54, ch * 0.58, CREAM, cw * 0.86, "#2e1a2a");
      });
      props.box(w * 0.86, 0.66, 0.12, accent, { at: [0, 2.86, front + 0.08] });
      if (o.awning) props.box(w * 0.86, 0.05, 1.0, o.awning, { at: [0, 2.42, front + 0.5], rot: [0.28, 0, 0] });
    } else {
      props.box(0.95, 2.0, 0.08, accent, { at: [-w * 0.22, 1.0, front + 0.02] });
      windowSet(props, w * 0.2, 1.6, front, accent, true);
    }
    for (let y = 4.4; y < h - 0.6; y += 2.7) {
      const n = Math.max(1, Math.floor(w / 2.2));
      for (let i = 0; i < n; i++) windowSet(props, (i - (n - 1) / 2) * 2, y, front, accent, (i + Math.round(y + x)) % 3 === 0);
    }
    // Side walls: a window upstairs, and below it either a painted notice or old posters.
    const hash = Math.round(Math.abs(x * 5 + z * 11));
    for (const s of [-1, 1]) {
      const side = s * (w / 2 + 0.02);
      for (let y = 4.4; y < h - 0.6; y += 2.7) {
        const lit = (hash + s) % 4 === 0;
        props.box(0.08, 1.1, 0.95, accent, { at: [side, y, -d * 0.12] }).box(0.04, 0.9, 0.75, lit ? "#ffd27a" : "#4b3a55", { at: [side + s * 0.04, y, -d * 0.12], glow: lit ? 0.85 : 0 }).box(0.3, 0.07, 1.15, CREAM, { at: [side + s * 0.12, y + 0.66, -d * 0.12] });
      }
      props.box(0.05, 0.4, d, accent, { at: [side, 0.2, 0] }).tube(0.05, 0.05, h - 0.2, STEEL, { at: [side + s * 0.05, h / 2, -d * 0.42] }, 8);
      if ((hash + s) % 3 === 0) {
        const [top, bottom, paper, inkColor] = NOTICES[(hash + (s > 0 ? 3 : 0)) % NOTICES.length];
        site.sign(d * 0.62, 1.15, { at: [side + s * 0.03, 2.0, d * 0.02], rot: [0, (s * Math.PI) / 2, 0] }, (c, cw, ch, f) => {
          c.fillStyle = paper;
          c.fillRect(0, 0, cw, ch);
          text(c, f, top, cw / 2, ch * 0.36, ch * 0.42, inkColor, cw * 0.9);
          text(c, f, bottom, cw / 2, ch * 0.76, ch * 0.24, inkColor, cw * 0.88);
        });
      } else {
        for (let i = 0; i < 4; i++) {
          if ((hash + i) % 4 === 0) continue;
          props.box(0.02, 0.62, 0.44, [CREAM, MUSTARD, "#e07a9a", "#a9c7d0"][(hash + i) % 4], { at: [side + s * 0.02, 1.65 + ((hash + i) % 3) * 0.08, (i - 1.5) * 0.52], rot: [(((hash + i) % 3) - 1) * 0.06, 0, 0], ink: 0.7 });
          props.box(0.02, 0.2, 0.3, [MAROON, TEAL_DARK, BLUE][(hash + i) % 3], { at: [side + s * 0.03, 1.72 + ((hash + i) % 3) * 0.08, (i - 1.5) * 0.52], ink: 0 });
        }
      }
    }
    // Backs are seen too on a round world.
    for (let y = 1.7; y < h - 0.6; y += 2.7) props.box(0.9, 1.0, 0.08, "#4b3a55", { at: [w * 0.15, y, -front - 0.02] });
    // First-floor balcony with someone's washing on it.
    if (h > 5.2) {
      const bw = w * 0.86;
      props.box(bw, 0.12, 0.9, CREAM, { at: [0, 3.55, front + 0.45] }).box(bw, 0.06, 0.07, accent, { at: [0, 4.3, front + 0.86] });
      const bars = Math.floor(bw / 0.32);
      for (let i = 0; i <= bars; i++) props.box(0.035, 0.7, 0.035, accent, { at: [-bw / 2 + (i * bw) / bars, 3.95, front + 0.86], ink: 0.6 });
      [RED, CREAM, BLUE, MUSTARD].forEach((c, i) => {
        if ((i + Math.round(Math.abs(x * 3 + z))) % 3) props.box(0.5, 0.55, 0.05, c, { at: [-bw * 0.3 + i * 0.62, 4.05, front + 0.92], ink: 0.8 });
      });
      site.overhead.push(...site.upstairs(0, front + 0.45, bw, 0.9, 4.4, 3.45));
    }
    // Pots by the door, a planter on the roof edge, and creepers where nobody stopped them.
    for (let i = 0; i < 2 + (hash % 2); i++) pot(props, (hash % 2 ? 1 : -1) * (w / 2 - 0.25 - i * 0.36), 0, front + 0.28, 1 + (i % 2) * 0.25, hash + i);
    if (hash % 2) for (let i = 0; i < 5; i++) pot(props, (i - 2) * w * 0.2, h + 0.12, front - 0.3, 1.2 + (i % 2) * 0.3, hash + i);
    if (hash % 3 !== 1) creeper(props, (hash % 2 ? -1 : 1) * (w / 2 - 0.12), front + 0.14, h * (0.55 + (hash % 4) * 0.1), hash);
    // Something always lives on the roof.
    const roof = Math.round(Math.abs(x * 7 + z * 3)) % 3;
    if (roof === 0) {
      props.tube(0.03, 0.03, 0.5, DARK, { at: [-w * 0.3, h + 0.35, 0] }).add(new THREE.SphereGeometry(0.36, 16, 8, 0, Math.PI * 2, 0, 0.9), CREAM, { at: [-w * 0.3, h + 0.6, -0.1], rot: [1.1, 0, 0.3] });
    } else if (roof === 1) {
      for (const s of [-1, 1]) props.tube(0.025, 0.025, 1.3, WOOD, { at: [s * w * 0.36, h + 0.7, 0] }, 8);
      [MUSTARD, "#e07a9a", TEAL, CREAM].forEach((c, i) => props.box(w * 0.13, 0.5 + (i % 2) * 0.2, 0.03, c, { at: [(i - 1.5) * w * 0.17, h + 0.95 - (i % 2) * 0.1, 0], ink: 0.8 }));
    } else {
      props.box(w * 0.35, 1.5, d * 0.4, color, { at: [-w * 0.25, h + 0.8, -d * 0.2] }).box(0.5, 1.1, 0.05, accent, { at: [-w * 0.25, h + 0.65, 0.02] });
    }
    if (o.tank) props.tube(0.5, 0.5, 0.95, "#4a3f56", { at: [w * 0.2, h + 0.6, 0] }).tube(0.2, 0.5, 0.18, "#4a3f56", { at: [w * 0.2, h + 1.16, 0] });
  }, y);
}

function windowSet(kit: Kit, x: number, y: number, z: number, frame: string, lit: boolean) {
  kit.box(0.95, 1.1, 0.08, frame, { at: [x, y, z + 0.02] });
  kit.box(0.75, 0.9, 0.04, lit ? "#ffd27a" : "#4b3a55", { at: [x, y, z + 0.06], glow: lit ? 0.85 : 0 });
  for (const dx of [-0.19, 0, 0.19]) kit.box(0.025, 0.9, 0.03, DARK, { at: [x + dx, y, z + 0.09], ink: 0 });
  kit.box(1.15, 0.07, 0.3, CREAM, { at: [x, y + 0.66, z + 0.12] });
}

/** An auto-rickshaw facing +x. */
export function auto(site: Site, x: number, z: number, turn: number) {
  site.group(x, z, turn, () => {
    const k = site.props;
    const YELLOW = "#f0b52e";
    for (const [wx, wz] of [[0.95, 0], [-0.75, 0.55], [-0.75, -0.55]]) k.ring(0.17, 0.06, DARK, { at: [wx, 0.23, wz] }).tube(0.1, 0.1, 0.1, STEEL, { at: [wx, 0.23, wz], rot: [Math.PI / 2, 0, 0] });
    k.soft(1.75, 0.5, 1.2, 0.1, GREEN, { at: [-0.3, 0.55, 0] });
    k.cut([[0, 0], [0.55, 0], [0.5, 0.45], [0.2, 0.75], [0, 0.75]], 0.9, GREEN, { at: [0.55, 0.32, 0] }, 0.04);
    k.soft(1.85, 0.16, 1.28, 0.07, YELLOW, { at: [-0.25, 1.8, 0] });
    k.soft(0.12, 1.1, 1.2, 0.05, YELLOW, { at: [-1.1, 1.25, 0] });
    for (const s of [-1, 1]) k.tube(0.03, 0.03, 1.05, DARK, { at: [0.55, 1.28, s * 0.52], rot: [0, 0, -0.12] }).box(0.7, 0.35, 0.05, YELLOW, { at: [-0.75, 0.95, s * 0.58] });
    k.box(0.03, 0.55, 0.95, "#a9c7d0", { at: [0.72, 1.38, 0], rot: [0, 0, 0.14] });
    k.soft(0.5, 0.15, 1.0, 0.05, MAROON, { at: [-0.7, 0.9, 0] }).tube(0.09, 0.09, 0.06, "#ffe9b8", { at: [1.12, 0.72, 0], rot: [0, 0, Math.PI / 2] });
    site.block(-0.1, 0, 2.3, 1.25, 1.85);
  });
}

export function lampPost(site: Site, x: number, z: number, turn = 0) {
  site.group(x, z, turn, () => {
    site.props.tube(0.05, 0.08, 3.6, "#5a4654", { at: [0, 1.8, 0] }).line([[0, 3.5, 0], [0.1, 3.9, 0], [0.6, 3.95, 0]], 0.035, "#5a4654");
    site.props.soft(0.4, 0.1, 0.18, 0.04, "#5a4654", { at: [0.7, 3.95, 0] }).box(0.3, 0.04, 0.12, "#ffe3a0", { at: [0.7, 3.89, 0], glow: 1, ink: 0 });
    site.block(0, 0, 0.14, 0.14, 3.6);
  });
}

export function bench(site: Site, x: number, z: number, turn: number) {
  site.group(x, z, turn, () => {
    site.props.box(1.6, 0.08, 0.45, WOOD, { at: [0, 0.46, 0] }).box(1.6, 0.35, 0.06, WOOD, { at: [0, 0.78, -0.22], rot: [-0.15, 0, 0] });
    for (const s of [-1, 1]) site.props.box(0.08, 0.46, 0.4, DARK, { at: [s * 0.65, 0.23, 0] });
    site.block(0, 0, 1.6, 0.5, 0.5);
  });
}
