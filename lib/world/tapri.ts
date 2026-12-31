import * as THREE from "three";
import { corrugated, Kit, type Vec3 } from "./kit";
import { BENCHES, LAMP, SCOOTER, solids, overhead } from "./layout";
import { steamMaterial, toon } from "./materials";
import type { Site } from "./site";
import { text } from "./signs";

const TEAL = "#5fa39a";
const TEAL_DARK = "#2f6b68";
const OCHRE = "#e9b468";
const MAROON = "#8e2f3b";
const MUSTARD = "#f2b632";
const CREAM = "#f6e3c0";
const WOOD = "#9a5f3c";
const WOOD_DARK = "#6b3f31";
const STEEL = "#c9c6cf";
const DARK = "#3f2c3c";
const CHAI = "#b8692f";
const LEAF = "#5f8f4e";

/** The tea stall itself. The counter faces +z. */
function stall(kit: Kit) {
  // Counter, painted like the side of a truck.
  kit.box(2.9, 0.9, 0.7, TEAL_DARK, { at: [0, 0.6, -1.5] });
  kit.box(3.05, 0.07, 0.85, WOOD, { at: [0, 1.08, -1.5] });
  for (let i = 0; i < 5; i++) {
    const x = -1.12 + i * 0.56;
    kit.box(0.46, 0.6, 0.03, i % 2 ? MAROON : MUSTARD, { at: [x, 0.6, -1.14] });
    kit.box(0.2, 0.2, 0.03, i % 2 ? MUSTARD : MAROON, { at: [x, 0.6, -1.12], rot: [0, 0, Math.PI / 4] });
  }

  // Bamboo poles and a rusty tin roof that leans towards the street.
  for (const x of [-1.5, 1.5]) {
    kit.tube(0.035, 0.04, 2.5, WOOD, { at: [x, 1.4, -1.05] });
    kit.tube(0.035, 0.04, 2.8, WOOD, { at: [x, 1.55, -2.9] });
  }
  kit.add(corrugated(3.7, 2.7, 22, 0.022), "#b9785a", { at: [0, 2.82, -1.85], rot: [-Math.PI / 2 + 0.17, 0, 0] });
  kit.add(corrugated(3.7, 2.7, 22, 0.022).rotateY(Math.PI), "#8a5a52", { at: [0, 2.8, -1.85], rot: [-Math.PI / 2 + 0.17, 0, 0], ink: 0.4 });
  kit.box(1.1, 0.03, 0.9, "#4f7fa8", { at: [0.9, 2.93, -2.1], rot: [0.17, 0.12, 0] });
  for (const [x, z] of [[0.55, -1.85], [1.25, -2.3]]) kit.soft(0.24, 0.1, 0.16, 0.03, "#a94f3f", { at: [x, 2.97 - (z + 2.1) * 0.17, z], rot: [0.17, 0.4, 0] });

  // Shelf at the back with jars.
  kit.box(2.7, 0.05, 0.3, WOOD_DARK, { at: [0, 1.95, -2.85] });
  const jars = ["#d98a4a", CREAM, "#a9512f", "#e7c15a", "#7c9b5a", "#d98a4a", "#c9546a"];
  jars.forEach((color, i) => {
    const x = -1.15 + i * 0.38;
    kit.tube(0.1, 0.1, 0.22, color, { at: [x, 2.09, -2.85] }).tube(0.085, 0.1, 0.05, MAROON, { at: [x, 2.225, -2.85] });
  });

  // On the counter: stove, big kettle, biscuit jars, glasses.
  kit.box(0.5, 0.12, 0.42, "#59586a", { at: [-0.95, 1.18, -1.5] });
  kit.ring(0.13, 0.018, DARK, { at: [-0.95, 1.25, -1.5], rot: [Math.PI / 2, 0, 0] });
  kit.tube(0.15, 0.21, 0.24, STEEL, { at: [-0.95, 1.39, -1.5] });
  kit.ball(0.15, STEEL, { at: [-0.95, 1.51, -1.5], scale: [1, 0.35, 1] }).ball(0.028, DARK, { at: [-0.95, 1.58, -1.5] });
  kit.line([[-0.77, 1.35, -1.5], [-0.66, 1.42, -1.5], [-0.62, 1.54, -1.5]], 0.026, STEEL);
  kit.ring(0.16, 0.014, DARK, { at: [-0.95, 1.52, -1.5] }, Math.PI);
  for (const [x, color] of [[0.72, "#d9a05b"], [1.0, "#c97b45"], [1.28, CREAM]] as const) {
    kit.tube(0.11, 0.11, 0.24, color, { at: [x, 1.235, -1.6] }).tube(0.09, 0.115, 0.06, "#c43d3d", { at: [x, 1.385, -1.6] });
  }
  const glass = (x: number, y: number, z: number) =>
    kit.tube(0.042, 0.034, 0.075, CHAI, { at: [x, y + 0.04, z] }, 12).tube(0.045, 0.042, 0.03, CREAM, { at: [x, y + 0.09, z] }, 12);
  for (let i = 0; i < 5; i++) glass(-0.5 + i * 0.12, 1.115, -1.24);
  glass(-0.44, 1.115, -1.36);
  glass(-0.32, 1.115, -1.36);

  // The bulb.
  kit.line([[0.35, 2.75, -1.75], [0.36, 2.55, -1.75], [0.35, 2.4, -1.75]], 0.009, DARK, { ink: 0 });
  kit.tube(0.025, 0.035, 0.07, DARK, { at: [0.35, 2.38, -1.75] });
  kit.ball(0.062, "#ffe3a0", { at: [0.35, 2.3, -1.75], glow: 1, ink: 0.4 });

  // Beside the stall: gas cylinder, crates and a clay water pot.
  kit.tube(0.19, 0.19, 0.5, "#c8453c", { at: [1.85, 0.42, -1.5] }).ball(0.19, "#c8453c", { at: [1.85, 0.67, -1.5], scale: [1, 0.5, 1] });
  kit.ring(0.1, 0.018, "#8e2f3b", { at: [1.85, 0.82, -1.5], rot: [Math.PI / 2, 0, 0] }).tube(0.03, 0.03, 0.1, STEEL, { at: [1.85, 0.79, -1.5] });
  for (const [x, y, r, c] of [[-1.95, 0.3, 0.1, "#3d78a8"], [-1.9, 0.62, -0.12, "#d0503f"]] as const) {
    kit.box(0.52, 0.3, 0.38, c, { at: [x, y, -1.55], rot: [0, r, 0] });
    for (const dy of [-0.07, 0.05]) kit.box(0.4, 0.05, 0.4, DARK, { at: [x, y + dy, -1.55], rot: [0, r, 0], ink: 0 });
  }
  kit.ball(0.2, "#b9603a", { at: [-1.9, 0.95, -1.55], scale: [1, 0.9, 1] }).tube(0.1, 0.09, 0.1, "#b9603a", { at: [-1.9, 1.14, -1.55] }).tube(0.13, 0.13, 0.025, STEEL, { at: [-1.9, 1.2, -1.55] });

  // Two benches with abandoned glasses.
  for (const [x, z, r] of BENCHES) {
    const c = Math.cos(r), s = Math.sin(r);
    kit.box(1.4, 0.06, 0.32, WOOD, { at: [x, 0.45, z], rot: [0, r, 0] });
    for (const dx of [-0.55, 0.55]) kit.box(0.07, 0.42, 0.26, WOOD_DARK, { at: [x + dx * c, 0.21, z - dx * s], rot: [0, r, 0] });
    glass(x + 0.3 * c, 0.48, z - 0.3 * s);
  }
  glass(-1.75, 0.48, 0.28);
}

