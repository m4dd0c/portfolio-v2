import { home } from "./districts";
import * as front from "./fronts";
import type { Vec3 } from "./kit";
import { bench, BLUE, CREAM, DARK, lampPost, type House, MUSTARD, RED, STEEL, WOOD } from "./parts";
import { HALF } from "./planet";
import { text } from "./signs";
import type { Site } from "./site";
import { benchSign, jeweller } from "./wordplay";
import { charpai, cycle, dog, garland, laundry, rangoli, sacks, schoolChart, slippers, tap, thela } from "./street";

const LOUD = "#eeb033", IRON = "#4f6a68", STONE = "#c9beb0", STEP = "#b8ada0";

/** The side of the market that stands above the road: where it starts and ends, its edge, and how high. */
const PLINTH = { from: 2.3, to: 17.55, edge: -3.3, height: 0.75 };

/** One shop: number, middle, width, height, where its front stands, what it is called, and what is different about it. */
type Shop = [number, number, number, number, number, string, Partial<House>];

/** The north side. No two neighbours stand on the same line, and the gaps that leaves are for steps, plants and people. */
const NORTH: Shop[] = [
  [0, -15.2, 4.55, 5.0, -4.6, "कल पक्का TAILORS", { front: front.dresses, awning: undefined }],
  [1, -10.15, 5.45, 6.2, -4, "कैसेट घर", { front: front.cassettes, awning: LOUD }],
  [3, -4.85, 5.05, 4.6, -4.9, "छुट्टे की टॉफ़ी STORE", { front: front.biscuits, board: undefined, awning: undefined }],
  // These three are up on the plinth
  [4, 4.85, 5.0, 5.8, -4.8, "हमेशा खुला STORE", { awning: undefined, board: [LOUD, "#4a2636"], words: ["बंद है", "BACK IN 5 MINUTES (SINCE MONDAY)"] }],
  [7, 10.1, 5.4, 4.4, -5.3, "कल की ताज़ी BAKERY", { front: front.bakery, awning: LOUD }],
  [2, 15.15, 4.6, 5.6, -4.7, "अपना टाइम आएगा", { front: front.clocks }],
];
const SOUTH: Shop[] = [
  [3, -15.2, 4.55, 6.2, 4.4, "हँसना मना है STUDIO", { front: front.studio }],
  [7, -10.1, 5.55, 4.6, 5, "चलेगी, भाई GARAGE", { front: front.garage, awning: undefined }],
  [6, -4.8, 4.95, 5.4, 4, "स्वादानुसार मसाले", { front: front.spices, board: undefined, awning: LOUD }],
  [5, 4.75, 4.8, 6.4, 4.3, "तीन सीटी बर्तन भंडार", { front: front.kitchenware }],
  [8, 9.95, 5.5, 4.6, 4, "पढ़ो लिखो IAS बनो", { words: ["टॉपर: मालिक का बेटा", "98% ATTENDANCE. 2% SELECTION."] }],
  [4, 15.15, 4.75, 5.8, 4.7, "दो थप्पड़ RADIO REPAIR", { front: front.radios, awning: LOUD }],
];
const DEPTH = 4.9;

/** Steps going up towards -z, the lowest at `z`. */
function steps(site: Site, x: number, z: number, w: number, count: number, rise: number, run: number, y = 0) {
  for (let i = 0; i < count; i++) {
    const h = rise * (i + 1);
    site.props.box(w, h, run + 0.02, i % 2 ? STONE : STEP, { at: [x, y + h / 2, z - run * (i + 0.5)], ink: 0.9 });
    site.block(x, z - run * (i + 0.5), w, run + 0.02, y + h);
  }
}

/** Three shops above the road, on a stone plinth with a stair at each end and one in the middle. */
function plinth(site: Site) {
  const { props } = site, { from, to, edge, height } = PLINTH;
  const w = to - from, x = (from + to) / 2, back = -10.2, d = edge - back;
  props.box(w, height, d, STONE, { at: [x, height / 2, (edge + back) / 2] }).box(w + 0.1, 0.1, d + 0.12, CREAM, { at: [x, height - 0.045, (edge + back) / 2 + 0.03] });
  site.block(x, (edge + back) / 2, w, d, height);
  for (const at of [7.55, 14.4]) steps(site, at, edge + 0.86, 1.9, 3, height / 3, 0.29);
  site.clear.push([x, edge + 0.3, w, 1.6]);
}

