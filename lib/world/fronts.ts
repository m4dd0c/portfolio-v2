import * as THREE from "three";
import type { Kit, Vec3 } from "./kit";
import type { Site } from "./site";
import { text } from "./signs";

/** What you see where the shutter is up. `sw` is the width of the opening and `z` the street side of the wall. */
export type Front = (site: Site, sw: number, z: number) => void;

const CREAM = "#f6e3c0", WOOD = "#9a5f3c", WOOD_DARK = "#5f3d33", DARK = "#33232f", STEEL = "#c9c6cf", MUSTARD = "#eeb033", MAROON = "#7d2f3a";
const TOP = 2.36, DEEP = 1.05;

/** Slats, someone's lettering, and rust along the bottom where the rain gets it. Drawn on a canvas `ch` high for `tall` metres. */
function sheet(c: CanvasRenderingContext2D, cw: number, ch: number, tall: number, color: string) {
  c.fillStyle = color;
  c.fillRect(0, 0, cw, ch);
  const slat = ch / Math.round(tall / 0.19);
  c.fillStyle = "rgba(51,35,47,0.3)";
  for (let y = slat; y < ch - 2; y += slat) c.fillRect(0, y, cw, Math.max(2, slat * 0.07));
  c.fillStyle = "rgba(150,82,50,0.62)";
  c.beginPath();
  c.moveTo(0, ch);
  for (let i = 0; i <= 120; i++) c.lineTo((cw * i) / 120, ch - slat * (0.45 + 0.22 * Math.sin(i * 0.31) + 0.16 * Math.sin(i * 0.13 + 1)));
  c.lineTo(cw, ch);
  c.fill();
}

const WORDS = [["कल आना", "COME TOMORROW"], ["बंद है", "GONE FOR CHAI"], ["यहाँ गाड़ी खड़ी न करें", "NO PARKING"], ["5 मिनट", "BACK SOON"]];

/** Shut for the day: a painted shutter and a padlock. */
export function shut(site: Site, sw: number, z: number, color: string, seed: number, words: readonly string[] = WORDS[seed % WORDS.length]) {
  const { props } = site;
  props.box(sw + 0.24, TOP + 0.06, 0.08, DARK, { at: [0, (TOP + 0.06) / 2, z + 0.02] });
  site.sign(sw, TOP - 0.04, { at: [0, TOP / 2, z + 0.075], ink: 0.8 }, (c, cw, ch, f) => {
    sheet(c, cw, ch, TOP, color);
    const ink = "#6b2f3a";
    text(c, f, words[0], cw / 2, ch * 0.42, ch * 0.2, ink, cw * 0.8);
    text(c, f, words[1], cw / 2, ch * 0.62, ch * 0.09, ink, cw * 0.7);
  });
  props.box(0.3, 0.05, 0.05, DARK, { at: [0, 0.12, z + 0.1] }).box(0.11, 0.12, 0.06, MUSTARD, { at: [0, 0.05 + 0.1, z + 0.13] });
}

/** The dark room itself: floor, walls, a rolled-up shutter, and one bulb with its pool of light on the back wall. */
function room(kit: Kit, sw: number, z: number, bulb = 0, wall = "#5b4148") {
  const back = z - DEEP;
  kit.box(sw, TOP, 0.03, wall, { at: [0, TOP / 2, back + 0.02], glow: 0.25 });
  for (const s of [-1, 1]) kit.box(0.03, TOP, DEEP, "#46323d", { at: [s * (sw / 2 - 0.015), TOP / 2, z - DEEP / 2] });
  kit.box(sw, 0.03, DEEP, "#3f2d38", { at: [0, TOP - 0.02, z - DEEP / 2] }).box(sw, 0.06, DEEP + 0.1, "#8d7d78", { at: [0, 0.03, z - DEEP / 2 + 0.05] });
  // Light falls off in two flat steps, like the one over the tapri's counter.
  for (const [r, color, out] of [[0.95, "#7d5648", 0.038], [0.56, "#a87450", 0.041]] as const) kit.add(new THREE.CircleGeometry(r, 28), color, { at: [bulb, 1.45, back + out], glow: 0.7, ink: 0, scale: [1.15, 0.95, 1] });
  kit.box(sw, 0.24, 0.24, "#8f9294", { at: [0, TOP - 0.12, z - 0.14] });
  kit.line([[bulb, TOP - 0.05, z - 0.5], [bulb, 2.02, z - 0.5]], 0.008, DARK, { ink: 0 }, 1).tube(0.03, 0.04, 0.07, DARK, { at: [bulb, 2.0, z - 0.5], ink: 0 }, 8).ball(0.065, "#ffe3a0", { at: [bulb, 1.93, z - 0.5], glow: 1, ink: 0.4 });
  return back;
}

