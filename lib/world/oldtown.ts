import * as THREE from "three";
import { home } from "./districts";
import { avenue, flowerBed, pot } from "./green";
import { Kit, type Vec3 } from "./kit";
import { toon } from "./materials";
import { BLUE, CREAM, DARK, lampPost, MAROON, MUSTARD, RED, STEEL, TEAL, TEAL_DARK, WOOD } from "./parts";
import { hang } from "./power";
import { slabMaterial } from "./road";
import { text } from "./signs";
import type { Site } from "./site";
import { dogSign, noChange, salon } from "./wordplay";
import { taxi } from "./taxi";
import { bus, chalkStumps, charpai, clockTower, cycle, dog, garland, laundry, phoneBooth, rangoli, rose, spilled, thela } from "./street";

const CLAY = "#b9603a", DARK_CLAY = "#9a4a30";
/** The raised side of the square. */
export const TERRACE = 1.75;

/** Clay vessels: [radius, height] from the bottom up. */
const VESSELS: [number, number][][] = [
  [[0.09, 0], [0.2, 0.1], [0.22, 0.22], [0.1, 0.36], [0.13, 0.42]],
  [[0.08, 0], [0.13, 0.12], [0.15, 0.34], [0.06, 0.5], [0.09, 0.6]],
  [[0.12, 0], [0.25, 0.14], [0.2, 0.3], [0.21, 0.34]],
  [[0.07, 0], [0.1, 0.18], [0.05, 0.42], [0.08, 0.5]],
];
function vessel(kit: Kit, x: number, y: number, z: number, n: number, size = 1) {
  const color = [CLAY, "#c97a4c", DARK_CLAY, "#d9a07a", CREAM][n % 5];
  kit.turned(VESSELS[n % 4], color, { at: [x, y, z], scale: size });
  if (n % 3 === 0) kit.ring(0.19, 0.012, CREAM, { at: [x, y + 0.18 * size, z], rot: [Math.PI / 2, 0, 0], scale: size, ink: 0 });
}

/** A tall concrete pole with cross-arms, as in every old square. Returns where wire `i` of 4 leaves the upper or lower arm. */
function pole(site: Site, x: number, z: number, h: number, lean: number) {
  site.group(x, z, lean, () => {
    const k = site.props;
    k.tube(0.1, 0.17, h, "#a8949c", { at: [0, h / 2, 0] }, 10);
    for (const y of [h - 0.5, h - 1.2]) {
      k.box(1.7, 0.1, 0.1, "#6b5a68", { at: [0, y, 0] });
      for (const e of [-0.75, -0.35, 0.35, 0.75]) k.tube(0.05, 0.05, 0.16, CREAM, { at: [e, y + 0.13, 0] }, 8);
    }
    k.tube(0.26, 0.26, 0.7, "#8f8a92", { at: [0.42, h - 2.1, 0] }).box(0.36, 0.5, 0.22, "#5fa39a", { at: [0, 1.7, 0.2] });
    site.block(0, 0, 0.36, 0.36, h);
  });
  return (i: number, lower = false): Vec3 => {
    const e = [-0.75, -0.35, 0.35, 0.75][i];
    return [x + Math.cos(lean) * e, h - (lower ? 1.2 : 0.5) + 0.2, z - Math.sin(lean) * e];
  };
}

