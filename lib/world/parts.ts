import { WALL_POSTERS } from "./posters";
import * as THREE from "three";
import { shut, type Front } from "./fronts";
import { creeper, pot } from "./green";
import { type Kit, newId } from "./kit";
import type { Site } from "./site";
import { text } from "./signs";
import { back, wallGroup } from "./walls";

/** Reusable pieces of neighbourhood. */
export const CREAM = "#f6e3c0", WOOD = "#9a5f3c", DARK = "#3f2c3c", MAROON = "#8e2f3b", TEAL = "#5fa39a", TEAL_DARK = "#2f6b68";
export const MUSTARD = "#f2b632", RED = "#c8453c", BLUE = "#3d78a8", STEEL = "#c9c6cf", BRICK = "#c4704f", GREEN = "#5f8f4e";

export type House = {
  w: number; d: number; h: number; color: string;
  /** Window frames, skirting and railings. */
  accent?: string;
  /** What the sign says. A house without one gets a front door. */
  shop?: string;
  /** The sign: board and letters. */
  board?: [string, string];
  /** What is behind the shutter. Without it the shop is shut for the day. */
  front?: Front;
  shutter?: string;
  /** What is painted on the shutter while it is down: big line, small line. */
  words?: readonly [string, string];
  awning?: string; door?: string; tank?: boolean; cloth?: string[];
  /** Leave the pavement in front clear, for whoever places something there by hand. */
  bare?: boolean;
  /** A stair up the back, instead of washing. */
  rear?: boolean;
};

/** Hand-painted on side walls: big line, small line, wall colour, letter colour. There is one for every wall that has room, so none is seen twice; the third is next to the cypher. */
const NOTICES = [
  ["25 दिन में पैसा डबल", "NO REFUNDS. ASK RAJU.", "#d9cdb8", DARK],
  ["अंग्रेज़ी 7 दिन में", "DAY 1: GOOD MORNING. DAY 8: SORRY.", "#5d6b6b", CREAM],
  ["गली CYPHER, शाम 7 बजे", "PURPLE CIRCLE. MC CHHOTU, DJ RAFI CHACHA + YOU?", MAROON, CREAM],
  ["यहाँ पोस्टर लगाना मना है", "BY ORDER. SEE POSTER.", CREAM, MAROON],
  ["ढोल, ताशा, बैंड", "WEDDINGS. VICTORIES. EXAM RESULTS.", "#d9cdb8", MAROON],
  ["यहाँ कूड़ा न फेंकें", "SHARMA JI, THIS MEANS YOU", "#5d6b6b", CREAM],
  ["यह प्लॉट बिकाऊ नहीं है", "STOP ASKING. IT IS A WALL.", CREAM, "#4c5f78"],
  ["बाबूराव का कमरा", "TO LET. CAT INCLUDED. RENT DO!", CREAM, "#4c5f78"],
  ["छत किराए पर", "SUNSET INCLUDED, ALL DAY", "#5d6b6b", CREAM],
  ["फ़्री होम डिलीवरी", "WITHIN FOUR HOUSES", "#d9cdb8", DARK],
] as const;

/** Shop signs, awnings and shutters hang at the same heights in every street. */
export const OPENING = { share: 0.72, top: 2.36, depth: 1.05 };