const counter = (kit: Kit, sw: number, z: number, color: string, top = 0.9, share = 1, x = 0) =>
  kit.box(sw * share, top - 0.06, 0.4, color, { at: [x, (top - 0.06) / 2 + 0.03, z - 0.24] }).box(sw * share + 0.03, 0.06, 0.5, WOOD, { at: [x, top, z - 0.23] });
const shelf = (kit: Kit, sw: number, back: number, y: number, deep = 0.26) => kit.box(sw - 0.1, 0.04, deep, WOOD_DARK, { at: [0, y, back + deep / 2 + 0.03] });

/** Walls of tapes, a deck, and a stool to hear them on. */
export const cassettes: Front = (site, sw, z) => {
  const kit = site.props, back = room(kit, sw, z);
  const tones = [CREAM, "#8a7f86", "#d9cdbb", MAROON, "#6f7f86", CREAM, "#b9a894"];
  const across = Math.floor((sw - 0.3) / 0.27);
  for (const [row, y] of [1.2, 1.5, 1.8, 2.1].entries()) {
    shelf(kit, sw, back, y - 0.1, 0.16);
    for (let i = 0; i < across; i++) if ((i * 5 + row * 3) % 11) kit.box(0.24, 0.16, 0.06, tones[(i * 3 + row) % 7], { at: [(i - (across - 1) / 2) * 0.27, y, back + 0.12], ink: 0.55 });
  }
  counter(kit, sw, z, "#6d5148", 0.9, 0.7, -sw * 0.15);
  // The deck
  const x = -sw * 0.2, y = 1.07;
  kit.soft(0.72, 0.28, 0.24, 0.03, "#a9a5ab", { at: [x, y, z - 0.24] }).box(0.34, 0.14, 0.02, DARK, { at: [x, y + 0.02, z - 0.115] });
  for (const s of [-1, 1]) kit.tube(0.04, 0.04, 0.02, CREAM, { at: [x + s * 0.08, y + 0.02, z - 0.1], rot: [Math.PI / 2, 0, 0], ink: 0.5 }, 12).tube(0.09, 0.09, 0.02, DARK, { at: [x + s * 0.27, y, z - 0.115], rot: [Math.PI / 2, 0, 0] }, 16);
  // The stool, with headphones waiting on it
  const sx = sw * 0.35;
  kit.tube(0.18, 0.18, 0.06, MUSTARD, { at: [sx, 0.55, z - 0.35] });
  for (let i = 0; i < 3; i++) kit.tube(0.015, 0.02, 0.5, DARK, { at: [sx + Math.cos(i * 2.1) * 0.12, 0.28, z - 0.35 + Math.sin(i * 2.1) * 0.12], ink: 0.5 }, 6);
  kit.ring(0.11, 0.014, DARK, { at: [sx, 0.62, z - 0.35] }, Math.PI);
  for (const s of [-1, 1]) kit.tube(0.05, 0.05, 0.04, DARK, { at: [sx + s * 0.11, 0.62, z - 0.35], rot: [0, 0, Math.PI / 2] }, 12);
};