function chaiwala(kit: Kit) {
  const SKIN = "#a9693f";
  const SHIRT = "#efe6d6";
  const z = -2.05;
  kit.soft(0.46, 0.75, 0.28, 0.12, SHIRT, { at: [0, 1.25, z] });
  kit.tube(0.065, 0.075, 0.12, SKIN, { at: [0, 1.65, z] });
  kit.ball(0.155, SKIN, { at: [0, 1.83, z], scale: [0.95, 1.12, 0.98] });
  kit.add(new THREE.SphereGeometry(0.168, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), "#33222e", { at: [0, 1.86, z - 0.015], rot: [-0.25, 0, 0], scale: [0.96, 1.05, 1] });
  // Moustache, eyes, brows, nose, ears.
  kit.line([[-0.075, 1.775, z + 0.135], [0, 1.8, z + 0.162], [0.075, 1.775, z + 0.135]], 0.017, "#33222e", { ink: 0 });
  kit.ball(0.024, SKIN, { at: [0, 1.825, z + 0.155], ink: 0.6 });
  for (const s of [-1, 1]) {
    kit.ring(0.02, 0.005, "#33222e", { at: [s * 0.058, 1.852, z + 0.146], ink: 0 }, Math.PI);
    kit.box(0.052, 0.012, 0.01, "#33222e", { at: [s * 0.058, 1.9, z + 0.145], rot: [0, 0, -s * 0.12], ink: 0 });
    kit.ball(0.035, SKIN, { at: [s * 0.15, 1.83, z], scale: [0.5, 1, 0.8] });
  }
  // Checked gamcha round the neck.
  kit.ring(0.13, 0.04, "#c8453c", { at: [0, 1.6, z + 0.01], rot: [Math.PI / 2 + 0.2, 0, 0], scale: [1.1, 0.9, 1] });
  kit.soft(0.09, 0.42, 0.04, 0.015, "#c8453c", { at: [-0.12, 1.4, z + 0.155], rot: [-0.05, 0, 0.05] });
  for (const y of [1.27, 1.35, 1.43]) kit.box(0.092, 0.014, 0.045, CREAM, { at: [-0.12, y, z + 0.157], rot: [0, 0, 0.05], ink: 0 });

  // The high pour: one hand up with the pan, one down with the glass.
  kit.line([[0.2, 1.52, z], [0.42, 1.55, z + 0.1], [0.5, 1.85, z + 0.24]], 0.052, SHIRT);
  kit.line([[0.47, 1.77, z + 0.21], [0.49, 1.95, z + 0.28]], 0.04, SKIN).ball(0.05, SKIN, { at: [0.49, 1.98, z + 0.29] });
  kit.line([[0.49, 1.98, z + 0.29], [0.4, 1.99, z + 0.33]], 0.015, DARK);
  kit.tube(0.1, 0.085, 0.13, STEEL, { at: [0.32, 1.99, z + 0.36], rot: [0, 0, 0.75] });
  kit.line([[-0.2, 1.52, z], [-0.3, 1.32, z + 0.12], [-0.06, 1.25, z + 0.34]], 0.052, SHIRT);
  kit.line([[-0.1, 1.255, z + 0.32], [0.12, 1.25, z + 0.38]], 0.038, SKIN).ball(0.048, SKIN, { at: [0.14, 1.25, z + 0.38] });
  kit.tube(0.05, 0.04, 0.11, CHAI, { at: [0.2, 1.28, z + 0.38] });
  kit.line([[0.235, 1.93, z + 0.37], [0.205, 1.8, z + 0.38], [0.2, 1.33, z + 0.38]], 0.011, CHAI, { ink: 0.35 });
}

