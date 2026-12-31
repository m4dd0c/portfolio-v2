import * as THREE from "three";
import { home } from "./districts";
import { trail } from "./land";
import { avenue } from "./green";
import { Kit, newId } from "./kit";
import { toon } from "./materials";
import { bench, BLUE, CREAM, DARK, MAROON, MUSTARD, RED, STEEL, TEAL, TEAL_DARK, WOOD } from "./parts";
import { orient, SEASIDE, toPlanet } from "./planet";
import { alongSea, alongWall, BEACH, promenade } from "./promenade";
import { slabMaterial, strip } from "./road";
import { shoreAt } from "./shore";
import { text } from "./signs";
import { PRINT } from "./posters";
import type { Site } from "./site";
import { sourSoda } from "./wordplay";
import { boat, cycle, dog, kiosk, thela } from "./street";

/** Pale, so a row of them never stripes the view. */
const LAMP = "#9db3ab";
const END = 13.8;
/** Gaps in the sea wall, with a way down to the water. */
const GAPS = [-7.4, 0, 7.4];

/** An apartment block from the thirties: one round corner, cream bands, and its name up the side. */
function deco(site: Site, x: number, z: number, turn: number, w: number, d: number, floors: number, color: string, name: string, corner: 1 | -1) {
  site.group(x, z, turn, () => {
    const { props, walls } = site;
    const h = floors * 2.5 + 0.5, r = 1.25;
    walls.box(w - r, h, d, color, { at: [(-corner * r) / 2, h / 2, 0] }).box(r, h, d - r, color, { at: [corner * (w - r) / 2, h / 2, -r / 2] });
    walls.tube(r, r, h, color, { at: [corner * (w / 2 - r), h / 2, d / 2 - r] }, 28);
    site.block(0, 0, w, d, h);
    for (let f = 0; f < floors; f++) {
      const y = f * 2.5 + 1.75, id = newId();
      // Bands and long windows that run round the corner
      const band = (at: number, tall: number, out: number, c: string, glow = 0) => props
        .box(w - r + 0.02, tall, 0.1 + out, c, { at: [(-corner * r) / 2, at, d / 2 + out / 2], id, glow, ink: 0.8 })
        .tube(r + 0.05 + out, r + 0.05 + out, tall, c, { at: [corner * (w / 2 - r), at, d / 2 - r], id, glow, ink: 0.8 }, 28);
      band(y + 0.75, 0.14, 0.22, CREAM);
      if (f) band(y, 0.85, 0.02, f % 2 ? "#ffd27a" : "#4b3a55", f % 2 ? 0.75 : 0);
      if (f) band(y - 0.62, 0.32, 0.3, CREAM);
      if (f) for (let i = 0; i < 4; i++) props.box(0.05, 0.85, 0.05, DARK, { at: [-corner * (w / 2 - 0.5 - i * 0.85), y, d / 2 + 0.1], ink: 0 });
    }
    // The fin with the name on it
    props.box(0.5, h + 1.3, 0.5, CREAM, { at: [-corner * (w / 2 - 0.5), (h + 1.3) / 2, d / 2 + 0.15] });
    site.sign(0.44, 3.6, { at: [-corner * (w / 2 - 0.5), h - 1.2, d / 2 + 0.41] }, (c, cw, ch, f) => {
      [...name].forEach((letter, i) => text(c, f, letter, cw / 2, (ch * (i + 0.5)) / name.length, Math.min(cw * 0.9, ch / name.length), TEAL_DARK, cw * 0.9));
    });
    props.box(1.1, 2.1, 0.1, TEAL_DARK, { at: [0, 1.05, d / 2 + 0.03] }).box(1.7, 0.12, 0.9, CREAM, { at: [0, 2.35, d / 2 + 0.4] });
    props.box(w * 0.3, 0.7, d * 0.4, color, { at: [corner * w * 0.1, h + 0.35, -d * 0.1] }).box(w * 0.36, 0.1, d * 0.48, CREAM, { at: [corner * w * 0.1, h + 0.72, -d * 0.1] });
  });
}

/** Bulbs on a wire between two points. */
function bulbs(site: Site, a: [number, number, number], b: [number, number, number], sag = 0.35) {
  site.props.wire(a, b, sag);
  const n = Math.max(3, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.55));
  for (let i = 1; i < n; i++) {
    const t = i / n, at = (j: 0 | 1 | 2) => a[j] + (b[j] - a[j]) * t;
    site.props.leaf(0.06, "#ffe3a0", { at: [at(0), at(1) - sag * (1 - (2 * t - 1) ** 2) - 0.06, at(2)], glow: 1, ink: 0.4 });
  }
}