/** Cones of spice, brass scales, and packets hanging in strips. */
export const spices: Front = (site, sw, z) => {
  const kit = site.props, back = room(kit, sw, z, sw * 0.12);
  for (const y of [1.25, 1.75]) {
    shelf(kit, sw, back, y);
    for (let i = 0; i < 7; i++) kit.tube(0.1, 0.1, 0.24, ["#b9a08c", "#a58b6a", CREAM][(i + Math.round(y)) % 3], { at: [(i - 3) * (sw / 7.6), y + 0.14, back + 0.17], ink: 0.8 }, 12);
  }
  // Sacks leaning on the step, and heaps on the counter
  counter(kit, sw, z, "#7a5a48", 0.78);
  const heaps = ["#e8a62e", "#b8502f", "#7d8a45", "#8a5a3a", "#e6d3a8"], step = sw / 5.4;
  heaps.forEach((color, i) => {
    const x = (i - 2) * step;
    kit.tube(step * 0.4, step * 0.34, 0.09, "#b9a08c", { at: [x, 0.85, z - 0.24] }, 18).add(new THREE.ConeGeometry(step * 0.36, 0.34, 18), color, { at: [x, 1.05, z - 0.24] });
  });
  // Scales
  const x = sw * 0.26, brass = "#d9a441";
  kit.line([[x, TOP - 0.1, z - 0.4], [x, 1.78, z - 0.4]], 0.01, DARK, { ink: 0 }, 1).box(0.62, 0.03, 0.03, brass, { at: [x, 1.76, z - 0.4], rot: [0, 0, 0.12] });
  for (const s of [-1, 1]) {
    const y = 1.76 + s * 0.036;
    for (const e of [-1, 1]) kit.line([[x + s * 0.29, y, z - 0.4], [x + s * 0.29 + e * 0.11, y - 0.34, z - 0.4]], 0.006, brass, { ink: 0 }, 1);
    kit.tube(0.14, 0.07, 0.05, brass, { at: [x + s * 0.29, y - 0.36, z - 0.4] }, 16);
  }
  for (const [i, px] of [-0.43, -0.34, -0.25].entries()) for (let j = 0; j < 4; j++) kit.box(0.15, 0.17, 0.02, [CREAM, MAROON, CREAM][i], { at: [sw * px, 2.02 - j * 0.19, z - 0.12], ink: 0.7 });
};

/** Tyres on hooks, a cycle standing on its head, and an outline for every tool. */
export const garage: Front = (site, sw, z) => {
  const kit = site.props, back = room(kit, sw, z, -sw * 0.1, "#4f4a4c");
  for (const [x, y, r] of [[-sw * 0.36, 1.55, 0.36], [-sw * 0.36, 0.62, 0.36], [-sw * 0.17, 1.62, 0.3]] as const) kit.ring(r - 0.07, 0.08, "#2c2630", { at: [x, y, back + 0.14] }).ring(r - 0.16, 0.02, STEEL, { at: [x, y, back + 0.14], ink: 0.5 });
  site.sign(sw * 0.4, 1.15, { at: [sw * 0.24, 1.55, back + 0.06], ink: 1 }, (c, w, h) => {
    c.fillStyle = "#d9cdbb";
    c.fillRect(0, 0, w, h);
    c.strokeStyle = c.fillStyle = "#4b3a45";
    c.lineCap = c.lineJoin = "round";
    c.lineWidth = h * 0.09;
    // Spanners, a hammer and a saw. One is out on loan, so only its outline is left.
    for (const [i, x] of [0.14, 0.3].entries()) {
      c.beginPath();
      c.moveTo(w * x, h * 0.3);
      c.lineTo(w * x, h * (0.72 - i * 0.1));
      c.stroke();
      c.beginPath();
      c.arc(w * x, h * 0.2, h * 0.08, 2.4, 7);
      c.stroke();
    }
    c.beginPath();
    c.moveTo(w * 0.55, h * 0.25);
    c.lineTo(w * 0.55, h * 0.8);
    c.stroke();
    c.fillRect(w * 0.44, h * 0.14, w * 0.22, h * 0.15);
    c.lineWidth = h * 0.02;
    c.setLineDash([h * 0.05, h * 0.045]);
    c.strokeRect(w * 0.76, h * 0.16, w * 0.12, h * 0.6);
    c.setLineDash([]);
  });
  // Upside down on its seat and handlebars
  const x = sw * 0.12, at = (px: number, y: number, pz = 0): Vec3 => [x + px, y, z - 0.32 + pz];
  for (const s of [-1, 1]) kit.ring(0.3, 0.024, DARK, { at: at(s * 0.52, 0.86) }).tube(0.03, 0.03, 0.08, STEEL, { at: at(s * 0.52, 0.86), rot: [Math.PI / 2, 0, 0], ink: 0.5 }, 8);
  kit.line([at(-0.52, 0.86), at(-0.2, 0.42), at(0.36, 0.4), at(0.52, 0.86)], 0.022, MUSTARD).line([at(-0.2, 0.42), at(0, 0.84), at(0.36, 0.4)], 0.02, MUSTARD);
  kit.soft(0.24, 0.07, 0.12, 0.03, DARK, { at: at(-0.24, 0.13) }).tube(0.018, 0.018, 0.28, STEEL, { at: at(-0.22, 0.28), ink: 0.5 }, 6).line([at(0.36, 0.4), at(0.4, 0.14), at(0.34, 0.1, 0.22)], 0.016, STEEL);
  // A tool box somebody will trip over
  kit.box(0.5, 0.26, 0.28, "#6f8a93", { at: [-sw * 0.16, 0.2, z - 0.3] }).box(0.52, 0.05, 0.3, "#55707a", { at: [-sw * 0.16, 0.35, z - 0.3] });
};