function plant(kit: Kit, at: Vec3, size = 1, pot = "#b9603a") {
  const [x, y, z] = at;
  kit.tube(0.13 * size, 0.09 * size, 0.2 * size, pot, { at: [x, y + 0.1 * size, z] });
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4;
    const r = 0.13 * size * Math.sqrt((i + 0.5) / 9);
    kit.ball(0.085 * size, i % 3 ? LEAF : "#7fa85a", {
      at: [x + Math.cos(a) * r * 1.4, y + (0.28 + (i % 4) * 0.075) * size, z + Math.sin(a) * r * 1.4],
      scale: [1, 0.7, 1],
      ink: 0.7,
    });
  }
}

/** Window with slatted shutters, on a wall facing +z. */
function windowAt(kit: Kit, x: number, y: number, z: number, frame: string, lit = false) {
  kit.box(0.95, 1.15, 0.1, frame, { at: [x, y, z] });
  kit.box(0.75, 0.95, 0.04, lit ? "#ffd27a" : "#4b3a55", { at: [x, y, z + 0.05], glow: lit ? 0.85 : 0 });
  for (let i = -2; i <= 2; i++) kit.box(0.025, 0.95, 0.03, DARK, { at: [x + i * 0.15, y, z + 0.09], ink: 0 });
  for (const s of [-1, 1]) {
    kit.box(0.42, 1.05, 0.04, frame, { at: [x + s * 0.68, y, z + 0.13], rot: [0, -s * 0.45, 0] });
    for (let i = -2; i <= 2; i++) kit.box(0.32, 0.025, 0.06, WOOD_DARK, { at: [x + s * 0.68, y + i * 0.18, z + 0.13], rot: [0, -s * 0.45, 0], ink: 0 });
  }
  kit.box(1.15, 0.07, 0.35, CREAM, { at: [x, y + 0.72, z + 0.12] });
}