/**
 * What the neighbours built so nobody has to cross the road: planks on an iron frame, level with the balconies,
 * and a stair down into the gully at either end.
 */
export const WALKWAY = { x: -1.62, top: 3.6, reach: 4.7, width: 1.15 };
function walkway(site: Site) {
  const { props } = site, { x, top, reach, width } = WALKWAY;
  const RUN = 0.29, COUNT = 15, rise = top / COUNT, foot = reach + RUN * COUNT;
  const planks = 26, step = (reach * 2) / planks;
  for (let i = 0; i < planks; i++) props.box(width, 0.06, step - 0.025, i % 3 ? WOOD : "#a86a44", { at: [x, top - 0.03, -reach + step * (i + 0.5)], ink: 0.5 });
  for (const s of [-1, 1]) {
    props.box(0.09, 0.22, reach * 2, IRON, { at: [x + s * (width / 2 + 0.02), top - 0.17, 0] });
    // Rails: posts with a bar along the top and one halfway
    for (const y of [0.5, 0.95]) props.box(0.045, 0.045, reach * 2, IRON, { at: [x + s * (width / 2 + 0.02), top + y, 0] });
    for (let i = 0; i <= 8; i++) props.box(0.045, 0.95, 0.045, IRON, { at: [x + s * (width / 2 + 0.02), top + 0.47, -reach + (i / 8) * reach * 2], ink: 0.8 });
    site.block(x + s * (width / 2 + 0.04), 0, 0.08, reach * 2, top + 0.95, 0, top - 0.25);
  }
  site.block(x, 0, width, reach * 2, top, 0, top - 0.28);
  for (const e of [-1, 1]) {
    // Legs, standing back from the road
    for (const s of [-1, 1]) {
      props.box(0.12, top - 0.2, 0.12, IRON, { at: [x + s * (width / 2 + 0.02), (top - 0.2) / 2, e * 3.35] });
      props.line([[x + s * (width / 2 + 0.02), 2.7, e * 3.35], [x + s * (width / 2 + 0.02), top - 0.2, e * 2.5]], 0.035, IRON, {}, 1);
      site.block(x + s * (width / 2 + 0.02), e * 3.35, 0.14, 0.14, top);
    }
    for (let i = 0; i < COUNT; i++) {
      const y = rise * (i + 1), z = e * (foot - RUN * (i + 0.5));
      props.box(width - 0.06, 0.05, RUN + 0.03, WOOD, { at: [x, y - 0.025, z], ink: 0.8 });
      // Solid down to the ground wherever a head would hit it, jumping or not
      site.block(x, z, width, RUN + 0.02, y, 0, y > 3.4 ? y - 0.3 : 0);
    }
    for (const s of [-1, 1]) {
      const side = x + s * (width / 2 + 0.02);
      props.line([[side, 0.05, e * foot], [side, top - 0.15, e * reach]], 0.06, IRON, {}, 1);
      props.line([[side, rise + 0.9, e * (foot - RUN / 2)], [side, top + 0.95, e * reach]], 0.03, IRON, {}, 1);
      for (let i = 0; i < 5; i++) {
        const t = (i + 0.3) / 5;
        props.box(0.04, 0.92, 0.04, IRON, { at: [side, rise + t * (top - rise) + 0.42, e * (foot - RUN / 2 - t * (foot - reach - RUN / 2))], ink: 0.8 });
      }
      for (let i = 0; i < COUNT; i++) site.block(side + s * 0.02, e * (foot - RUN * (i + 0.5)), 0.06, RUN + 0.02, rise * (i + 1) + 0.9, 0, rise * (i + 1) > 3.4 ? rise * (i + 1) - 0.3 : 0);
    }
  }
  // A few shirts over the rail, and bulbs underneath for the evening
  for (const [z, h, color] of [[-1.5, 0.62, CREAM], [-0.9, 0.5, LOUD], [1.5, 0.66, "#b7bcc0"]] as const) props.box(0.03, h, 0.46, color, { at: [x - width / 2 - 0.07, top + 0.95 - h / 2, z], ink: 0.8 });
  const bulbs = 9;
  props.wire([x - width / 2 - 0.1, top - 0.24, -3.3], [x - width / 2 - 0.1, top - 0.24, 3.3], 0.3);
  for (let i = 1; i < bulbs; i++) {
    const t = i / bulbs;
    props.leaf(0.055, "#ffe3a0", { at: [x - width / 2 - 0.1, top - 0.31 - 0.3 * (1 - (2 * t - 1) ** 2), -3.3 + 6.6 * t], glow: 1, ink: 0.4 });
  }
}