/** Steel from floor to ceiling, and a gap where one cooker ought to be. (Rekha Didi knows about that.) */
export const kitchenware: Front = (site, sw, z) => {
  const kit = site.props, back = room(kit, sw, z, -sw * 0.05);
  const pan = (x: number, y: number, pz: number, r: number) => kit.tube(r, r * 0.9, r * 0.95, STEEL, { at: [x, y + r * 0.48, pz], ink: 0.8 }, 18).tube(r * 1.08, r * 1.08, 0.025, "#dedbe2", { at: [x, y + r * 0.95, pz], ink: 0.8 }, 18);
  for (const y of [1.12, 1.68]) {
    shelf(kit, sw, back, y, 0.34);
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * (sw / 5.4);
      if (y > 1.5) pan(x, y + 0.02, back + 0.2, 0.17 - (i % 2) * 0.04);
      else if (i === 3) kit.add(new THREE.RingGeometry(0.13, 0.15, 24), CREAM, { at: [x, y + 0.026, back + 0.2], rot: [-Math.PI / 2, 0, 0], ink: 0, glow: 0.5 });
      else {
        // Pressure cookers: a lid, a whistle and a long handle
        kit.tube(0.15, 0.15, 0.2, "#b3b0b8", { at: [x, y + 0.12, back + 0.2] }).ball(0.15, "#b3b0b8", { at: [x, y + 0.22, back + 0.2], scale: [1, 0.35, 1] }).tube(0.02, 0.025, 0.06, DARK, { at: [x, y + 0.29, back + 0.2], ink: 0.5 }, 8).box(0.24, 0.04, 0.05, DARK, { at: [x + 0.24, y + 0.2, back + 0.24], rot: [0, -0.4, 0], ink: 0.6 });
      }
    }
  }
  counter(kit, sw, z, "#5d6466", 0.72);
  // Towers of pots for sale, biggest at the bottom
  for (const [x, n] of [[-0.36, 3], [0.38, 4]]) for (let i = 0, y = 0.75; i < n; i++) {
    const r = 0.21 - i * 0.035;
    pan(sw * x, y, z - 0.24, r);
    y += r * 0.98;
  }
  for (let i = 0; i < 4; i++) kit.tube(0.012, 0.012, 0.34, STEEL, { at: [(i - 1.5) * 0.22, 1.98, z - 0.16], ink: 0.5 }, 6).ball(0.055, STEEL, { at: [(i - 1.5) * 0.22, 1.8, z - 0.16], scale: [1, 0.6, 1], ink: 0.8 });
};