/** Buildings: a Mumbai chawl on the left, a low Delhi shop with a terrace on the right. */
function buildings(wall: Kit, kit: Kit) {
  // Chawl
  wall.box(6.6, 7.4, 4, TEAL, { at: [-4.4, 3.85, -6.2] });
  kit.box(6.8, 0.16, 4.2, CREAM, { at: [-4.4, 7.6, -6.2] });
  kit.box(6.6, 0.55, 0.06, TEAL_DARK, { at: [-4.4, 0.42, -4.18] });
  // Long shared balcony
  kit.box(6.6, 0.14, 1.1, CREAM, { at: [-4.4, 3.75, -3.7] });
  for (let i = 0; i < 25; i++) kit.box(0.045, 0.75, 0.045, "#3f7a55", { at: [-7.6 + i * 0.27, 4.2, -3.2], ink: 0.6 });
  kit.box(6.6, 0.07, 0.09, "#3f7a55", { at: [-4.4, 4.6, -3.2] });
  for (const x of [-7.6, -5.45, -3.3, -1.15]) kit.box(0.13, 3.0, 0.13, WOOD, { at: [x, 5.3, -3.22] });
  kit.box(6.9, 0.1, 1.5, "#b4694f", { at: [-4.4, 6.85, -3.6], rot: [0.16, 0, 0] });
  for (const [x, c] of [[-6.6, "#3f7a55"], [-2.4, MAROON]] as const) {
    kit.box(0.95, 2.1, 0.08, c, { at: [x, 4.88, -4.17] }).box(1.1, 2.2, 0.05, CREAM, { at: [x, 4.9, -4.19] });
  }
  windowAt(kit, -4.5, 5.0, -4.18, "#3f7a55", true);
  windowAt(kit, -4.6, 2.2, -4.18, MAROON);
  kit.box(1.0, 2.2, 0.08, MAROON, { at: [-6.7, 1.25, -4.17] });
  plant(kit, [-5.4, 3.82, -3.45], 1.15);
  plant(kit, [-3.0, 3.82, -3.45], 0.95, "#3d78a8");
  // Air conditioner and drain pipe
  kit.soft(0.85, 0.55, 0.35, 0.03, CREAM, { at: [-3.0, 2.6, -4.0] }).ring(0.18, 0.018, DARK, { at: [-3.1, 2.6, -3.82] });
  kit.tube(0.055, 0.055, 7.2, "#b4694f", { at: [-1.25, 3.8, -4.1] });

  // Delhi shop, kept low so the sky and terrace show
  wall.box(6.4, 3.6, 4, OCHRE, { at: [2.4, 1.95, -6.2] });
  kit.box(6.7, 0.18, 4.35, CREAM, { at: [2.4, 3.8, -6.2] });
  for (const x of [-0.75, 5.55]) kit.box(0.22, 0.75, 0.22, CREAM, { at: [x, 4.25, -4.15] });
  // Terrace wall with a brick lattice
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 15; i++) kit.box(0.24, 0.15, 0.14, row % 2 ? "#c4704f" : "#b4604a", { at: [-0.45 + i * 0.41 + (row % 2) * 0.2, 3.97 + row * 0.17, -4.15] });
  }
  kit.box(6.3, 0.08, 0.24, CREAM, { at: [2.4, 4.44, -4.15] });
  // Bare brick where the plaster fell off
  for (const [x, y] of [[1.98, 3.15], [2.28, 3.15], [2.12, 2.98], [2.42, 2.98], [1.95, 2.81], [2.27, 2.81], [2.12, 2.64]]) {
    kit.box(0.27, 0.14, 0.05, "#b4604a", { at: [x, y, -4.18], ink: 0.8 });
  }

  // Shutter, down for lunch
  kit.box(2.7, 2.65, 0.12, DARK, { at: [4.05, 1.5, -4.16] });
  kit.add(corrugated(2.4, 2.4, 13, 0.02), "#7ea3b5", { at: [4.05, 1.42, -4.05], rot: [0, 0, Math.PI / 2], ink: 0.55 });
  kit.box(2.7, 0.38, 0.4, "#59788a", { at: [4.05, 2.85, -4.0] });
  kit.box(2.4, 0.08, 0.08, DARK, { at: [4.05, 0.24, -4.0] }).box(0.12, 0.14, 0.08, MUSTARD, { at: [4.05, 0.3, -3.93] });
  kit.box(3.0, 0.16, 0.6, CREAM, { at: [4.05, 0.16, -3.7] });

  // Terrace: black water tank on a stand, dish antenna
  for (const [x, z] of [[4.2, -5.3], [5.1, -5.3], [4.2, -6.2], [5.1, -6.2]]) kit.box(0.09, 1.0, 0.09, WOOD_DARK, { at: [x, 4.4, z] });
  kit.box(1.2, 0.08, 1.2, WOOD, { at: [4.65, 4.93, -5.75] });
  kit.tube(0.55, 0.55, 0.95, "#4a3f56", { at: [4.65, 5.45, -5.75] }, 26).tube(0.2, 0.55, 0.2, "#4a3f56", { at: [4.65, 6.02, -5.75] }, 26).tube(0.2, 0.2, 0.09, "#4a3f56", { at: [4.65, 6.16, -5.75] });
  for (const y of [5.2, 5.45, 5.7]) kit.ring(0.555, 0.02, "#4a3f56", { at: [4.65, y, -5.75], rot: [Math.PI / 2, 0, 0] });
  kit.tube(0.03, 0.03, 0.6, DARK, { at: [2.9, 4.7, -4.7] });
  kit.add(new THREE.SphereGeometry(0.42, 22, 10, 0, Math.PI * 2, 0, 0.9), CREAM, { at: [2.9, 4.85, -4.85], rot: [1.15, 0, 0.3] });
  // Washing line poles
  for (const x of [-0.5, 2.4]) kit.tube(0.03, 0.03, 1.7, WOOD_DARK, { at: [x, 4.7, -5.0] });
  kit.wire([-0.5, 5.5, -5.0], [2.4, 5.5, -5.0], 0.1);
}