/** Right on the border with the tapri, so it shows above the bend in the road from both sides. */
export const TALKIES = { x: -18.7, z: 4.45, size: 2.3 };
/** The old picture house's tower. The hall is long gone, and nobody has told the tower. */
function talkies(site: Site, x: number, z: number) {
  const { props, walls } = site;
  site.group(x, z, 0, () => {
    const w = TALKIES.size, h = 10.6;
    walls.box(w, h, w, CREAM, { at: [0, h / 2, 0] });
    props.box(w + 0.3, 0.5, w + 0.3, "#7d2f3a", { at: [0, 0.25, 0] });
    for (const y of [6.1, h]) props.box(w + 0.34, 0.2, w + 0.34, "#7d2f3a", { at: [0, y, 0] });
    // Stepped crown with a star on a pole
    props.box(w * 0.72, 0.6, w * 0.72, CREAM, { at: [0, h + 0.4, 0] }).box(w * 0.42, 0.55, w * 0.42, "#7d2f3a", { at: [0, h + 0.95, 0] }).tube(0.03, 0.04, 0.9, DARK, { at: [0, h + 1.6, 0] });
    const star = Array.from({ length: 10 }, (_, i): [number, number] => {
      const a = (i / 10) * Math.PI * 2, r = i % 2 ? 0.2 : 0.46;
      return [Math.sin(a) * r, Math.cos(a) * r];
    });
    props.cut(star, 0.12, LOUD, { at: [0, h + 2.1, 0] });
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2, s = Math.sin(a), c = Math.cos(a);
      const at = (px: number, py: number, out: number): Vec3 => [px * c + out * s, py, -px * s + out * c];
      // Fins either side of the name, which runs down the wall
      for (const e of [-1, 1]) props.box(0.16, 4.1, 0.22, "#7d2f3a", { at: at(e * 0.92, 8.3, w / 2 + 0.06), rot: [0, a, 0] });
      site.sign(1.2, 4.0, { at: at(0, 8.3, w / 2 + 0.02), rot: [0, a, 0] }, (ctx, cw, ch, f) => {
        ctx.fillStyle = LOUD;
        ctx.fillRect(0, 0, cw, ch);
        ["टॉ", "की", "ज़"].forEach((part, j) => text(ctx, f, part, cw / 2, ch * (0.2 + j * 0.3), cw * 0.62, "#4a2636", cw * 0.86));
      });
      for (const y of [2.4, 4.4]) props.box(0.8, 1.2, 0.06, "#4b3a55", { at: at(0, y, w / 2 + 0.01), rot: [0, a, 0] });
    }
    site.block(0, 0, w, w, h);
  });
}

