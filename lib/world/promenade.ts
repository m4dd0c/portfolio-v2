import { toPlanet, SEASIDE } from "./planet";
import { shoreAt } from "./shore";

/** Where the bay begins, in the seaside's flat metres. */
function waterline(x: number) {
  let land = -2, sea = 13;
  for (let i = 0; i < 24; i++) {
    const z = (land + sea) / 2;
    if (shoreAt(toPlanet(SEASIDE, x, z)) > 0) land = z;
    else sea = z;
  }
  return (land + sea) / 2;
}

/** A spot `inland` metres back from the water's edge, and the turn that faces out to sea. */
export function alongSea(x: number, inland: number) {
  const z = waterline(x);
  const slope = (waterline(x + 0.2) - waterline(x - 0.2)) / 0.4;
  const length = Math.hypot(1, slope);
  const nx = -slope / length, nz = 1 / length;
  return { x: x - nx * inland, z: z - nz * inland, turn: Math.atan2(nx, nz) };
}

/** How much sand there is in front of the promenade. */
export const BEACH = 3.05;
/** The same, counted from the foot of the promenade instead of from the water. */
export const alongWall = (x: number, inland: number) => alongSea(x, inland + BEACH);

/** The path: along the bay behind the wall, then off at either end to the hill and to the market. */
export function promenade(): [number, number][] {
  const middle = Array.from({ length: 27 }, (_, i) => alongWall(-13 + i, 2.3)).map((p): [number, number] => [p.x, p.z]);
  return [[-18.85, 0], ...middle, [18.85, 0]];
}
