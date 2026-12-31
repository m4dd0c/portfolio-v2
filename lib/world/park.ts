import * as THREE from "three";
import { foliage, type Lump } from "./leaves";
import { avenue, bush, flowerBed, hedge } from "./green";
import { Kit, newId } from "./kit";
import { toon } from "./materials";
import { bench, BRICK, CREAM, DARK, GREEN, lampPost, MUSTARD, RED, WOOD } from "./parts";
import { orient, PARK, toPlanet } from "./planet";
import { slabMaterial } from "./road";
import { text } from "./signs";
import type { Site } from "./site";
import { treeLabel } from "./wordplay";
import { carrom, dog, garland, hoarding } from "./street";

const IRON = "#6f8078", GULMOHAR = "#d9573f";
/** A teddy somebody forgot on the swing, still in its cap. */
function graduate(kit: Kit, x: number, y: number) {
  const FUR = "#b98a5e", PALE = "#e2c398", CAP = "#3a3550";
  kit.ball(0.15, FUR, { at: [x, y + 0.15, 0], scale: [1, 1.05, 0.9] }).ball(0.09, PALE, { at: [x, y + 0.14, 0.075], scale: [1, 1.1, 0.7], ink: 0.5 });
  kit.ball(0.125, FUR, { at: [x, y + 0.38, 0.01] }).ball(0.055, PALE, { at: [x, y + 0.35, 0.11], scale: [1.1, 0.8, 0.8], ink: 0.6 }).ball(0.018, DARK, { at: [x, y + 0.37, 0.155], ink: 0 });
  for (const s of [-1, 1]) {
    kit.ball(0.048, FUR, { at: [x + s * 0.105, y + 0.45, 0] }).ball(0.014, DARK, { at: [x + s * 0.045, y + 0.41, 0.115], ink: 0 });
    kit.ball(0.06, FUR, { at: [x + s * 0.15, y + 0.2, 0.05], scale: [0.8, 1.5, 0.8], rot: [0, 0, s * 0.5] }).ball(0.07, FUR, { at: [x + s * 0.09, y + 0.05, 0.15], scale: [0.9, 0.8, 1.4] });
  }
  // The cap sits a little sideways
  kit.tube(0.09, 0.1, 0.07, CAP, { at: [x + 0.01, y + 0.5, 0], rot: [0, 0, -0.14] }, 14).box(0.27, 0.018, 0.27, CAP, { at: [x + 0.015, y + 0.54, 0], rot: [0, 0.5, -0.14] });
  kit.line([[x + 0.015, y + 0.555, 0], [x + 0.14, y + 0.53, 0.07], [x + 0.16, y + 0.42, 0.08]], 0.009, MUSTARD, { ink: 0.4 }, 8).tube(0.012, 0.02, 0.06, MUSTARD, { at: [x + 0.16, y + 0.39, 0.08], ink: 0.6 }, 8);
}

/** Three stages of the same creature on one low branch. Relative to the middle of the banyan. */
function metamorphosis(kit: Kit) {
  const branch: [number, number, number][] = [[-0.4, 2.0, 0.5], [-1.2, 2.3, 1.0], [-2.1, 2.36, 1.35], [-2.9, 2.55, 1.5]];
  kit.line(branch, 0.085, WOOD).line([[-2.1, 2.36, 1.35], [-2.35, 2.2, 1.6], [-2.6, 2.22, 1.8]], 0.035, WOOD, {}, 8);
  for (const [x, y, z, a] of [[-2.65, 2.62, 1.55, 0.4], [-2.9, 2.66, 1.45, -0.5], [-2.62, 2.28, 1.86, 1.2]] as const) kit.cut([[0, 0], [0.11, 0.1], [0, 0.26], [-0.11, 0.1]], 0.012, GREEN, { at: [x, y, z], rot: [-0.7, a, 0] });
  // Still crawling
  for (let i = 0; i < 6; i++) kit.ball(0.058, i % 2 ? "#e8c84a" : "#8fae4f", { at: [-1.02 - i * 0.075, 2.345 + i * 0.006 + (i === 2 || i === 3 ? 0.045 : 0), 0.95 + i * 0.03], ink: 0.8 });
  for (const s of [-1, 1]) kit.line([[-1.42, 2.44, 1.12 + s * 0.02], [-1.47, 2.53, 1.14 + s * 0.05]], 0.007, DARK, { ink: 0 }, 2);
  // Waiting
  kit.line([[-1.78, 2.28, 1.25], [-1.78, 2.2, 1.25]], 0.01, DARK, { ink: 0 }, 1).turned([[0.01, 0], [0.065, 0.1], [0.075, 0.2], [0.03, 0.3], [0.01, 0.32]], "#c9b27a", { at: [-1.78, 1.9, 1.25] });
  // And out
  const wing: [number, number][] = [[0, 0], [0.1, 0.16], [0.26, 0.2], [0.28, 0.06], [0.16, -0.02], [0.2, -0.14], [0.1, -0.18], [0, -0.06]];
  for (const s of [-1, 1]) kit.cut(wing.map(([x, y]) => [x * s, y]), 0.012, "#f09a35", { at: [-2.3, 2.62, 1.5], rot: [-0.25, s * -0.45, 0] }).ball(0.028, CREAM, { at: [-2.3 + s * 0.17, 2.72, 1.56 + 0.05], scale: [1, 1, 0.3], ink: 0.4 });
  kit.ball(0.03, DARK, { at: [-2.3, 2.62, 1.52], scale: [0.7, 3.4, 0.7] });
}

