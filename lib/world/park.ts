import * as THREE from "three";
import { avenue, bush, flowerBed, hedge } from "./green";
import { Kit, newId } from "./kit";
import { toon } from "./materials";
import { bench, BLUE, BRICK, CREAM, DARK, GREEN, lampPost, MUSTARD, RED, WOOD } from "./parts";
import { orient, PARK, toPlanet } from "./planet";
import { slabMaterial } from "./road";
import { text } from "./signs";
import type { Site } from "./site";
import { boat, carrom, cow, dog, garland, hoarding } from "./street";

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
  flowerBed(site, -3.1, 8, 1.0, MUSTARD);
  flowerBed(site, 3.1, 8, 1.0, "#e07a9a");
  flowerBed(site, -5.2, 3, 0.8, RED);
  flowerBed(site, 5.2, 3, 0.8, "#e8964a");
  for (const s of [-1, 1]) {
    bench(site, s * 1.75, 9, -s * (Math.PI / 2));
    bench(site, s * 9.2, 9.8, Math.PI);
    for (const x of [4.2, 5.6]) bush(props, s * x, 10.1, 0.9, s > 0 ? "#e07a9a" : CREAM);
  }
  avenue(site, [["gulmohar", -7.8, 6.6, 1.45], ["neem", 8.2, 6.4, 1.4], ["ashoka", -2.6, 6, 1], ["ashoka", 2.6, 6, 1], ["ashoka", -2.9, 10.3, 0.95], ["ashoka", 2.9, 10.3, 0.95], ["neem", -9.6, 0.6, 1.35], ["gulmohar", 9.4, 0.2, 1.3], ["palm", 12.8, 9, 1.15], ["neem", -12.4, 7.6, 1.3], ["neem", 11.6, -4.4, 1.2], ["gulmohar", -11.4, -5.2, 1.2], ["neem", 5.6, -13, 1.2], ["ashoka", -6, -12.8, 1.1], ["gulmohar", 7.6, 14.2, 1.1], ["neem", -7.4, 14.4, 1.1]]);
  // Swings
  site.group(11.8, 5.6, 0.5, () => {
    for (const s of [-1, 1]) for (const e of [-1, 1]) props.line([[s * 1.3, 0, e * 0.7], [s * 1.3, 2.2, 0]], 0.05, BLUE);
    props.tube(0.05, 0.05, 2.7, BLUE, { at: [0, 2.2, 0], rot: [0, 0, Math.PI / 2] });
    for (const x of [-0.6, 0.6]) {
      for (const dx of [-0.2, 0.2]) props.tube(0.012, 0.012, 1.7, DARK, { at: [x + dx, 1.35, 0], ink: 0 }, 6);
      props.box(0.5, 0.05, 0.24, RED, { at: [x, 0.5, 0] });
    }
    for (const s of [-1, 1]) site.block(s * 1.3, 0, 0.2, 1.4, 2);
  });
  hoarding(site, -11, 13.6, 0.3, "ऊपर देखो", "LOOK UP. KITES!", BLUE);
  site.ground(0, -1, 1.9, 5.2, "#d8c0a6", slabs, 0.022);
  for (const s of [-1, 1]) lampPost(site, s * 2.4, 12.4, s > 0 ? 0 : Math.PI);
  carrom(site, 6.4, -4.4, 0.3);
  dog(site, 4.6, -2.6, 0.8, "#6b4a3f");
  cow(site, -6.6, -4.8, 1.9);
  site.clear.push([0, -8, 12, 11]);
  for (const [x, z, turn, color] of [[17.4, 5, 1.5, BLUE], [-17.4, -5.6, 1.64, MUSTARD], [-5.4, -17.4, 0.07, RED]] as const) boat(site, x, z, turn, color);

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
      props.leaf(1.75, i % 2 ? "#6f9a52" : GREEN, { at: [Math.sin(a) * 2.2, 5.4 + (i % 2) * 0.4, Math.cos(a) * 2.2], scale: [1, 0.72, 1], ink: 0.85 });
    }
    props.leaf(2.2, "#7fa85a", { at: [0, 6.5, 0], scale: [1, 0.7, 1], ink: 0.85 });
    site.block(0, 0, 1.5, 1.5, 5);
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