/** A wall of old sets. One of them is still on. */
export const radios: Front = (site, sw, z) => {
  const kit = site.props, back = room(kit, sw, z, sw * 0.22);
  const set = (x: number, y: number, pz: number, w: number, color: string, on = false) => {
    const h = w * 0.62;
    kit.soft(w, h, 0.22, 0.045, color, { at: [x, y + h / 2, pz] }).tube(h * 0.3, h * 0.3, 0.02, "#4b3a45", { at: [x - w * 0.22, y + h * 0.52, pz + 0.115], rot: [Math.PI / 2, 0, 0], ink: 0.7 }, 18);
    kit.box(w * 0.34, h * 0.3, 0.02, on ? "#ffc95e" : "#cfc4b0", { at: [x + w * 0.23, y + h * 0.66, pz + 0.115], glow: on ? 1 : 0, ink: 0.7 });
    for (const s of [-1, 1]) kit.tube(0.03, 0.03, 0.03, CREAM, { at: [x + w * (0.23 + s * 0.1), y + h * 0.26, pz + 0.12], rot: [Math.PI / 2, 0, 0], ink: 0.6 }, 10);
  };
  for (const [row, y] of [1.12, 1.68].entries()) {
    shelf(kit, sw, back, y, 0.3);
    for (let i = 0; i < 4; i++) set((i - 1.5) * (sw / 4.2), y + 0.02, back + 0.19, 0.52 + ((i + row) % 3) * 0.08, ["#8a5a42", "#b9a08c", "#6d5148", "#a3a6a8"][(i + row * 2) % 4]);
  }
  counter(kit, sw, z, "#5d4a4c", 0.8);
  set(-sw * 0.18, 0.83, z - 0.24, 0.82, "#7a4a3c", true);
  // The one being mended
  kit.box(0.5, 0.06, 0.3, "#a3a6a8", { at: [sw * 0.24, 0.87, z - 0.24], ink: 0.7 });
  for (let i = 0; i < 3; i++) kit.tube(0.035, 0.035, 0.1, "#cfc4b0", { at: [sw * 0.24 + (i - 1) * 0.13, 0.95, z - 0.24], ink: 0.7 }, 8);
};

/** Whatever did not sell yesterday, under glass. */
export const bakery: Front = (site, sw, z) => {
  const kit = site.props, back = room(kit, sw, z, 0, "#8a5f4a");
  const bun = (x: number, y: number, pz: number, r: number) => {
    for (const [dx, k] of [[-0.75, 0.55], [0, 1], [0.75, 0.55]]) kit.leaf(r * k, "#d9943f", { at: [x + dx * r, y + r * k * 0.6, pz + (dx ? r * 0.3 : 0)], scale: [0.8, 0.75, 0.9], ink: 0.6 });
  };
  for (const y of [1.3, 1.78]) {
    shelf(kit, sw, back, y, 0.34);
    for (let i = 0; i < 4; i++) kit.soft(0.42, 0.16, 0.2, 0.07, i % 2 ? "#c9803a" : "#dba35c", { at: [(i - 1.5) * (sw / 4.4), y + 0.1, back + 0.2], ink: 0.8 });
  }
  // A case with a glass front: you look in between its frames, on to two trays
  const w = sw - 0.16;
  kit.box(w, 0.42, 0.44, CREAM, { at: [0, 0.24, z - 0.26] }).box(w, 0.05, 0.5, WOOD, { at: [0, 1.12, z - 0.26] }).box(w, 0.6, 0.02, "#7d5648", { at: [0, 0.78, z - 0.46], glow: 0.5, ink: 0 });
  for (const x of [-0.5, -0.17, 0.17, 0.5]) kit.box(0.04, 0.66, 0.04, STEEL, { at: [x * w, 0.78, z - 0.05], ink: 0.7 });
  for (const y of [0.5, 0.82]) {
    kit.box(w - 0.08, 0.025, 0.34, "#e6e2e6", { at: [0, y, z - 0.26], ink: 0.7 });
    for (let i = 0; i < 6; i++) bun((i - 2.5) * (w / 6.3), y + 0.01, z - 0.2, 0.12);
  }
  // One on a plate, on top, for show
  kit.tube(0.2, 0.15, 0.03, "#fffaf0", { at: [w * 0.3, 1.16, z - 0.26] });
  bun(w * 0.3, 1.18, z - 0.26, 0.14);
};

