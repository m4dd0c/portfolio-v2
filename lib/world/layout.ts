import { solid, type Solid } from "./physics";

/** Everything you can bump into. For the first district. Positions match tapri.ts and maidan.ts. */

export const BENCHES = [
  [-1.55, 0.25, 0.12],
  [0.55, 0.15, -0.06],
] as const;
export const SCOOTER = { x: 3.15, z: 0.35, turn: 0.32 };
export const TREES = [
  [-10.8, 16.4, 1.1],
  [6.5, 16.8, 0.95],
  [12, 15.5, 1.1],
  [-11.2, 8.2, 0.9],
] as const;
/** The middle of the lane from the road to the park. */
export const LANE = 7.05;
export const GATE = { from: 1.4, to: 4.6 };
export const WALL_Z = 6.1;
export const PITCH = { x: 2, z: 12.4, length: 9 };
/** The bulb over the counter: x, y, z. */
export const LAMP = [0.35, 2.3, -1.75] as const;

export const solids: Solid[] = [
  solid(0.25, -3.35, 35.5, 5, 0.15), // footpath
  // Buildings
  solid(-4.4, -6.2, 6.6, 4.1, 7.6),
  solid(2.4, -6.2, 6.4, 4.1, 3.9),
  solid(2.4, -10.9, 6.4, 5.4, 4.6),
  solid(10.6, -9, 4.2, 9, 5.7),
  solid(15, -7, 4, 5, 6.1),
  solid(-12.5, -8, 7, 5, 7.4),
  solid(-8.35, -5.7, 1.5, 0.3, 2.2),
  solid(4.05, -3.7, 3, 0.6, 0.24), // shop step
  // Stall
  solid(0, -1.5, 3.05, 0.85, 1.12),
  solid(0.1, -2.05, 0.7, 0.4, 1.95),
  solid(-1.5, -1.05, 0.08, 0.08, 2.6),
  solid(1.5, -1.05, 0.08, 0.08, 2.6),
  solid(-1.5, -2.9, 0.08, 0.08, 2.9),
  solid(1.5, -2.9, 0.08, 0.08, 2.9),
  solid(-1.92, -1.55, 0.56, 0.44, 1.2),
  solid(1.85, -1.5, 0.38, 0.38, 0.85),
  solid(2.36, -0.64, 0.8, 0.2, 1.2),
  ...BENCHES.map(([x, z, turn]) => solid(x, z, 1.4, 0.32, 0.48, turn)),
  // Street
  solid(-3, -0.75, 0.2, 0.2, 7),
  solid(11.9, -1.2, 0.08, 0.08, 2.4),
  solid(SCOOTER.x, SCOOTER.z, 1.85, 0.5, 0.9, SCOOTER.turn),
  solid(2.55, -3.6, 0.42, 0.42, 0.8),
  solid(-2.75, -3.75, 0.36, 0.36, 0.7),
  // Maidan walls, with a way in
  solid((GATE.from - 13) / 2, WALL_Z, GATE.from + 13, 0.24, 1),
  solid((GATE.to + 14) / 2, WALL_Z, 14 - GATE.to, 0.24, 1),
  solid(-13, 12.25, 0.24, 12.5, 1),
  solid(14, 12.25, 0.24, 12.5, 1),
  solid(-7, 18.5, 12, 0.24, 1),
  solid(8, 18.5, 12, 0.24, 1),
  ...TREES.map(([x, z, size]) => solid(x, z, 0.5 * size, 0.5 * size, 3)),
];

/** Overhead shapes the camera should avoid but nobody can touch. */
export const overhead: Solid[] = [
  solid(0, -1.85, 3.7, 2.7, 3.05, 0, 2.55),
  solid(-4.4, -3.65, 6.6, 1.2, 7, 0, 3.65),
];