/** The lane on the right, running away between two walls, and a neighbour on the left. */
function neighbours(kit: Kit) {
  kit.box(4.2, 5.6, 9, "#d18f7e", { at: [10.6, 2.9, -9], ink: 0.9 });
  kit.box(4.4, 0.16, 9.2, CREAM, { at: [10.6, 5.75, -9] });
  for (const z of [-6.2, -8.8, -11.4]) {
    kit.box(0.08, 1.2, 0.9, TEAL_DARK, { at: [8.48, 3.9, z] });
    kit.box(0.08, 1.9, 1.0, MAROON, { at: [8.48, 1.1, z + 0.4] });
  }
  kit.box(7, 7.5, 5, "#b98a94", { at: [-12.5, 3.7, -8] });
}

function pole(kit: Kit) {
  const x = -3.0, z = -0.75;
  kit.tube(0.075, 0.11, 7.2, "#8b7a80", { at: [x, 3.6, z] });
  for (const y of [6.2, 6.65]) {
    kit.box(1.5, 0.09, 0.09, "#6d5b66", { at: [x, y, z] });
    for (const dx of [-0.65, -0.3, 0.3, 0.65]) kit.tube(0.035, 0.05, 0.13, CREAM, { at: [x + dx, y + 0.11, z] }, 10);
  }
  kit.soft(0.42, 0.6, 0.28, 0.03, "#6d7f86", { at: [x + 0.02, 2.3, z + 0.18] }).box(0.2, 0.13, 0.02, MUSTARD, { at: [x + 0.02, 2.4, z + 0.33], ink: 0.5 });
  // The famous tangle.
  for (let i = 0; i < 8; i++) {
    kit.ring(0.17 + (i % 4) * 0.045, 0.013, i % 3 ? DARK : "#5a3b4a", {
      at: [x + 0.12, 5.35 + (i % 3) * 0.08, z + 0.1],
      rot: [0.35 * Math.sin(i * 2.1), 0.5 * Math.cos(i * 1.7), 0],
      ink: 0,
    });
  }
  const targets: Vec3[] = [[-7.2, 6.2, -3.2], [-3.2, 6.4, -3.2], [-1.2, 6.2, -3.3], [-0.7, 4.6, -4.1], [2.9, 4.9, -4.6], [5.5, 4.6, -4.1], [8.7, 5.6, -5]];
  targets.forEach((t, i) => kit.wire([x + (i % 2 ? 0.3 : 0.65), 6.3 + (i % 3) * 0.2, z], t, 0.25 + (i % 3) * 0.2));
  for (const [dx, y] of [[-0.65, 6.77], [-0.3, 6.77], [0.3, 6.77], [0.65, 6.77], [-0.65, 6.32], [0.65, 6.32]]) {
    kit.wire([x + dx, y, z], [13, y + 0.2, 1.5 + dx], 1.0).wire([x + dx, y, z], [-15, y + 0.2, 1 + dx], 0.9);
  }
  // Feed for the tapri's bulb. Probably not legal.
  kit.wire([x + 0.1, 5.3, z], [0.35, 2.85, -1.75], 0.35, 0.009);
}