/** Jars of toffee and biscuits behind a curtain of sachets. */
export const biscuits: Front = (site, sw, z) => {
  const kit = site.props, back = room(kit, sw, z, -sw * 0.18);
  for (const y of [1.3, 1.76]) {
    shelf(kit, sw, back, y);
    for (let i = 0; i < 6; i++) kit.box(0.34, 0.24 + (i % 2) * 0.07, 0.16, ["#b9a08c", CREAM, "#8a7f86"][(i + Math.round(y * 2)) % 3], { at: [(i - 2.5) * (sw / 6.4), y + 0.15, back + 0.15], ink: 0.7 });
  }
  counter(kit, sw, z, "#6d5148", 0.84);
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * (sw / 5.3);
    kit.tube(0.16, 0.16, 0.16, ["#c98f4a", "#e2b571", "#9a6236"][i % 3], { at: [x, 0.96, z - 0.24], ink: 0.5 }, 18).tube(0.16, 0.16, 0.16, "#cfd8d4", { at: [x, 1.12, z - 0.24], ink: 0.5 }, 18).tube(0.13, 0.16, 0.07, MAROON, { at: [x, 1.235, z - 0.24] }, 18);
  }
  for (const [i, x] of [-0.45, -0.37, 0.3, 0.38, 0.46].entries()) for (let j = 0; j < 4; j++) kit.box(0.14, 0.15, 0.015, [MUSTARD, CREAM][(i + (i > 1 ? 1 : 0)) % 2], { at: [sw * x, 2.0 - j * 0.165, z - 0.1], ink: 0.6 });
};

/** The shutter stopped partway: whatever is inside shows below it. */
function half(site: Site, sw: number, z: number, from: number, color: string, words: [string, string]) {
  const tall = TOP - from;
  site.props.box(sw, tall, 0.04, color, { at: [0, from + tall / 2, z - 0.06] }).box(sw, 0.07, 0.08, DARK, { at: [0, from + 0.02, z - 0.05] });
  site.sign(sw - 0.02, tall - 0.06, { at: [0, from + tall / 2 + 0.03, z - 0.035] }, (c, cw, ch, f) => {
    sheet(c, cw, ch, tall, color);
    text(c, f, words[0], cw / 2, ch * 0.38, ch * 0.36, MAROON, cw * 0.8);
    text(c, f, words[1], cw / 2, ch * 0.72, ch * 0.17, MAROON, cw * 0.7);
  });
}

/** Two dummies who are already dressed, as far as anyone can tell. */
export const dresses: Front = (site, sw, z) => {
  const kit = site.props;
  room(kit, sw, z);
  half(site, sw, z, 1.2, "#b3aca0", ["ट्रायल रूम", "KNOCK FIRST"]);
  for (const [x, cloth] of [[-sw * 0.24, MUSTARD], [sw * 0.2, "#6d3a4c"]] as const) {
    kit.tube(0.24, 0.24, 0.05, STEEL, { at: [x, 0.09, z - 0.5] }, 20).tube(0.16, 0.34, 0.55, cloth, { at: [x, 1.1, z - 0.5] }, 14);
    for (const s of [-1, 1]) kit.tube(0.07, 0.045, 0.72, "#ecdcc8", { at: [x + s * 0.09, 0.5, z - 0.5] }, 12).soft(0.09, 0.07, 0.2, 0.03, "#ecdcc8", { at: [x + s * 0.09, 0.14, z - 0.44] });
  }
};