/** The main square: paving ringed by tall old houses, a raised terrace, and women running most of it. */
export function buildOldTown(site: Site) {
  const { props, walls } = site;
  const slabs = slabMaterial();
  site.ground(0, 7.7, 19.6, 11, "#d8c0a6", slabs);
  site.clear.push([0, 7.7, 21, 12]);

  // Houses shoulder to shoulder round three sides
  home(site, 3, -7.7, 14.6, Math.PI, 5.1, 4, 7.4, "अतिथि कब जाओगे LODGE", 0, { words: ["CHECK-OUT 11 बजे", "ग्यारह। ELEVEN. 11."] });
  home(site, 1, -2.55, 14.6, Math.PI, 5.1, 4, 5.8, "मुफ़्त सलाह केंद्र", 0, { words: ["किसी ने माँगी नहीं", "OPEN ANYWAY"] });
  home(site, 6, 2.6, 14.6, Math.PI, 5.1, 4, 8.6);
  salon(site, 8, 7.75, 14.6, Math.PI, 5.1, 4, 6.4);
  home(site, 7, -12.5, 6.7, Math.PI / 2, 4.9, 4.3, 6.2, "फ्लावर नहीं, फायर");
  home(site, 2, -12.5, 11.7, Math.PI / 2, 4.9, 4.3, 8);
  home(site, 5, 12.5, 6.7, -Math.PI / 2, 4.9, 4.3, 7.6, "खाना खाके जाना");
  home(site, 0, 12.5, 11.7, -Math.PI / 2, 4.9, 4.3, 5.6, "टाटा बाय बाय TRAVELS");
  // The water tank everyone steers by
  site.group(3.6, 14.8, 0, () => {
    for (const a of [-1, 1]) for (const b of [-1, 1]) props.box(0.12, 1.6, 0.12, DARK, { at: [a * 0.7, 9.4, b * 0.7] });
    props.tube(1.15, 1.15, 1.9, "#8fa3a0", { at: [0, 11.1, 0] }, 22).tube(0.2, 1.2, 0.35, "#7a8f8c", { at: [0, 12.2, 0] }, 22).ring(1.16, 0.04, STEEL, { at: [0, 10.7, 0], rot: [Math.PI / 2, 0, 0] });
  });

  // The terrace across the road, with a stair up to it
  walls.box(16, TERRACE, 8.2, "#dcb8a0", { at: [0, TERRACE / 2, -11.3] });
  props.box(16.2, 0.12, 8.4, CREAM, { at: [0, TERRACE - 0.05, -11.3] });
  site.block(0, -11.3, 16.2, 8.4, TERRACE + 0.01);
  for (let i = 0; i < 6; i++) {
    const h = 0.25 * (i + 1), z = -5.05 - i * 0.34;
    props.box(2.8, h, 0.36, i % 2 ? "#d8b494" : "#c9a08f", { at: [2.4, h / 2, z] });
    site.block(2.4, z, 2.8, 0.36, h);
  }
  const rail = (x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, n: number) => {
    props.line([[x1, y1 + 0.85, z1], [x2, y2 + 0.85, z2]], 0.035, TEAL_DARK, {}, 1);
    for (let i = 0; i <= n; i++) props.tube(0.025, 0.025, 0.85, TEAL_DARK, { at: [x1 + ((x2 - x1) * i) / n, y1 + ((y2 - y1) * i) / n + 0.42, z1 + ((z2 - z1) * i) / n], ink: 0.7 }, 6);
  };
  for (const x of [0.95, 3.85]) {
    rail(x, 0.2, -5, x, TERRACE, -7.1, 5);
    site.block(x, -6, 0.1, 2.1, 1.6);
  }
  for (const [a, b] of [[-8, 0.9], [3.9, 8]]) {
    rail(a, TERRACE, -7.2, b, TERRACE, -7.2, Math.round((b - a) / 0.8));
    site.block((a + b) / 2, -7.2, b - a, 0.12, TERRACE + 0.9);
  }
  // Painted along the wall by whoever had paint left
  const words = [["गली", "#8a4a44", "#f09a35"], ["ताल", "#b56a50", "#e9c9a8"], ["घर", "#8a4a44", "#f09a35"]] as const;
  words.forEach(([word, a, b], i) => site.sign(2, 1.25, { at: [-7 + i * 2.7, 0.85, -7.17] }, (c, w, h, f) => {
    c.fillStyle = a;
    c.fillRect(0, 0, w, h);
    c.fillStyle = b;
    for (let j = 0; j < 5; j++) {
      c.beginPath();
      c.arc(w * (0.1 + j * 0.2), h * (0.5 + 0.35 * Math.sin(j * 2 + i)), h * 0.3, 0, 7);
      c.fill();
    }
    text(c, f, word, w / 2, h * 0.55, h * 0.7, CREAM, w * 0.8, DARK);
  }));
  const raised = [[4, -5.7, 5.2, 5.2, undefined], [1, -0.4, 5.1, 7, "रिश्ता पक्का BUREAU"], [7, 5, 5.2, 5.8, undefined]] as const;
  for (const [n, x, w, h, shop] of raised) home(site, n, x, -14, 0, w, 3.6, h, shop, TERRACE, { words: ["लड़का करता क्या है?", "RAPPERS: SEPARATE QUEUE"] });
  site.group(0, 0, 0, () => {
    charpai(site, -5.6, -10.2, 0.1);
    laundry(site, -8, -9.2, -2.6, -11.4, 2.4, 3);
    for (let i = 0; i < 6; i++) pot(props, 5 + i * 0.6, 0, -7.6, 1.2 + (i % 2) * 0.2, i);
  }, TERRACE);
  home(site, 6, -13.2, -6.9, 0, 5, 5, 6.6, "जनता MEDICAL STORE", 0, { words: ["घंटी बजाएँ", "RING THE BELL"] });
  home(site, 2, 13.2, -6.9, 0, 5, 5, 5.2, "लेग पीस ढाबा", 0, { words: ["लेग पीस ख़त्म", "TODAY ALSO"] });
  home(site, 5, -12.6, -13.2, 0, 5, 4.4, 5.4);
  home(site, 3, 12.6, -13.2, 0, 5, 4.4, 7);

  const west = pole(site, -9.3, 3.1, 9.4, 0.9), south = pole(site, 9.3, 11.6, 9, -0.5), east = pole(site, 8.9, -5.4, 9.6, 1.2);
  for (const n of [0, 3]) {
    hang(props, west(n), east(n), 1.3 + n * 0.12);
    hang(props, south(n), east(n, true), 1.35 - n * 0.13);
    hang(props, west(n, true), south(n, true), 1.2 + n * 0.14);
  }
  clockTower(site, 0, 8.4, 0);
  garland(site, [-10.2, 3.6, 9.2], [-1.6, 4.6, 8.8], 6);
  garland(site, [1.6, 4.6, 8.8], [10.2, 3.6, 9.2], 6);

  // The potter's corner
  site.group(-6.4, 5.6, 0.5, () => {
    props.box(2.4, 0.06, 1.8, "#a8704e", { at: [0, 0.05, 0], ink: 0.6 });
    props.tube(0.2, 0.3, 0.34, WOOD, { at: [0, 0.17, 0.62] }).box(0.5, 0.34, 0.4, WOOD, { at: [0, 0.2, -0.12] });
    props.ball(0.26, DARK_CLAY, { at: [0.95, 0.16, 0.3], scale: [1.2, 0.8, 1] }).tube(0.2, 0.16, 0.26, BLUE, { at: [-0.8, 0.18, 0.5] });
    site.block(0, 0.62, 0.7, 0.6, 0.55);
  });
  const shelf = (x: number, z: number, turn: number, seed: number) => site.group(x, z, turn, () => {
    for (const y of [0.35, 0.95, 1.55]) {
      props.box(2.2, 0.06, 0.5, WOOD, { at: [0, y, 0] });
      for (let i = 0; i < 5; i++) if (y < 1.5 || i % 2) vessel(props, -0.85 + i * 0.42, y + 0.03, 0, i + seed + Math.round(y * 3), 0.85);
    }
    for (const s of [-1, 1]) props.box(0.07, 1.6, 0.5, WOOD, { at: [s * 1.1, 0.8, 0] });
    site.block(0, 0, 2.3, 0.55, 1.7);
  });
  shelf(-9.4, 6, Math.PI / 2, 0);
  shelf(-6.3, 11.6, Math.PI, 2);
  // Vases for sale, standing on a cloth
  props.box(2.6, 0.03, 1.4, MAROON, { at: [-5.3, 0.05, 8.8], ink: 0.6 });
  for (let i = 0; i < 9; i++) vessel(props, -6.3 + (i % 5) * 0.5, 0.06, 8.5 + (i > 4 ? 0.55 : 0), i + 1, 1.15);
  site.block(-5.3, 8.8, 2.4, 1.1, 0.5);

  // One pot that is not for sale, on a stand of its own
  site.group(-9.3, 7.9, Math.PI / 2 - 0.2, () => {
    props.box(0.52, 0.86, 0.42, WOOD, { at: [0, 0.43, 0] }).box(0.62, 0.05, 0.52, "#a86a44", { at: [0, 0.88, 0] });
    props.turned([[0.08, 0], [0.19, 0.13], [0.2, 0.26], [0.07, 0.42], [0.11, 0.5]], "#3f4f6a", { at: [0, 0.905, 0] });
    // Broken once, and mended with gold
    props.line([[-0.12, 0.98, 0.13], [-0.03, 1.1, 0.2], [0.05, 1.16, 0.19], [0.1, 1.28, 0.1]], 0.009, "#ffcf5e", { ink: 0 }).line([[-0.03, 1.1, 0.2], [-0.1, 1.2, 0.16]], 0.008, "#ffcf5e", { ink: 0 }, 6);
    site.sign(0.42, 0.18, { at: [0, 0.66, 0.225], ink: 0.8 }, (c, w, h, f) => {
      c.fillStyle = CREAM;
      c.fillRect(0, 0, w, h);
      text(c, f, "नायाब", w / 2, h * 0.55, h * 0.66, DARK, w * 0.86);
    });
    site.block(0, 0, 0.6, 0.5, 1.3);
  });
  rose(site, 3.75, 5.3);
  spilled(site, 7.1, 4.9, 0.5);
  site.group(6.4, -7.19, 0, () => chalkStumps(site));

  // Flowers: a stall, tubs in rows, and beds that need watering
  thela(site, 5.4, 5.1, -0.25, "flowers");
  for (let i = 0; i < 12; i++) pot(props, 4.4 + (i % 6) * 0.55, 0.02, 7.3 + (i > 5 ? 0.65 : 0), 1.5, i * 2 + 1);
  site.block(5.8, 7.6, 3.2, 1, 0.5);
  flowerBed(site, 8.6, 9.3, 0.9, "#e07a9a");
  flowerBed(site, -9, 9.4, 0.85, MUSTARD);

  // The ironing table, with a coal iron and other people's shirts
  site.group(3.6, 10.7, Math.PI, () => {
    props.box(1.9, 0.08, 0.85, WOOD, { at: [0, 0.86, 0] }).box(1.8, 0.05, 0.8, CREAM, { at: [0, 0.92, 0] }).box(1.92, 0.5, 0.03, BLUE, { at: [0, 0.62, 0.42] });
    for (const a of [-0.85, 0.85]) for (const b of [-0.35, 0.35]) props.box(0.07, 0.86, 0.07, WOOD, { at: [a, 0.43, b] });
    ([RED, TEAL, MUSTARD, CREAM, "#e07a9a"] as const).forEach((c, i) => props.soft(0.42, 0.07, 0.34, 0.03, c, { at: [0.62, 0.98 + i * 0.075, 0], ink: 0.8 }));
    props.box(0.55, 0.02, 0.5, "#7f9fb0", { at: [-0.25, 0.955, 0], ink: 0.8 });
    props.line([[-1.5, 1.95, -0.7], [1.5, 1.95, -0.7]], 0.015, DARK, { ink: 0 }, 1);
    for (const s of [-1, 1]) props.tube(0.03, 0.03, 2, WOOD, { at: [s * 1.5, 1, -0.7] }, 8);
    [CREAM, "#8fb08a", RED].forEach((c, i) => props.box(0.6, 0.75, 0.03, c, { at: [-0.9 + i * 0.85, 1.55, -0.7], ink: 0.8 }));
    site.block(0, 0, 1.95, 0.85, 1);
  });

  taxi(site, -12.8, 2.8, 0);
  bus(site, -4.4, -3.25, 0);
  noChange(site, -4.35, -3.25 + 1.0, 0);
  phoneBooth(site, 9.6, 3.2, -0.5);
  cycle(site, -9.6, 12.6, 1.2);
  dogSign(site, 4.95, TERRACE + 1.72, -12.15, 0);
  site.group(0, 0, 0, () => dog(site, 5.4, -11.2, 0.3), TERRACE);
  rangoli(site, 0, 5.1, 1);
  lampPost(site, -3, 12, -Math.PI / 2);
  avenue(site, [["neem", 8.4, 6.2, 1], ["gulmohar", -3, 3.4, 0.95], ["neem", 16.4, 3.2, 1.1], ["gulmohar", -16.6, 3.2, 1.1], ["neem", -9.8, -5, 1.1], ["ashoka", 16.6, -3.4, 1], ["ashoka", -16.8, -3.4, 1]]);

  // The wheel never stops
  const wheel = new Kit().tube(0.36, 0.36, 0.07, "#8a5a44", {}, 24).turned([[0.1, 0.03], [0.17, 0.12], [0.18, 0.22], [0.1, 0.32], [0.13, 0.38]], "#a8553a").ball(0.03, "#7a3d2a", { at: [0.29, 0.04, 0] }).mesh(toon());
  const c = Math.cos(0.5), s = Math.sin(0.5);
  const stand = new THREE.Group();
  stand.add(wheel);
  site.stand(stand, -6.4 + 0.62 * s, 0.38, 5.6 + 0.62 * c);
  return (time: number) => {
    wheel.rotation.y = time * 7;
  };
}