/** A house facing +z in its own space. With `shop` it gets a sign and a shopfront. */
export function house(site: Site, x: number, z: number, turn: number, o: House, y = 0) {
  const { w, d, h, color, accent = TEAL_DARK, cloth = [RED, CREAM, BLUE, MUSTARD] } = o;
  const [boardColor, letters] = o.board ?? [accent, CREAM];
  site.group(x, z, turn, () => {
    const { props, walls } = site;
    const front = d / 2, sw = w * OPENING.share, id = newId();
    if (o.shop && o.front) {
      // The wall is built round the opening, all in one ID so no line shows where the pieces meet.
      const { top, depth } = OPENING, pier = (w - sw) / 2;
      walls.box(w, h, d - depth, color, { at: [0, h / 2, -depth / 2], id }).box(w, h - top, depth, color, { at: [0, (h + top) / 2, front - depth / 2], id });
      for (const s of [-1, 1]) walls.box(pier, top, depth, color, { at: [s * (w - pier) / 2, top / 2, front - depth / 2], id });
    } else walls.box(w, h, d, color, { at: [0, h / 2, 0], id });
    props.box(w + 0.25, 0.16, d + 0.25, CREAM, { at: [0, h + 0.05, 0] });
    site.block(0, 0, w, d, h + 0.1);
    // Numbers that look random and never change, so rows are mixed but stay put.
    const hash = Math.round(Math.abs(x * 5 + z * 11));
    if (o.shop) {
      if (o.front) {
        for (const s of [-1, 1]) props.box((w - sw) / 2, 0.4, 0.06, accent, { at: [s * (w + sw) / 4, 0.2, front + 0.02] });
        o.front(site, sw, front);
      } else {
        props.box(w, 0.4, 0.06, accent, { at: [0, 0.2, front + 0.02] });
        shut(site, sw, front, o.shutter ?? "#a3a6a8", hash, o.words);
      }
      const name = o.shop;
      site.sign(w * 0.86, 0.66, { at: [0, 2.86, front + 0.16], ink: 1 }, (c, cw, ch, f) => {
        c.fillStyle = boardColor;
        c.fillRect(0, 0, cw, ch);
        c.strokeStyle = letters;
        c.lineWidth = ch * 0.035;
        c.strokeRect(ch * 0.09, ch * 0.09, cw - ch * 0.18, ch * 0.82);
        text(c, f, name, cw / 2, ch * 0.54, ch * 0.58, letters, cw * 0.86);
      });
      props.box(w * 0.86, 0.66, 0.12, boardColor, { at: [0, 2.86, front + 0.08] });
      if (o.awning) props.box(w * 0.86, 0.05, 0.9, o.awning, { at: [0, 2.44, front + 0.45], rot: [0.28, 0, 0] });
      // The camera ducks under awnings, or stays above them.
      if (o.awning) site.overhead.push(...site.upstairs(0, front + 0.45, w * 0.86, 0.95, 2.75, 2.15));
    } else {
      props.box(w, 0.4, 0.06, accent, { at: [0, 0.2, front + 0.02] });
      props.box(1.15, 2.12, 0.07, CREAM, { at: [-w * 0.22, 1.06, front + 0.02] }).box(0.95, 2.0, 0.08, o.door ?? accent, { at: [-w * 0.22, 1.0, front + 0.05] }).ball(0.04, DARK, { at: [-w * 0.22 + 0.36, 1.02, front + 0.11] });
      windowSet(props, w * 0.2, 1.6, front, accent, hash % 2 === 0);
    }
    for (let y = 4.4; y < h - 0.6; y += 2.7) {
      const n = Math.max(1, Math.floor(w / 2.4));
      for (let i = 0; i < n; i++) windowSet(props, (i - (n - 1) / 2) * 2.1, y, front, accent, (i + Math.round(y + x)) % 3 === 0);
    }
    // Side walls: a window upstairs, and below it one neat group of things, or nothing at all.
    for (const s of [-1, 1]) {
      const side = s * (w / 2 + 0.02);
      for (let y = 4.4; y < h - 0.6; y += 2.7) {
        const lit = (hash + s) % 4 === 0;
        props.box(0.08, 1.1, 0.95, accent, { at: [side, y, -d * 0.12] }).box(0.04, 0.9, 0.75, lit ? "#ffd27a" : "#4b3a55", { at: [side + s * 0.04, y, -d * 0.12], glow: lit ? 0.85 : 0 }).box(0.3, 0.07, 1.15, CREAM, { at: [side + s * 0.12, y + 0.66, -d * 0.12] });
      }
      const kind = (hash + (s > 0 ? 3 : 0)) % 6, turned: [number, number, number] = [0, (s * Math.PI) / 2, 0];
      if (kind === 0) {
        const [top, bottom, paper, inkColor] = NOTICES[site.pasted.notices++ % NOTICES.length];
        site.sign(d * 0.6, 1.1, { at: [side + s * 0.03, 1.75, d * 0.06], rot: turned }, (c, cw, ch, f) => {
          c.fillStyle = paper;
          c.fillRect(0, 0, cw, ch);
          text(c, f, top, cw / 2, ch * 0.36, ch * 0.42, inkColor, cw * 0.9);
          text(c, f, bottom, cw / 2, ch * 0.76, ch * 0.24, inkColor, cw * 0.88);
        });
      } else if (kind === 3) {
        for (const i of [0, 1]) site.poster(WALL_POSTERS[site.pasted.posters++ % WALL_POSTERS.length], 0.86, { at: [side + s * 0.02, 1.62, d * 0.06 + (i - 0.5) * 0.74], rot: turned });
      } else if (kind !== 5) site.group(side - s * 0.02, d * 0.06, turned[1], () => wallGroup(site, kind, hash));
    }
    back(site, o, hash);
    // First-floor balcony with someone's washing on it.
    if (h > 5.2) {
      const bw = w * 0.86;
      props.box(bw, 0.12, 0.9, CREAM, { at: [0, 3.55, front + 0.45] }).box(bw, 0.06, 0.07, accent, { at: [0, 4.3, front + 0.86] });
      const bars = Math.floor(bw / 0.42);
      for (let i = 0; i <= bars; i++) props.box(0.035, 0.7, 0.035, accent, { at: [-bw / 2 + (i * bw) / bars, 3.95, front + 0.86], ink: 0.6 });
      const at = ((hash % 3) - 1) * bw * 0.24;
      for (const i of [0, 1]) props.box(0.6, 0.6 + i * 0.1, 0.05, cloth[(hash + i) % cloth.length], { at: [at + (i - 0.5) * 0.7, 4.02 - i * 0.05, front + 0.92], ink: 0.8 });
      site.overhead.push(...site.upstairs(0, front + 0.45, bw, 0.9, 4.4, 3.45));
    }
    // Something green, on one side only and never over a sign.
    if (!o.bare) {
      const s = hash % 2 ? 1 : -1;
      if (o.shop) {
        if (hash % 3) for (const i of [0, 1]) pot(props, s * (w / 2 - 0.2 - i * 0.36), 0, front + 0.26, 1 + i * 0.2, hash + i);
      } else if (hash % 3 === 0) creeper(props, s * (w / 2 - 0.12), front + 0.14, h * (0.5 + (hash % 4) * 0.1), hash);
      else for (const i of [0, 1]) pot(props, -w * 0.22 + s * 0.85, 0, front + 0.28 + i * 0.4, 1 + i * 0.2, hash + i);
    }
    // One thing lives on the roof.
    const roof = Math.round(Math.abs(x * 7 + z * 3)) % 4;
    if (roof === 0) {
      props.tube(0.03, 0.03, 0.5, DARK, { at: [-w * 0.3, h + 0.35, 0] }).add(new THREE.SphereGeometry(0.36, 16, 8, 0, Math.PI * 2, 0, 0.9), CREAM, { at: [-w * 0.3, h + 0.6, -0.1], rot: [1.1, 0, 0.3] });
    } else if (roof === 1) {
      for (const s of [-1, 1]) props.tube(0.025, 0.025, 1.3, WOOD, { at: [s * w * 0.36, h + 0.7, 0] }, 8);
      [0, 1, 2].forEach((i) => props.box(w * 0.17, 0.6 + (i % 2) * 0.2, 0.03, cloth[(hash + i + 1) % cloth.length], { at: [(i - 1) * w * 0.22, h + 0.92 - (i % 2) * 0.1, 0], ink: 0.8 }));
    } else if (roof === 2) {
      props.box(w * 0.35, 1.5, d * 0.4, color, { at: [-w * 0.25, h + 0.8, -d * 0.2] }).box(0.5, 1.1, 0.05, accent, { at: [-w * 0.25, h + 0.65, 0.02] });
    } else for (const i of [-1, 0, 1]) pot(props, i * w * 0.2, h + 0.12, front - 0.3, 1.3, hash + i + 1);
    if (o.tank) props.tube(0.5, 0.5, 0.95, "#4a3f56", { at: [w * 0.2, h + 0.6, 0] }).tube(0.2, 0.5, 0.18, "#4a3f56", { at: [w * 0.2, h + 1.16, 0] });
  }, y);
}

function windowSet(kit: Kit, x: number, y: number, z: number, frame: string, lit: boolean) {
  kit.box(0.95, 1.1, 0.08, frame, { at: [x, y, z + 0.02] });
  kit.box(0.75, 0.9, 0.04, lit ? "#ffd27a" : "#4b3a55", { at: [x, y, z + 0.06], glow: lit ? 0.85 : 0 });
  for (const dx of [-0.19, 0, 0.19]) kit.box(0.025, 0.9, 0.03, DARK, { at: [x + dx, y, z + 0.09], ink: 0 });
  kit.box(1.15, 0.07, 0.3, CREAM, { at: [x, y + 0.66, z + 0.12] });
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