/** An old Indian scooter, built along +x and facing left. */
function scooter(kit: Kit) {
  const BLUE = "#4d8fb0";
  for (const x of [-0.62, 0.6]) {
    kit.ring(0.185, 0.062, DARK, { at: [x, 0.25, 0] }).tube(0.12, 0.12, 0.09, STEEL, { at: [x, 0.25, 0], rot: [Math.PI / 2, 0, 0] });
  }
  kit.add(new THREE.SphereGeometry(0.29, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.48), BLUE, { at: [-0.63, 0.3, 0], scale: [1, 0.85, 0.52] });
  // Leg shield, floor and the big rear body
  kit.soft(0.075, 0.72, 0.5, 0.035, BLUE, { at: [-0.4, 0.72, 0], rot: [0, 0, -0.2] });
  kit.soft(0.62, 0.07, 0.42, 0.03, BLUE, { at: [-0.1, 0.32, 0] });
  kit.ball(0.4, BLUE, { at: [0.5, 0.52, 0], scale: [1.08, 0.66, 0.6] });
  kit.soft(0.55, 0.32, 0.3, 0.08, BLUE, { at: [0.33, 0.62, 0] });
  kit.ball(0.2, CREAM, { at: [0.55, 0.5, 0.17], scale: [1.35, 0.72, 0.5] });
  // Seat, long enough for a cat
  kit.soft(0.86, 0.12, 0.34, 0.055, "#6b3f45", { at: [0.42, 0.84, 0] });
  // Steering
  kit.line([[-0.62, 0.35, 0], [-0.5, 0.75, 0], [-0.42, 1.1, 0]], 0.035, STEEL);
  kit.soft(0.2, 0.17, 0.24, 0.06, BLUE, { at: [-0.43, 1.12, 0] });
  kit.line([[-0.3, 1.16, 0.4], [-0.41, 1.17, 0.15], [-0.41, 1.17, -0.15], [-0.3, 1.16, -0.4]], 0.02, STEEL);
  for (const s of [-1, 1]) {
    kit.tube(0.03, 0.03, 0.13, DARK, { at: [-0.31, 1.16, s * 0.39], rot: [Math.PI / 2, 0, s * -0.3] });
    kit.line([[-0.36, 1.17, s * 0.27], [-0.38, 1.32, s * 0.32], [-0.36, 1.4, s * 0.34]], 0.009, STEEL);
    kit.tube(0.065, 0.065, 0.02, STEEL, { at: [-0.36, 1.45, s * 0.35], rot: [0, 0, Math.PI / 2] });
  }
  kit.tube(0.085, 0.07, 0.07, "#ffe9b8", { at: [-0.55, 1.12, 0], rot: [0, 0, Math.PI / 2] });
  kit.box(0.03, 0.1, 0.14, "#c8453c", { at: [0.94, 0.62, 0] });
  // Side stand
  kit.line([[0.05, 0.3, 0.15], [0.1, 0.02, 0.27]], 0.016, DARK);
}