/** Shop street with a tight gully crossing it. Later, each shutter can open onto a project. */
export function buildBazaar(site: Site) {
  const { props } = site;
  plinth(site);
  for (const [n, x, w, h, z, name, more] of NORTH) home(site, n, x, z - (more.d ?? DEPTH) / 2, 0, w, more.d ?? DEPTH, h, name, x > 0 ? PLINTH.height : 0, { bare: true, ...clean(more) });
  for (const [n, x, w, h, z, name, more] of SOUTH) home(site, n, x, z + (more.d ?? DEPTH) / 2, Math.PI, w, more.d ?? DEPTH, h, name, 0, { bare: true, ...clean(more) });

  // The gully: houses lean in on both sides
  [-1, 1].forEach((s, i) => {
    [-1, 1].forEach((e, j) => {
      if (s < 0 && e > 0) jeweller(site, 12, -4.4, 13, Math.PI / 2, 5.4, 4.5, 6.8);
      else home(site, 11 + i * 2 + j, s * 4.4, e * 13, -s * (Math.PI / 2), 5.4, 4.5, 5.6 + ((i + j) % 2) * 1.2, ["शान्ति LIBRARY", undefined, undefined, "शर्मा & SONS"][i * 2 + j], 0, { bare: true, words: s < 0 ? ["कृपया शान्ति रखें", "YES, CHHOTU. YOU."] : ["SONS CANADA में हैं", "ASK FOR SHARMA JI"] });
      home(site, 15 + i * 2 + j, s * 10.6, e * 12.7, e > 0 ? Math.PI : 0, 5.6, 5, 5 + ((i * 2 + j) % 3), undefined, 0, { rear: e > 0 });
    });
    laundry(site, -2.1, s * 14.2, 2.1, s * 14.4, 4.6, i * 3);
  });
  lampPost(site, 18, 3.6, Math.PI / 2);
  walkway(site);
  talkies(site, TALKIES.x, TALKIES.z);

  // One group for each shopfront that has room for it, and nothing in front of a sign
  sacks(site, -6.5, 3.6, Math.PI);
  bench(site, -12.0, 4.55, Math.PI);
  thela(site, 1.25, -5.4, -Math.PI / 2, "flowers");
  site.group(12.6, -4.05, 0, () => dog(site, 0, 0, 0.3), PLINTH.height);
  tap(site, 11.4, PLINTH.edge, 0);
  slippers(site, -1.8, 14.1, Math.PI / 2);
  cycle(site, 1.7, 11.9, Math.PI / 2, "#5f7f93");
  rangoli(site, 0.75, -8.4, 0.75);
  charpai(site, 1.4, 8.2, Math.PI / 2);
  // On the wall of the exam-book shop, where it belongs
  site.group(7.58, 3.99, Math.PI, () => schoolChart(site), 1.55);
  // The cypher circle, at the far end of the gully
  for (const [r, color, y] of [[1.5, MUSTARD, 0.045], [1.22, "#7a3b6b", 0.062]] as const) props.tube(r, r, 0.02, color, { at: [0, y, -12.6], ink: 0.5 }, 40);
  // Two radios on opposite sides. For Biggie and 2Pac.
  for (const [x, turn, color] of [[-1.3, 0.5, RED], [1.3, -0.5, BLUE]] as const) {
    site.group(x, -14.2, turn, () => {
      props.box(0.9, 0.4, 0.5, WOOD, { at: [0, 0.2, 0] }).soft(0.95, 0.5, 0.26, 0.05, color, { at: [0, 0.66, 0] });
      for (const s of [-1, 1]) props.tube(0.17, 0.17, 0.04, DARK, { at: [s * 0.28, 0.64, 0.14], rot: [Math.PI / 2, 0, 0] }).tube(0.07, 0.07, 0.05, STEEL, { at: [s * 0.28, 0.64, 0.15], rot: [Math.PI / 2, 0, 0] });
      props.box(0.2, 0.1, 0.03, CREAM, { at: [0, 0.76, 0.14] }).line([[-0.35, 0.9, 0], [-0.3, 1.05, 0], [0.3, 1.05, 0], [0.35, 0.9, 0]], 0.02, STEEL);
      site.block(0, 0, 0.95, 0.5, 0.95);
    });
  }
  // At one end somewhere to sit; the other carries on to the sea
  bench(site, 0, -15.4, Math.PI);
  benchSign(site, 1.3, -15.4, 0);
  bench(site, 1.9, 16.7, -Math.PI / 2);
  garland(site, [-0.8, 3.2, 9.05], [2.1, 3.2, 9.05], 3);
  site.clear.push([0, 0, HALF * 2, 11.4]);
}

/** Drops the entries that are there only to say "leave this as it was"; an awning set to nothing still means none. */
const clean = (more: Partial<House>) => Object.fromEntries(Object.entries(more).filter(([key, value]) => value !== undefined || key === "awning"));