/** The mohalla's open-air stage, facing +z. Anyone may take the mic. */
export const STAGE = { x: -15.1, z: -5.6, turn: Math.PI / 2, height: 0.42 };
function stage(site: Site) {
  const { props } = site;
  site.group(STAGE.x, STAGE.z, STAGE.turn, () => {
    const w = 4.6, d = 2.5, h = STAGE.height;
    props.box(w, h - 0.06, d, "#7a5140", { at: [0, (h - 0.06) / 2, 0] });
    for (let i = 0; i < 6; i++) props.box(w + 0.1, 0.07, d / 6 - 0.03, i % 2 ? WOOD : "#a86a44", { at: [0, h - 0.035, (i - 2.5) * (d / 6)], ink: 0.7 });
    props.box(1.1, h / 2, 0.45, "#a86a44", { at: [0, h / 4, d / 2 + 0.25] });
    site.block(0, 0, w, d, h);
    site.block(0, d / 2 + 0.25, 1.1, 0.45, h / 2);
    // The painted wall behind it
    props.box(w + 0.2, 2.9, 0.2, "#7a3b6b", { at: [0, 1.45, -d / 2 - 0.12] }).box(w + 0.4, 0.12, 0.34, CREAM, { at: [0, 2.95, -d / 2 - 0.12] });
    site.block(0, -d / 2 - 0.12, w + 0.2, 0.3, 3);
    site.sign(w, 2.3, { at: [0, 1.68, -d / 2 + 0.0], ink: 0.6 }, (c, cw, ch, f) => {
      c.fillStyle = "#7a3b6b";
      c.fillRect(0, 0, cw, ch);
      // Rings of sound
      for (let i = 5; i > 0; i--) {
        c.fillStyle = [MUSTARD, "#e8964a", RED, MAROON, "#5b2b52"][i - 1];
        c.beginPath();
        c.arc(cw / 2, ch * 1.05, ch * 0.2 * i, 0, 7);
        c.fill();
      }
      text(c, f, "खुला मंच", cw / 2, ch * 0.36, ch * 0.34, CREAM, cw * 0.7, "#3a1f33");
      text(c, f, "OPEN MIC", cw / 2, ch * 0.7, ch * 0.2, CREAM, cw * 0.6, "#3a1f33");
    });
    // Its back, for whoever comes from the hill
    [PRINT.speaker, PRINT.umbrella, PRINT.tap].forEach((n, i) => site.poster(n, 1.1, { at: [(i - 1) * 1.25, 1.55 + (i % 2) * 0.12, -d / 2 - 0.23], rot: [0, Math.PI, (i - 1) * 0.04] }));
    for (const s of [-1, 1]) {
      // Speakers, stacked
      for (const [y, tall] of [[0, 0.95], [0.95, 0.65]]) {
        props.soft(0.72, tall, 0.55, 0.04, "#4b3a55", { at: [s * 1.85, h + y + tall / 2, -0.55] });
        props.tube(tall * 0.3, tall * 0.3, 0.04, DARK, { at: [s * 1.85, h + y + tall * 0.42, -0.26], rot: [Math.PI / 2, 0, 0] }, 20).tube(tall * 0.12, tall * 0.12, 0.05, STEEL, { at: [s * 1.85, h + y + tall * 0.42, -0.25], rot: [Math.PI / 2, 0, 0], ink: 0.5 }, 14);
      }
      site.block(s * 1.85, -0.55, 0.72, 0.55, h + 1.6);
      props.tube(0.05, 0.06, 3.7, "#5a4654", { at: [s * 2.5, 1.85, d / 2 + 0.1] });
      site.block(s * 2.5, d / 2 + 0.1, 0.14, 0.14, 3.6);
      bulbs(site, [s * 2.5, 3.65, d / 2 + 0.1], [s * 2.35, 2.95, -d / 2 - 0.1], 0.2);
    }
    bulbs(site, [-2.5, 3.65, d / 2 + 0.1], [2.5, 3.65, d / 2 + 0.1], 0.45);
    // The mic
    props.tube(0.14, 0.16, 0.03, DARK, { at: [0, h + 0.015, 0.62] }).tube(0.013, 0.013, 1.2, STEEL, { at: [0, h + 0.6, 0.62], ink: 0.6 }).ball(0.05, DARK, { at: [0, h + 1.24, 0.6] });
    // Crates and a rug for whoever is listening
    ([[-1.5, 2.9, RED], [-0.7, 3.4, BLUE], [1.2, 3.0, MUSTARD], [1.9, 3.6, TEAL]] as const).forEach(([x, z, color], i) => {
      props.box(0.5, 0.36, 0.4, color, { at: [x, 0.18, z], rot: [0, i * 0.7, 0] }).box(0.36, 0.1, 0.42, DARK, { at: [x, 0.2, z], rot: [0, i * 0.7, 0], ink: 0.4 });
      site.block(x, z, 0.5, 0.45, 0.36, i * 0.7);
    });
  });
}