function speedSign(kit: Kit) {
  kit.tube(0.035, 0.035, 2.3, STEEL, { at: [11.9, 1.15, -1.2] });
  kit.box(1.15, 0.8, 0.05, "#e9a92c", { at: [11.9, 2.05, -1.16], rot: [0, -0.18, 0] });
}

function signs(site: Site) {
  // Stall name, truck-art style.
  site.sign(3.5, 0.62, { at: [0, 2.78, -0.5], rot: [-0.08, 0, 0], ink: 1 }, (c, w, h, f) => {
      c.fillStyle = MAROON;
      c.fillRect(0, 0, w, h);
      c.strokeStyle = MUSTARD;
      c.lineWidth = h * 0.05;
      c.strokeRect(h * 0.08, h * 0.08, w - h * 0.16, h * 0.84);
      for (const x of [h * 0.5, w - h * 0.5]) {
        for (let i = 0; i < 8; i++) {
          c.fillStyle = i % 2 ? CREAM : MUSTARD;
          c.beginPath();
          c.ellipse(x + Math.cos((i * Math.PI) / 4) * h * 0.15, h / 2 + Math.sin((i * Math.PI) / 4) * h * 0.15, h * 0.09, h * 0.09, 0, 0, 7);
          c.fill();
        }
        c.fillStyle = TEAL;
        c.beginPath();
        c.arc(x, h / 2, h * 0.09, 0, 7);
        c.fill();
      }
      text(c, f, "भाई की टपरी", w / 2, h * 0.54, h * 0.62, MUSTARD, w * 0.68, "#431522");
    });

  // Menu. The odd dollar sign is for KR$NA.
  site.sign(0.78, 1.0, { at: [2.36, 0.72, -0.62], rot: [-0.16, -0.12, 0], ink: 1 }, (c, w, h, f) => {
      c.fillStyle = WOOD_DARK;
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#3c4a46";
      c.fillRect(w * 0.06, w * 0.06, w * 0.88, h - w * 0.12);
      text(c, f, "SPE$IAL", w / 2, h * 0.16, h * 0.14, MUSTARD, w * 0.8);
      [["कटिंग", "₹10"], ["अदरक", "₹12"], ["मसाला", "₹15"], ["बन मस्का", "₹25"]].forEach(([name, price], i) => {
        const y = h * (0.35 + i * 0.16);
        c.textAlign = "left";
        text(c, f, name, w * 0.12, y, h * 0.105, CREAM, w * 0.48);
        c.textAlign = "right";
        text(c, f, price, w * 0.88, y, h * 0.105, CREAM, w * 0.28);
      });
    });

  // Seedhe Maut, "Lunch Break".
  site.sign(2.2, 1.2, { at: [4.05, 1.6, -4.01] }, (c, w, h, f) => {
      text(c, f, "LUNCH", w / 2, h * 0.3, h * 0.46, CREAM, w * 0.9, "#4d2b45");
      text(c, f, "BREAK", w / 2, h * 0.74, h * 0.46, CREAM, w * 0.9, "#4d2b45");
    });

  // Raftaar means speed: an ordinary "keep your speed low" road sign.
  site.sign(1.08, 0.73, { at: [11.894, 2.05, -1.128], rot: [0, -0.18, 0] }, (c, w, h, f) => {
      c.fillStyle = MUSTARD;
      c.fillRect(0, 0, w, h);
      c.strokeStyle = DARK;
      c.lineWidth = h * 0.045;
      c.strokeRect(h * 0.06, h * 0.06, w - h * 0.12, h * 0.88);
      text(c, f, "रफ़्तार", w / 2, h * 0.37, h * 0.42, DARK, w * 0.84);
      text(c, f, "धीमी रखें", w / 2, h * 0.73, h * 0.26, DARK, w * 0.84);
    });

  // KR$NA, "Vyanjan": a school chart of Hindi consonants.
  site.sign(1.0, 1.35, { at: [-3.15, 1.24, -4.1], ink: 1 }, (c, w, h, f) => {
      c.fillStyle = CREAM;
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#c8453c";
      c.fillRect(0, 0, w, h * 0.18);
      text(c, f, "व्यंजन", w / 2, h * 0.1, h * 0.13, CREAM, w * 0.8);
      const letters = "कखगघङचछजझञटठडढणतथदधन".split("");
      const colors = [MAROON, TEAL_DARK, "#a55a24", "#3f5f94"];
      letters.forEach((l, i) => {
        const col = i % 5, row = Math.floor(i / 5);
        text(c, f, l, w * (0.13 + col * 0.185), h * (0.31 + row * 0.185), h * 0.125, colors[(col + row) % 4], w * 0.17);
      });
    });

}

