import * as THREE from "three";
import { joinLines, traceCoast } from "./coast";
import { FALLS } from "./land";
import { laneIn, laneOut } from "./lane";
import { TREES } from "./layout";
import { OLD_TOWN, MARKET, districtAt, districts, HILL, HALF, PARK, TAPRI, SEASIDE, toPlanet } from "./planet";
import { alongWall } from "./promenade";
import { bend } from "./road";
import { bayAt, drawnShoreAt } from "./shore";
import type { Site } from "./site";
import { heightAt } from "./water";

/** One district, drawn in a 100 × 100 square. All strings are SVG path data. */
export type MapFace = { sea: string; beach: string; coast: string; hill: string; road: string; paths: string; blocks: string; water: string; trees: [number, number, number][] };
/** Which face the player is on, where on it (0 to 100), and which way they point (degrees, 0 = up the page). */
export type Whereabouts = { face: number; x: number; y: number; turn: number };

const local = new THREE.Vector3();
/** A point on the ball, flattened onto a cube face. */
function project(k: number, p: THREE.Vector3): [number, number] {
  local.copy(p).applyQuaternion(districts[k].inverse);
  const spread = (v: number) => 50 + (Math.atan2(v, local.y) / (Math.PI / 4)) * 50;
  return [spread(local.x), spread(local.z)];
}

const path = (k: number, points: [number, number][], closed = false) =>
  points.map(([x, z], i) => `${i ? "L" : "M"}${project(k, toPlanet(k, x, z)).map((n) => n.toFixed(1)).join(" ")}`).join("") + (closed ? "Z" : "");

const PATHS: Record<number, () => string> = {
  [TAPRI]: () => path(TAPRI, laneOut),
  [MARKET]: () => path(MARKET, [[0, -15.8], [0, 15.8]]),
  [OLD_TOWN]: () => path(OLD_TOWN, [[2.4, 0], [2.4, -7]]) + path(OLD_TOWN, [[0, 1], [0, 4.6]]),
  [HILL]: () => path(HILL, [[-16, -2], [-15.4, -11.4], [-6, -11.6], [-1.5, -11.2]]),
  [SEASIDE]: () => path(SEASIDE, [[0, -HALF], [0, -4]]) + path(SEASIDE, Array.from({ length: 21 }, (_, i) => alongWall(-11.2 + i * 1.12, 2.4)).map((p) => [p.x, p.z])),
  [PARK]: () => path(PARK, [...laneIn(), [0, 6.4]]) + path(PARK, [[0, 1.6], [0, -4]]),
};

/** Draws the map from the world itself, so it can't go out of date. */
export function drawMap(sites: Site[]): MapFace[] {
  return sites.map((site, k) => {
    const { oz } = districts[k];
    const onRoad = k === TAPRI || k === MARKET || k === OLD_TOWN || k === HILL;
    const steps = Array.from({ length: 33 }, (_, i) => -HALF + (i / 32) * 2 * HALF);
    const buildings = site.solids.filter((b) => (Math.min(b.hx, b.hz) > 1.25 && b.top > 2.5) || b.top > 8);
    const { segments, water } = traceCoast(k, drawnShoreAt);
    const draw = (points: [number, number][], closed: boolean) => points.map(([u, v], i) => `${i ? "L" : "M"}${(50 + u * 50).toFixed(1)} ${(50 + v * 50).toFixed(1)}`).join("") + (closed ? "Z" : "");
    return {
      sea: water.map((shape) => draw(shape, true)).join(""),
      beach: k === SEASIDE ? traceCoast(k, (p) => bayAt(p) - 3.7).water.map((shape) => draw(shape, true)).join("") : "",
      coast: joinLines(segments).map((line) => draw(line, false)).join(""),
      hill: k === HILL ? [1, 3.2].map((h) => traceCoast(k, (p) => h - heightAt(p)).water.map((shape) => draw(shape, true)).join("")).join("|") : "",
      road: onRoad ? path(k, steps.map((x) => [x, oz + bend(k, x)])) : "",
      paths: PATHS[k](),
      blocks: buildings
        .map((b) => path(k, ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([u, v]) => [b.x + u * b.hx * b.cos + v * b.hz * b.sin, b.z - u * b.hx * b.sin + v * b.hz * b.cos]), true))
        .join(""),
      water: k === HILL ? path(k, FALLS[0].line) : "",
      trees: [...site.trees, ...(k === TAPRI ? TREES : [])].map(([x, z, size]) => [...project(k, toPlanet(k, x, z)), size * 2.3]),
    };
  });
}

const ahead = new THREE.Vector3();
const spin = new THREE.Quaternion();
export function locate(position: THREE.Vector3, heading: number, planet: THREE.Object3D): Whereabouts {
  const face = districtAt(position);
  const [x, y] = project(face, position);
  ahead.set(Math.sin(heading), 0, Math.cos(heading)).applyQuaternion(spin.copy(planet.quaternion).invert()).multiplyScalar(0.3).add(position);
  const [ax, ay] = project(face, ahead);
  return { face, x, y, turn: (Math.atan2(ax - x, y - ay) * 180) / Math.PI };
}