/** A painted sunset to stand in front of, when there is a real one outside. */
export const studio: Front = (site, sw, z) => {
  const kit = site.props, back = room(kit, sw, z, sw * 0.3);
  half(site, sw, z, 1.5, "#8f9a9d", ["फोटो 2 मिनट में", "NO SMILING. GOVT. RULE."]);
  site.sign(sw * 0.62, 1.6, { at: [-sw * 0.14, 0.84, back + 0.07], ink: 0.8 }, (c, w, h) => {
    c.fillStyle = "#8fb4b8";
    c.fillRect(0, 0, w, h);
    c.fillStyle = CREAM;
    c.beginPath();
    c.arc(w * 0.5, h * 0.72, h * 0.2, Math.PI, 0);
    c.fill();
    c.fillStyle = "#5f7f86";
    c.beginPath();
    c.moveTo(0, h);
    for (const [x, y] of [[0, 0.75], [0.2, 0.55], [0.38, 0.74], [0.62, 0.72], [0.82, 0.5], [1, 0.72], [1, 1]]) c.lineTo(w * x, h * y);
    c.fill();
  });
  const x = sw * 0.26, top = 1.05;
  for (let i = 0; i < 3; i++) kit.line([[x, top, z - 0.42], [x + Math.cos(i * 2.1 + 0.5) * 0.3, 0.06, z - 0.42 + Math.sin(i * 2.1 + 0.5) * 0.26]], 0.022, WOOD, {}, 1);
  kit.soft(0.34, 0.26, 0.2, 0.03, DARK, { at: [x, top + 0.14, z - 0.42] }).tube(0.08, 0.09, 0.14, "#5b5661", { at: [x - 0.02, top + 0.14, z - 0.58], rot: [Math.PI / 2, 0, 0] }, 14).box(0.3, 0.1, 0.02, MUSTARD, { at: [x, top + 0.2, z - 0.31], ink: 0.6 });
};

/** Everybody's time comes. These cannot agree on when. */
export const clocks: Front = (site, sw, z) => {
  const kit = site.props, back = room(kit, sw, z, -sw * 0.2);
  half(site, sw, z, 1.72, "#a3a6a8", ["खुल रहा है", "ANY MINUTE NOW"]);
  const face = (x: number, y: number, r: number, hour: number, minute: number, rim: string) => {
    kit.tube(r, r, 0.08, rim, { at: [x, y, back + 0.09], rot: [Math.PI / 2, 0, 0] }, 24).tube(r * 0.82, r * 0.82, 0.02, "#fffaf0", { at: [x, y, back + 0.135], rot: [Math.PI / 2, 0, 0], ink: 0.7 }, 24);
    for (const [long, turn, thick] of [[r * 0.42, (hour + minute / 60) / 12, 0.03], [r * 0.64, minute / 60, 0.02]]) kit.add(new THREE.BoxGeometry(thick, long, 0.01).translate(0, long / 2, 0).rotateZ(-turn * Math.PI * 2), DARK, { at: [x, y, back + 0.155], ink: 0 });
  };
  for (const [x, y, r, h, m, rim] of [[-0.36, 1.32, 0.25, 10, 10, WOOD], [-0.12, 1.4, 0.18, 4, 35, DARK], [0.12, 1.28, 0.28, 7, 50, MAROON], [0.37, 1.38, 0.21, 1, 5, WOOD], [-0.26, 0.98, 0.14, 9, 25, STEEL]] as const) face(sw * x, y, r, h, m, rim);
  counter(kit, sw, z, "#5d4a4c", 0.8);
  for (let i = 0; i < 4; i++) kit.tube(0.075, 0.075, 0.05, i % 2 ? MUSTARD : STEEL, { at: [(i - 1.5) * 0.3, 0.92, z - 0.2], rot: [Math.PI / 2, 0, 0] }, 16).tube(0.055, 0.055, 0.02, "#fffaf0", { at: [(i - 1.5) * 0.3, 0.92, z - 0.165], rot: [Math.PI / 2, 0, 0], ink: 0.4 }, 14);
};