/** The neighbourhood garden, with an old banyan at the far end and kites above it. */
export function buildPark(site: Site) {
  const { props } = site;
  const slabs = slabMaterial();
  // Gate and hedges
  for (const s of [-1, 1]) {
    props.box(0.55, 2.7, 0.55, "#c8694f", { at: [s * 1.6, 1.35, 11] }).box(0.7, 0.14, 0.7, CREAM, { at: [s * 1.6, 2.75, 11] }).ball(0.24, CREAM, { at: [s * 1.6, 3.0, 11] });
    site.block(s * 1.6, 11, 0.55, 0.55, 3);
    hedge(site, s * 5.2, 11, 6.4);
    hedge(site, s * 11.6, 11, 5.2);
  }
  props.box(3.4, 0.62, 0.16, "#2f6b68", { at: [0, 3.15, 11] });
  site.sign(3.2, 0.56, { at: [0, 3.15, 11.09] }, (c, w, h, f) => text(c, f, "मोहल्ला बाग़", w / 2, h * 0.54, h * 0.82, CREAM, w * 0.9));
  site.ground(0, 8.9, 1.9, 5.4, "#d8c0a6", slabs, 0.022);

  // An old sandstone chhatri in the middle
  const STONE = "#c8694f";
  [[5, 0.2], [4.2, 0.4]].forEach(([size, top]) => {
    props.box(size, top, size, top > 0.3 ? CREAM : STONE, { at: [0, top / 2, 4] });
    site.block(0, 4, size, size, top);
  });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const x = Math.sin(a) * 1.65, z = 4 + Math.cos(a) * 1.65;
    props.tube(0.1, 0.12, 2.3, STONE, { at: [x, 1.55, z] }, 10).box(0.34, 0.12, 0.34, CREAM, { at: [x, 2.72, z], rot: [0, a, 0] });
    site.block(x, z, 0.24, 0.24, 2.8);
  }
  props.tube(2.35, 2.35, 0.14, STONE, { at: [0, 2.86, 4], rot: [0, Math.PI / 8, 0] }, 8).tube(1.6, 1.7, 0.3, CREAM, { at: [0, 3.08, 4] }, 24);
  props.add(new THREE.SphereGeometry(1.5, 26, 12, 0, Math.PI * 2, 0, Math.PI / 2), STONE, { at: [0, 3.2, 4], scale: [1, 1.05, 1] }).tube(0.03, 0.07, 0.6, MUSTARD, { at: [0, 5.0, 4] });
  site.overhead.push(...site.upstairs(0, 4, 4.6, 4.6, 5, 2.75));

  // Beds, benches and big trees
  flowerBed(site, -3.1, 8, 1.0, GULMOHAR);
  flowerBed(site, 3.1, 8, 1.0, GULMOHAR);
  flowerBed(site, -5.2, 3, 0.8, CREAM);
  flowerBed(site, 5.2, 3, 0.8, CREAM);
  for (const s of [-1, 1]) {
    bench(site, s * 1.75, 9, -s * (Math.PI / 2));
    bench(site, s * 9.2, 9.8, Math.PI);
    for (const x of [4.2, 5.6]) bush(props, s * x, 10.1, 0.9, CREAM);
  }
  avenue(site, [["gulmohar", -7.8, 6.6, 1.45], ["neem", 8.2, 6.4, 1.4], ["ashoka", -2.9, 10.3, 0.95], ["ashoka", 2.9, 10.3, 0.95], ["neem", -9.6, 0.6, 1.35], ["gulmohar", 9.4, 0.2, 1.3], ["palm", 12.8, 9, 1.15], ["neem", 11.6, -4.4, 1.2], ["gulmohar", -11.4, -5.2, 1.2], ["neem", 5.6, -13, 1.2], ["gulmohar", 9.8, 14.4, 1.1], ["neem", -7.4, 14.4, 1.1]]);
  treeLabel(site, -3.75, 11.5, 0.15);
  // Swings
  site.group(11.8, 5.6, 0.5, () => {
    for (const s of [-1, 1]) for (const e of [-1, 1]) props.line([[s * 1.3, 0, e * 0.7], [s * 1.3, 2.2, 0]], 0.05, IRON);
    props.tube(0.05, 0.05, 2.7, IRON, { at: [0, 2.2, 0], rot: [0, 0, Math.PI / 2] });
    for (const x of [-0.6, 0.6]) {
      for (const dx of [-0.2, 0.2]) props.tube(0.012, 0.012, 1.7, DARK, { at: [x + dx, 1.35, 0], ink: 0 }, 6);
      props.box(0.5, 0.05, 0.24, RED, { at: [x, 0.5, 0] });
    }
    for (const s of [-1, 1]) site.block(s * 1.3, 0, 0.2, 1.4, 2);
    graduate(props, -0.6, 0.525);
  });
  hoarding(site, -11, 13.6, 0.3, "चिड़िया उड़, पतंग उड़", "PLAY WITH PINKY, UNDER THE BANYAN", "#8a4a3c");
  site.ground(0, -1, 1.9, 5.2, "#d8c0a6", slabs, 0.022);
  lampPost(site, -2.4, 12.4, Math.PI);
  lampPost(site, 3.7, 12.3, 0);
  carrom(site, 6.4, -4.4, 0.3);
  dog(site, 4.6, -2.6, 0.8, "#6b4a3f");
  site.clear.push([0, -8, 12, 11]);

  // The banyan, on a stepped platform
  site.group(0, -8, 0, () => {
    [[7.4, 0.24], [6.2, 0.48], [5.0, 0.72]].forEach(([size, top], i) => {
      const id = newId();
      for (const turn of [0, Math.PI / 4]) {
        // The second square sits a hair lower, so the two tops never flicker.
        const h = turn ? top - 0.012 : top;
        props.box(size, h, size, [BRICK, "#d08a68", CREAM][i], { at: [0, h / 2, 0], rot: [0, turn, 0], ink: 0.8, id });
        site.block(0, 0, size, size, top, turn);
      }
    });
    // Banyan: a thick twisted trunk, hanging roots, a wide crown
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05;
      props.line([[Math.sin(a) * 0.75, 0.7, Math.cos(a) * 0.75], [Math.sin(a + 0.5) * 0.4, 2.2, Math.cos(a + 0.5) * 0.4], [Math.sin(a + 1) * 1.7, 4.6, Math.cos(a + 1) * 1.7]], 0.27, WOOD);
      props.line([[Math.sin(a) * 2.3, 4.6, Math.cos(a) * 2.3], [Math.sin(a) * 2.35, 2.6 + (i % 3) * 0.5, Math.cos(a) * 2.35]], 0.03, WOOD, { ink: 0.5 });
    }
    foliage(props, [{ at: [0, 6.5, 0], r: 2.2, scale: [1, 0.7, 1] }, ...Array.from({ length: 6 }, (_, i): Lump => ({ at: [Math.sin(i * 1.05) * 2.2, 5.4 + (i % 2) * 0.4, Math.cos(i * 1.05) * 2.2], r: 1.75, scale: [1, 0.72, 1] }))], GREEN, { sprigs: 24 });
    site.block(0, 0, 1.5, 1.5, 5);
    metamorphosis(props);
    garland(site, [-0.95, 1.7, 0.95], [0.95, 1.7, 0.95], 3);
  });

  const kites = ([[RED, 5, 8.5, -1], ["#3f9a8a", -6, 10, -3], [MUSTARD, -3, 9, -14], ["#7a3b8b", 8, 10.5, -11]] as const).map(([color, x, y, z]) => {
    const kite = new Kit().cut([[0, 0.5], [0.42, 0], [0, -0.42], [-0.42, 0]], 0.015, color).cut([[0, -0.36], [0.13, -0.58], [-0.13, -0.58]], 0.015, CREAM).mesh(toon());
    kite.castShadow = false;
    site.root.add(kite);
    return { kite, x, y, z, base: orient(PARK, x, z) };
  });
  const lean = new THREE.Quaternion();
  const euler = new THREE.Euler();
  return (time: number) => {
    kites.forEach(({ kite, x, y, z, base }, i) => {
      const t = time * 0.5 + i * 2.6;
      toPlanet(PARK, x + Math.sin(t) * 0.9, z, y + Math.sin(t * 1.7) * 0.4, kite.position);
      kite.quaternion.copy(base).multiply(lean.setFromEuler(euler.set(-0.4, 0, Math.cos(t) * 0.4)));
    });
  };
}
