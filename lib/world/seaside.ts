import * as THREE from "three";
import { home } from "./districts";
import { avenue } from "./green";
import { Kit, newId } from "./kit";
import { toon } from "./materials";
import { bench, BLUE, CREAM, DARK, GREEN, MAROON, MUSTARD, RED, STEEL, TEAL, TEAL_DARK, WOOD } from "./parts";
import { orient, SEASIDE, toPlanet } from "./planet";
import { alongSea } from "./promenade";
import { slabMaterial, strip, tarmacMaterial } from "./road";
import { text } from "./signs";
import type { Site } from "./site";
import { boat, cycle, dog, kiosk, taxi, thela } from "./street";

const END = 14.2;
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
      [...name].forEach((letter, i) => text(c, f, letter, cw / 2, (ch * (i + 0.5)) / name.length, Math.min(cw * 0.9, ch / name.length), MAROON, cw * 0.9));
    });
    props.box(1.1, 2.1, 0.1, TEAL_DARK, { at: [0, 1.05, d / 2 + 0.03] }).box(1.7, 0.12, 0.9, CREAM, { at: [0, 2.35, d / 2 + 0.4] });
    props.box(w * 0.3, 0.7, d * 0.4, color, { at: [corner * w * 0.1, h + 0.35, -d * 0.1] }).box(w * 0.36, 0.1, d * 0.48, CREAM, { at: [corner * w * 0.1, h + 0.72, -d * 0.1] });
  });
}