/** Whatever the balloon seller has left. The heart has been here since the wedding season. */
function balloons(site: Site, x: number, z: number) {
  site.group(x, z, 0.7, () => {
    const { props } = site;
    props.box(0.34, 0.5, 0.34, WOOD, { at: [0, 0.25, 0] });
    for (const [bx, y, bz, color] of [[-0.3, 2.35, 0, MUSTARD], [0.16, 2.6, -0.1, "#bfd8c6"], [0.42, 2.2, 0.1, CREAM]] as const) props.ball(0.24, color, { at: [bx, y, bz], scale: [1, 1.16, 1] }).line([[0, 0.5, 0], [bx * 0.6, 1.3, bz], [bx, y - 0.28, bz]], 0.006, DARK, { ink: 0 });
    // Half the air gone, leaning over its own string
    const heart = Array.from({ length: 28 }, (_, i): [number, number] => {
      const a = (i / 28) * Math.PI * 2;
      return [0.021 * 16 * Math.sin(a) ** 3, 0.021 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))];
    });
    props.line([[0, 0.5, 0], [0.4, 0.85, 0.2], [0.62, 0.62, 0.3]], 0.006, DARK, { ink: 0 }).cut(heart, 0.05, "#c4475a", { at: [0.78, 0.88, 0.34], rot: [0.15, 0.1, -0.62], scale: [1, 0.86, 1] }, 0.07);
    site.block(0, 0, 0.36, 0.36, 0.5);
  });
}

/** The chowpatty: a lane of snacks between the market and the beach. */
function chowpatty(site: Site) {
  const { props } = site;
  sourSoda(site, 16.3, -4.6, -Math.PI / 2);
  kiosk(site, 16.1, -7.7, -Math.PI / 2, "ठंडा गोला", "#9fc4c4", TEAL_DARK);
  site.clear.push([14.6, -11.4, 4.6, 4.6]);
  kiosk(site, 16, -10.8, -Math.PI / 2, "JUICY", "#e6d3b0", "#7a3b6b", true);
  for (const [x, z, color] of [[13.6, -3.5, RED], [14, -6.4, TEAL]] as const) {
    site.group(x, z, 0.3, () => {
      props.tube(0.5, 0.5, 0.05, CREAM, { at: [0, 0.72, 0] }, 24).tube(0.04, 0.06, 0.72, STEEL, { at: [0, 0.36, 0] }).tube(0.24, 0.26, 0.04, DARK, { at: [0, 0.03, 0] });
      props.tube(0.12, 0.09, 0.05, MUSTARD, { at: [0.15, 0.77, 0.1], ink: 0.6 }).tube(0.05, 0.04, 0.13, "#c47a3d", { at: [-0.18, 0.81, -0.05], ink: 0.6 });
      site.block(0, 0, 0.8, 0.8, 0.75);
      for (let i = 0; i < 3; i++) {
        const a = i * 2.1 + 0.6, sx = Math.cos(a) * 0.95, sz = Math.sin(a) * 0.95;
        props.tube(0.19, 0.19, 0.06, color, { at: [sx, 0.45, sz] }, 16);
        for (let j = 0; j < 3; j++) props.tube(0.015, 0.02, 0.43, DARK, { at: [sx + Math.cos(j * 2.1) * 0.13, 0.21, sz + Math.sin(j * 2.1) * 0.13], ink: 0.5 }, 6);
        site.block(sx, sz, 0.32, 0.32, 0.46);
      }
    });
  }
  const posts: [number, number][] = [[14.9, -1.4], [12.2, -4.8], [14.9, -9.6]];
  for (const [x, z] of posts) {
    props.tube(0.05, 0.07, 3.6, "#5a4654", { at: [x, 1.8, z] });
    site.block(x, z, 0.14, 0.14, 3.5);
  }
  posts.forEach(([x, z], i) => bulbs(site, [x, 3.55, z], [posts[(i + 1) % 3][0], 3.55, posts[(i + 1) % 3][1]], 0.4));
}