export function buildTapri(site: Site) {
  const { props, walls } = site;
  site.solids.push(...solids);
  site.overhead.push(...overhead);
  site.clear.push([0.75, 0, 14, 4], [0.25, -3.35, 35.5, 5], [2.5, 8.5, 11, 5.5]);

  // Raised footpath with a painted kerb.
  props.box(35.5, 0.15, 5, "#c9a08f", { at: [0.25, 0.075, -3.35] });
  for (let i = 0; i < 35; i++) props.box(0.98, 0.17, 0.16, i % 2 ? CREAM : "#5a4654", { at: [-17 + i, 0.085, -0.82], ink: 0.8 });
  stall(props);
  buildings(walls, props);
  neighbours(props);
  pole(props);
  speedSign(props);
  plant(props, [2.55, 0.15, -3.6], 1.5);
  plant(props, [-2.75, 0.15, -3.75], 1.3, "#3d78a8");
  site.group(SCOOTER.x, SCOOTER.z, SCOOTER.turn, () => scooter(props));
  signs(site);

  // Washing on the terrace and flaps on the awning.
  const washing = new Kit();
  ([[-0.1, 0.5, 0.7, "#d0503f"], [0.52, 0.55, 0.85, CREAM], [1.15, 0.45, 0.6, "#3d78a8"], [1.75, 0.6, 0.95, MUSTARD]] as const).forEach(([x, w, h, color]) => {
    washing.add(new THREE.PlaneGeometry(w, h, 6, 6), color, { at: [x, 5.42 - h / 2, -5.0] });
  });
  for (let i = 0; i < 12; i++) washing.add(new THREE.PlaneGeometry(0.29, 0.2, 2, 3), i % 2 ? CREAM : "#c8453c", { at: [-1.6 + i * 0.29, 2.4, -0.53] });
  site.place(washing.mesh(toon({ defines: { SWAY: "" }, uniforms: { uSway: { value: 0.09 } } })));

  const steam = steamMaterial();
  for (const [x, y, z, s] of [[-0.62, 1.55, -1.48, 1], [-0.26, 1.2, -1.24, 0.5]]) {
    const puff = new THREE.Mesh(new THREE.PlaneGeometry(0.42 * s, 1.0 * s).translate(0, 0.5 * s, 0), steam);
    puff.frustumCulled = false;
    site.stand(puff, x, y, z);
  }

  const lamp = new THREE.Object3D();
  site.stand(lamp, ...LAMP);

  // The chaiwala is one solid piece, so he can turn towards you mid-pour.
  const him = new Kit();
  him.base.makeTranslation(0, -0.15, 2.05);
  chaiwala(him);
  return { lamp, chaiwala: him.mesh(toon()) };
}
