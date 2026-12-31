import * as THREE from "three";
import { pot } from "./green";
import { LANE } from "./layout";
import { CREAM, MUSTARD, TEAL_DARK, WOOD } from "./parts";
import { PARK, TAPRI, toFlat, toPlanet } from "./planet";
import { strip } from "./road";
import { text } from "./signs";
import type { Site } from "./site";

type Point = [number, number];
const SLAB = "#d8c0a6";
/** Where the tapri ends and the park begins. */
const BORDER = -17.2;

/** From the road, between the buildings. */
export const laneOut: Point[] = [[LANE, 0.35], [LANE, BORDER]];
/** The rest of the way in the park's own metres, curving round to the gate. */
export const laneIn = (): Point[] => {
  const from = toFlat(PARK, toPlanet(TAPRI, LANE, BORDER));
  return new THREE.CatmullRomCurve3([[from.x, from.z], [6.1, 15.4], [4.3, 14], [1.6, 13.3], [0.15, 12.3], [0, 11.3]].map(([x, z]) => new THREE.Vector3(x, 0, z)))
    .getPoints(28).map((p): Point => [p.x, p.z]);
};

/** The way to the garden: slabs from the main road, under a board, down the lane and up to the park gate. */
export function buildLane(tapri: Site, park: Site, slabs: THREE.Material) {
  const lay = (site: Site, line: Point[], half: number, y: number) => {
    const mesh = new THREE.Mesh(strip(line, -half, half, y, SLAB), slabs);
    mesh.receiveShadow = true;
    site.place(mesh, 0.9);
  };
  // Up on to the footpath and down again
  lay(tapri, [[LANE, 0.35], [LANE, -0.86]], 1.1, 0.026);
  lay(tapri, [[LANE, -0.84], [LANE, -5.86]], 1.1, 0.166);
  lay(tapri, [[LANE, -5.84], [LANE, BORDER - 0.05]], 1.1, 0.026);
  tapri.clear.push([LANE, -10, 3.2, 17]);
  const curve = laneIn();
  lay(park, curve, 1.1, 0.026);
  for (const [x, z] of curve) park.clear.push([x, z, 2.6, 2.6]);

  const kit = tapri.props;
  const z = -4.85;
  for (const s of [-1, 1]) kit.box(0.16, 3.5, 0.16, WOOD, { at: [LANE + s * 1.32, 1.75, z] });
  kit.box(2.86, 0.86, 0.12, TEAL_DARK, { at: [LANE, 3.15, z] }).box(3, 0.1, 0.24, MUSTARD, { at: [LANE, 3.62, z] });
  tapri.sign(2.7, 0.78, { at: [LANE, 3.15, z + 0.07] }, (c, w, h, f) => {
    text(c, f, "मोहल्ला बाग़", w / 2, h * 0.36, h * 0.5, CREAM, w * 0.9);
    text(c, f, "↑  THIS WAY TO THE GARDEN", w / 2, h * 0.79, h * 0.22, MUSTARD, w * 0.92);
  });
  for (const [i, at] of [-7, -9.6, -11.3].entries()) pot(kit, 5.82, 0, at, 1.2, i * 2 + 1);
}