/** A long curve of sea wall, lamps and palms, with everyone out for the evening. */
export function buildSeaside(site: Site) {
  const { props } = site;
  const line = (inland: number): [number, number][] => Array.from({ length: 41 }, (_, i) => {
    const p = alongSea(-END + (i / 40) * 2 * END, inland);
    return [p.x, p.z];
  });
  const lay = (geometry: THREE.BufferGeometry, material: THREE.Material) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.receiveShadow = true;
    site.place(mesh, 0.9);
  };
  const slabs = slabMaterial(), kerb = toon();
  lay(strip(line(2.2), -1.85, 1.85, 0.024, "#d8c0a6"), slabs);
  lay(strip(line(6.1), -1.9, 1.9, 0.03, "#828a92"), tarmacMaterial());
  for (const inland of [4.1, 8.1]) lay(strip(line(inland), -0.09, 0.09, 0.05, "#e6d3b8"), kerb);
  lay(strip(line(8.75), -0.55, 0.55, 0.02, "#d8c0a6"), slabs);
  site.ground(0, -12.8, 2.2, 12, "#d8c0a6", slabs, 0.018);
  for (let i = 0; i < 26; i++) {
    const p = alongSea(-13.5 + i * 1.08, 4.4);
    site.clear.push([p.x, p.z, 2.6, 9.6]);
  }
  // Zebra crossing in line with the path from the tapri
  for (let i = -2; i <= 2; i++) props.box(1.7, 0.012, 0.36, "#f1e4cb", { at: [0, 0.038, alongSea(0, 6.1).z + i * 0.68], ink: 0 });

  // The wall everybody sits on, and the concrete jacks that take the waves
  const [stone, cap] = [newId(), newId()];
  for (let x = -END + 0.5; x <= END - 0.4; x += 1) {
    if (GAPS.some((g) => Math.abs(g - x) < 0.95)) continue;
    const p = alongSea(x, 0.85);
    const w = 1.04 * Math.hypot(1, Math.tan(p.turn));
    site.group(p.x, p.z, p.turn, () => {
      props.box(w, 0.44, 0.62, "#cdb9a8", { at: [0, 0.22, 0], ink: 0.8, id: stone }).box(w, 0.09, 0.76, CREAM, { at: [0, 0.47, 0], ink: 0.8, id: cap });
      site.block(0, 0, w, 0.7, 0.5);
    });
  }
  for (let i = 0; i < 46; i++) {
    const x = -13.7 + i * 0.6;
    if (GAPS.some((g) => Math.abs(g - x) < 1.1)) continue;
    const p = alongSea(x, -0.15 - (i % 3) * 0.42);
    const jack = new THREE.CylinderGeometry(0.1, 0.17, 0.62, 7).translate(0, 0.28, 0);
    const grey = ["#a8a0a6", "#938b96", "#b8aeb0"][i % 3], id = newId();
    site.group(p.x, p.z, i * 1.3, () => {
      const axes = [[0, 0, 0], [1.91, 0, 0], [1.91, 2.09, 0], [1.91, 4.19, 0]] as const;
      for (const [tilt, spin] of axes) {
        const leg = jack.clone().applyMatrix4(new THREE.Matrix4().makeRotationX(tilt)).applyMatrix4(new THREE.Matrix4().makeRotationY(spin)).applyMatrix4(new THREE.Matrix4().makeRotationX(0.4 + (i % 4) * 0.5));
        props.add(leg, grey, { at: [0, 0.22, 0], id, ink: 0.8 });
      }
      site.block(0, 0, 0.7, 0.7, 0.45);
    });
  }

  // A string of lamps all the way round the bay, with palms between them
  for (let i = 0; i < 8; i++) {
    const p = alongSea(-12.6 + i * 3.6, 3.55);
    site.group(p.x, p.z, p.turn, () => {
      props.tube(0.05, 0.09, 4.2, "#5a4654", { at: [0, 2.1, 0] }).tube(0.14, 0.17, 0.3, "#5a4654", { at: [0, 0.15, 0] });
      for (const s of [-1, 1]) props.line([[0, 4.1, 0], [0, 4.35, s * 0.35], [0, 4.25, s * 0.75]], 0.035, "#5a4654").ball(0.17, "#ffe3a0", { at: [0, 4.12, s * 0.78], glow: 1, ink: 0.4 });
      site.block(0, 0, 0.18, 0.18, 4);
    });
    // No palm in the way of the path, or of the bhutta stall
    if (i === 7 || i === 1 || i === 3) continue;
    const q = alongSea(-10.8 + i * 3.6, 3.5);
    avenue(site, [["palm", q.x, q.z, 1.05 + (i % 3) * 0.12]]);
  }
  for (const x of [-10.4, -4, 3.6, 10.6]) {
    const p = alongSea(x, 3.1);
    bench(site, p.x, p.z, p.turn);
  }

  // Seafront flats
  const flats = [[-2.9, 5.2, 4, "#e9c08a", "SAGAR", -1], [2.9, 5.4, 5, "#d79a8c", "LEHAR", 1], [7.2, 5, 4, "#9fb8a8", "KINARA", -1]] as const;
  for (const [x, w, floors, color, name, corner] of flats) {
    const p = alongSea(x, 11.6);
    deco(site, p.x, p.z, p.turn, w, 4.2, floors, color, name, corner);
  }
  home(site, 4, 5.2, -15.4, -Math.PI / 2, 4.2, 3.8, 5.2, "कुल्फ़ी");
  home(site, 8, -5.2, -15.4, Math.PI / 2, 4.2, 3.8, 6.4, "फ़ालूदा");
  home(site, 1, 11.4, -14.4, -Math.PI / 2, 4.4, 4, 5);

  // Evening trade along the promenade
  const stall = (x: number, inland: number, build: (x: number, z: number, turn: number) => void) => {
    const p = alongSea(x, inland);
    build(p.x, p.z, p.turn);
  };
  stall(-7.2, 3.2, (x, z, turn) => site.group(x, z, turn + Math.PI, () => {
    props.box(1.6, 0.9, 0.8, WOOD, { at: [0, 0.45, 0] }).tube(0.03, 0.03, 2.4, STEEL, { at: [0.5, 1.6, -0.2] });
    props.add(new THREE.ConeGeometry(1.4, 0.5, 8), RED, { at: [0.5, 2.75, -0.2] });
    for (let i = 0; i < 6; i++) props.tube(0.04, 0.06, 0.32, MUSTARD, { at: [-0.6 + i * 0.16, 0.95, 0.1], rot: [Math.PI / 2, 0, 0] });
    site.overhead.push(...site.upstairs(0.5, -0.2, 2.5, 2.5, 3.1, 2.4));
    site.block(0, 0, 1.6, 0.8, 1.2);
  }));
  stall(12.6, 3.1, (x, z, turn) => thela(site, x, z, turn, "coconut"));
  stall(6, 9, (x, z, turn) => thela(site, x, z, turn, "panipuri"));
  stall(-10.4, 9, (x, z, turn) => kiosk(site, x, z, turn, "गुब्बारे", "#e07a9a", TEAL_DARK));
  stall(8.2, 5, (x, z, turn) => taxi(site, x, z, turn));
  stall(-9.2, 7.2, (x, z, turn) => taxi(site, x, z, turn + Math.PI));
  stall(2.2, 3.4, (x, z, turn) => cycle(site, x, z, turn, RED));
  stall(9.1, 2.3, (x, z) => dog(site, x, z, 0.8));
  for (const [x, z, turn, color] of [[-4.6, 9.6, 0.4, RED], [5.8, 11.4, -0.5, BLUE], [0.6, 14.6, 0.15, MUSTARD], [-10.4, 13.2, 0.8, TEAL], [17.3, -4.2, 1.5, TEAL], [-17.3, -6.4, 1.64, RED]] as const) boat(site, x, z, turn, color);

  // The mela wheel at the quiet end, pushed by hand
  const hub = 3.3;
  const spot = alongSea(-7.6, 11.2);
  site.group(spot.x, spot.z, spot.turn, () => {
    for (const s of [-1, 1]) for (const e of [-1, 1]) props.line([[e * 1.5, 0, s * 0.75], [e * 0.7, hub * 0.55, s * 0.65], [0, hub, s * 0.55]], 0.07, BLUE);
    site.block(0, 0, 3.4, 1.8, 4);
  });
  const wheel = new THREE.Group();
  const rim = new Kit();
  for (const s of [-1, 1]) {
    rim.ring(2.3, 0.05, RED, { at: [0, 0, s * 0.42] });
    for (let i = 0; i < 6; i++) rim.box(0.07, 4.6, 0.05, i % 2 ? MUSTARD : CREAM, { at: [0, 0, s * 0.42], rot: [0, 0, (i * Math.PI) / 6] });
  }
  rim.tube(0.12, 0.12, 1.2, DARK, { rot: [Math.PI / 2, 0, 0] });
  wheel.add(rim.mesh(toon()));
  const seats = Array.from({ length: 6 }, (_, i) => {
    const seat = new Kit().soft(0.62, 0.32, 0.7, 0.08, [RED, MUSTARD, TEAL, BLUE, "#e07a9a", GREEN][i], { at: [0, -0.5, 0] }).add(new THREE.ConeGeometry(0.5, 0.22, 8), CREAM, { at: [0, 0.12, 0] }).tube(0.02, 0.02, 0.5, DARK, { at: [0, -0.15, 0] }).mesh(toon());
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
