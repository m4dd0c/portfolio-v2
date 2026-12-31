import * as THREE from "three";
import { districts } from "./planet";
import { shoreAt } from "./shore";

type Point = [number, number];
const CELLS = 72;
const onBall = (k: number, [u, v]: Point) => new THREE.Vector3(Math.tan((u * Math.PI) / 4), 1, Math.tan((v * Math.PI) / 4)).normalize().applyQuaternion(districts[k].q);

/** The shoreline inside one district (or wherever else `value` crosses zero), traced on a grid. Points run from -1 to 1 across the district. */
export type Trace = (p: THREE.Vector3) => number;
export function traceCoast(k: number, value: Trace = shoreAt) {
  const at = (i: number): number => (i / CELLS) * 2 - 1;
  const values = Array.from({ length: CELLS + 1 }, (_, i) => Array.from({ length: CELLS + 1 }, (_, j) => value(onBall(k, [at(i), at(j)]))));
  const segments: [Point, Point][] = [];
  const water: Point[][] = [];
  for (let j = 0; j < CELLS; j++) {
    let run = -1;
    for (let i = 0; i <= CELLS; i++) {
      const corners = i < CELLS ? ([[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]] as const) : [];
      const wet = corners.filter(([a, b]) => values[a][b] < 0).length;
      // Whole cells of water are joined into long strips.
      if (wet === 4 && run < 0) run = i;
      if (wet !== 4 && run >= 0) {
        water.push([[at(run), at(j)], [at(i), at(j)], [at(i), at(j + 1)], [at(run), at(j + 1)]]);
        run = -1;
      }
      if (wet === 0 || wet === 4) continue;
      const shape: Point[] = [], cuts: Point[] = [];
      corners.forEach(([a, b], n) => {
        const [c, d] = corners[(n + 1) % 4];
        const from = values[a][b], to = values[c][d];
        if (from < 0) shape.push([at(a), at(b)]);
        if (from < 0 !== to < 0) {
          const t = from / (from - to);
          const cut: Point = [at(a) + (at(c) - at(a)) * t, at(b) + (at(d) - at(b)) * t];
          shape.push(cut);
          cuts.push(cut);
        }
      });
      water.push(shape);
      if (cuts.length === 2) segments.push([cuts[0], cuts[1]]);
    }
  }
  return { segments, water };
}

/** Joins loose segments into long lines, so dashes can run along them. */
export function joinLines(segments: [Point, Point][]) {
  const key = ([x, y]: Point) => `${x.toFixed(5)},${y.toFixed(5)}`;
  const ends = new Map<string, number[]>();
  segments.forEach((s, i) => s.forEach((p) => ends.set(key(p), [...(ends.get(key(p)) ?? []), i])));
  const used = new Set<number>();
  const lines: Point[][] = [];
  segments.forEach((segment, i) => {
    if (used.has(i)) return;
    used.add(i);
    const line = [...segment];
    for (const back of [false, true]) {
      for (;;) {
        const tip = back ? line[0] : line[line.length - 1];
        const next = ends.get(key(tip))?.find((n) => !used.has(n));
        if (next === undefined) break;
        used.add(next);
        const [p, q] = segments[next];
        const far = key(p) === key(tip) ? q : p;
        if (back) line.unshift(far);
        else line.push(far);
      }
    }
    lines.push(line);
  });
  return lines;
}