/** A beach, then a long curve of sea wall and promenade, with everyone out for the evening. The ground itself is painted by the EARTH shader. */
export function buildSeaside(site: Site) {
  const { props } = site;
  const line = (inland: number): [number, number][] => Array.from({ length: 41 }, (_, i) => {
    const p = alongSea(-END + (i / 40) * 2 * END, inland);
    return [p.x, p.z] as [number, number];
  }).filter(([x, z]) => shoreAt(toPlanet(SEASIDE, x, z)) > 1.2);
  const lay = (geometry: THREE.BufferGeometry, material: THREE.Material) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.receiveShadow = true;
    site.place(mesh, 0.9);
  };
  const slabs = slabMaterial(), kerb = toon();
  lay(strip(line(BEACH + 2.3), -1.75, 1.75, 0.024, "#d8c0a6"), slabs);
  // It carries on past the wall at both ends, to the hill's footbridge and to the market
  const path = promenade(), way = trail(path, 1);
  for (const end of [way.filter(([x]) => x < -11.5), way.filter(([x]) => x > 11.5)]) {
    lay(strip(end, -0.95, 0.95, 0.021, "#d8c0a6"), slabs);
    for (const [x, z] of end) site.clear.push([x, z, 2.8, 2.8]);
  }
  for (const inland of [0.5, 4.1]) lay(strip(line(BEACH + inland), -0.09, 0.09, 0.05, "#e6d3b8"), kerb);
  site.ground(0, -15.6, 2.2, 6.4, "#d8c0a6", slabs, 0.018);
  for (let i = 0; i < 26; i++) for (const [inland, deep] of [[1.8, 4.6], [8.6, 10.4]]) {
    const p = alongSea(-13.5 + i * 1.08, inland);
    site.clear.push([p.x, p.z, 2.8, deep]);
  }
  site.clear.push([-14, -5.6, 7.5, 7], [14.8, -5.6, 6, 9.4]);

  // The wall everybody sits on
  const [stone, cap] = [newId(), newId()];
  for (let x = -END + 0.5; x <= END - 0.4; x += 1) {
    if (GAPS.some((g) => Math.abs(g - x) < 0.95)) continue;
    const p = alongWall(x, 0.85);
    if (shoreAt(toPlanet(SEASIDE, p.x, p.z)) < 0.9) continue;
    const [a, b] = [alongWall(x - 0.5, 0.85), alongWall(x + 0.5, 0.85)];
    const w = 1.03 * Math.hypot(b.x - a.x, b.z - a.z);
    site.group(p.x, p.z, p.turn, () => {
      props.box(w, 0.44, 0.62, "#cdb9a8", { at: [0, 0.22, 0], ink: 0.8, id: stone }).box(w, 0.09, 0.76, CREAM, { at: [0, 0.47, 0], ink: 0.8, id: cap });
      site.block(0, 0, w, 0.7, 0.5);
    });
  }
  // Smooth old rocks where the beach thins out
  for (const [x, out, r] of [[-15.2, 0.5, 0.6], [-15.9, 0.1, 0.36], [-14.4, -0.1, 0.28], [15.4, 0.4, 0.55], [14.6, 0, 0.32], [16, -0.1, 0.4]] as const) {
    const p = alongSea(x, out);
    props.add(new THREE.IcosahedronGeometry(r, 2), r > 0.5 ? "#b59a86" : "#a68c80", { at: [p.x, r * 0.25, p.z], rot: [r, r * 9, 0], scale: [1.25, 0.75, 1], ink: 0.8 });
    site.block(p.x, p.z, r * 1.9, r * 1.6, r * 0.9);
  }

  // A string of lamps all the way round the bay, with palms between them
  for (let i = 0; i < 8; i++) {
    const p = alongWall(-12.6 + i * 3.6, 3.55);
    if (shoreAt(toPlanet(SEASIDE, p.x, p.z)) < 0.8) continue;
    site.group(p.x, p.z, p.turn, () => {
      props.tube(0.05, 0.09, 4.2, LAMP, { at: [0, 2.1, 0] }).tube(0.14, 0.17, 0.3, LAMP, { at: [0, 0.15, 0] });
      for (const s of [-1, 1]) props.line([[0, 4.1, 0], [0, 4.35, s * 0.35], [0, 4.25, s * 0.75]], 0.035, LAMP).ball(0.17, "#ffe3a0", { at: [0, 4.12, s * 0.78], glow: 1, ink: 0.4 });
      site.block(0, 0, 0.18, 0.18, 4);
    });
    // No palm in the way of the path, or of the bhutta stall
    if (i === 7 || i === 1 || i === 3) continue;
    const q = alongWall(-10.8 + i * 3.6, 3.5);
    avenue(site, [["palm", q.x, q.z, 1.05 + (i % 3) * 0.12]]);
  }
  for (const x of [-10.4, -4, 3.6, 10.6]) {
    const p = alongWall(x, 3.1);
    bench(site, p.x, p.z, p.turn);
  }

  // Seafront flats
  const flats = [[-4.25, -9.35, 0.115, 5.2, 4, "#f3e6cb", "SAGAR", -1], [4.25, -9.35, -0.115, 5.4, 5, "#bfd8c6", "LEHAR", 1], [9.95, -8.2, -0.28, 5, 4, "#f0dcbd", "KINARA", -1]] as const;
  for (const [x, z, turn, w, floors, color, name, corner] of flats) deco(site, x, z, turn, w, 4.2, floors, color, name, corner);
  home(site, 4, 5.2, -15.4, -Math.PI / 2, 4.2, 3.8, 5.2, "जल्दी खाओ कुल्फ़ी", 0, { words: ["पिघल रही है", "NO TIME TO OPEN"] });
  home(site, 8, -5.2, -15.4, Math.PI / 2, 4.2, 3.8, 6.4, "इज़्ज़त का फ़ालूदा");
  stage(site);
  chowpatty(site);
  home(site, 1, 11.4, -14.4, -Math.PI / 2, 4.4, 4, 5);

  // Evening trade along the promenade
  const stall = (x: number, inland: number, build: (x: number, z: number, turn: number) => void) => {
    const p = alongWall(x, inland);
    build(p.x, p.z, p.turn);
  };
  stall(-7.2, 3.2, (x, z, turn) => site.group(x, z, turn + Math.PI, () => {
    props.box(1.6, 0.9, 0.8, WOOD, { at: [0, 0.45, 0] }).tube(0.03, 0.03, 2.4, STEEL, { at: [0.5, 1.6, -0.2] });
    props.add(new THREE.ConeGeometry(1.4, 0.5, 8), RED, { at: [0.5, 2.75, -0.2] });
    for (let i = 0; i < 6; i++) props.tube(0.04, 0.06, 0.32, MUSTARD, { at: [-0.6 + i * 0.16, 0.95, 0.1], rot: [Math.PI / 2, 0, 0] });
    site.overhead.push(...site.upstairs(0.5, -0.2, 2.5, 2.5, 3.1, 2.4));
    site.block(0, 0, 1.6, 0.8, 1.2);
  }));
  stall(9.8, 5.2, (x, z, turn) => thela(site, x, z, turn, "coconut"));
  stall(5.2, 5.2, (x, z, turn) => thela(site, x, z, turn, "panipuri"));
  kiosk(site, -13.4, -10.6, 0.7, "गुब्बारे (हवा FREE)", "#bfd8c6", TEAL_DARK);
  balloons(site, -12.6, -9.5);
  stall(2.2, 3.4, (x, z, turn) => cycle(site, x, z, turn, RED));
  stall(9.1, 2.3, (x, z) => dog(site, x, z, 0.8));
  for (const [x, z, turn, color] of [[-4.6, 9.6, 0.4, RED], [5.8, 11.4, -0.5, BLUE], [0.6, 14.6, 0.15, MUSTARD], [-10.4, 13.2, 0.8, TEAL]] as const) boat(site, x, z, turn, color);

  // The beach: umbrellas, a sandcastle, and boats pulled up out of the water
  for (const [x, inland, a, b] of [[-4.9, 1.7, RED, CREAM], [3.4, 1.5, BLUE, CREAM], [8.8, 1.8, MUSTARD, CREAM]] as const) {
    const p = alongSea(x, inland);
    site.group(p.x, p.z, p.turn + 0.3, () => {
      props.tube(0.035, 0.035, 2.1, CREAM, { at: [0, 1.02, 0], rot: [0.12, 0, 0] });
      const id = newId();
      for (let i = 0; i < 10; i++) props.add(new THREE.ConeGeometry(1.15, 0.42, 3, 1, false, (i / 10) * Math.PI * 2, Math.PI / 5), i % 2 ? b : a, { at: [0, 2.1, 0.12], rot: [0.12, 0, 0], id });
      props.box(0.75, 0.03, 1.7, x < 0 ? TEAL : x < 5 ? RED : "#e07a9a", { at: [0.75, 0.025, 0.1], rot: [0, 0.15, 0], ink: 0.7 });
      site.block(0, 0, 0.12, 0.12, 2);
      site.overhead.push(...site.upstairs(0, 0.1, 2, 2, 2.4, 1.85));
    });
  }
  const castle = alongSea(-1.6, 1.3);
  site.group(castle.x, castle.z, 0.3, () => {
    props.box(0.8, 0.2, 0.8, "#e2bd86", { at: [0, 0.1, 0] }).tube(0.16, 0.2, 0.55, "#e2bd86", { at: [0, 0.4, 0] }, 12).tube(0.01, 0.01, 0.3, DARK, { at: [0, 0.8, 0], ink: 0 }).box(0.16, 0.1, 0.01, RED, { at: [0.08, 0.9, 0], ink: 0.5 });
    for (const a of [-1, 1]) for (const b of [-1, 1]) props.tube(0.09, 0.12, 0.36, "#e2bd86", { at: [a * 0.36, 0.18, b * 0.36] }, 10).add(new THREE.ConeGeometry(0.11, 0.14, 10), "#d9ae74", { at: [a * 0.36, 0.42, b * 0.36] });
    site.block(0, 0, 0.85, 0.85, 0.35);
  });
  for (const [x, turn, color] of [[-9.6, 0.5, BLUE], [6.2, -0.4, TEAL]] as const) {
    const p = alongSea(x, 1.5);
    boat(site, p.x, p.z, p.turn + turn, color);
  }

  // The mela wheel at the quiet end, pushed by hand
  const hub = 3.3;
  const spot = { x: -9.9, z: -8.7, turn: 0.3 };
  site.group(spot.x, spot.z, spot.turn, () => {
    for (const s of [-1, 1]) for (const e of [-1, 1]) props.line([[e * 1.5, 0, s * 0.75], [e * 0.7, hub * 0.55, s * 0.65], [0, hub, s * 0.55]], 0.07, "#8fb0aa");
    site.block(0, 0, 3.4, 1.8, 4);
  });
  const wheel = new THREE.Group();
  const rim = new Kit();
  for (const s of [-1, 1]) {
    rim.ring(2.3, 0.05, TEAL_DARK, { at: [0, 0, s * 0.42] });
    for (let i = 0; i < 6; i++) rim.box(0.07, 4.6, 0.05, CREAM, { at: [0, 0, s * 0.42], rot: [0, 0, (i * Math.PI) / 6] });
  }
  rim.tube(0.12, 0.12, 1.2, DARK, { rot: [Math.PI / 2, 0, 0] });
  wheel.add(rim.mesh(toon()));
  const seats = Array.from({ length: 6 }, (_, i) => {
    const seat = new Kit().soft(0.62, 0.32, 0.7, 0.08, [MUSTARD, "#bfd8c6", CREAM][i % 3], { at: [0, -0.5, 0] }).add(new THREE.ConeGeometry(0.5, 0.22, 8), CREAM, { at: [0, 0.12, 0] }).tube(0.02, 0.02, 0.5, DARK, { at: [0, -0.15, 0] }).mesh(toon());
    wheel.add(seat);
    return seat;
  });
  const stand = new THREE.Group();
  stand.position.copy(toPlanet(SEASIDE, spot.x, spot.z, hub));
  stand.quaternion.copy(orient(SEASIDE, spot.x, spot.z, spot.turn));
  stand.add(wheel);
  site.root.add(stand);

  return (time: number) => {
    const spin = time * 0.35;
    wheel.rotation.z = spin;
    seats.forEach((seat, i) => {
      const a = (i / 6) * Math.PI * 2;
      seat.position.set(Math.cos(a) * 2.3, Math.sin(a) * 2.3, 0);
      seat.rotation.z = -spin + Math.sin(time * 1.4 + i) * 0.08;
    });
  };
}
