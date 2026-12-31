import * as THREE from "three";
import { deckAt, hillAt } from "./land";
import { HILL, toFlat } from "./planet";
import { seaAt, shoreAt } from "./shore";

/** How deep the river and the pond are: just below the knee. */
export const DEPTH = 0.32;
/** How much further down the sea goes, a few metres out. */
const DEEPER = 1.35;
/** How far under the surface the feet of a swimmer hang. The physics treat this as the ground, so nobody sinks. */
export const FLOAT = 1.26;

/** The hill's flat metres, or null on the far side of the planet. The rock spills over into the park, so this ignores districts. */
const onHill = (p: THREE.Vector3) => (p.x > -0.2 * p.length() ? null : toFlat(HILL, p));

/** Metres to the nearest water: sea, river or pond. Negative in the water, except on the bridge over it. */
export function bankAt(p: THREE.Vector3) {
  const flat = onHill(p);
  return flat && deckAt(flat.x, flat.z) > 0 ? Infinity : shoreAt(p);
}

/** Height of the bare land: 0 everywhere except on the hill and the road's bridge. */
export function heightAt(p: THREE.Vector3) {
  const flat = onHill(p);
  return flat ? Math.max(hillAt(flat.x, flat.z), deckAt(flat.x, flat.z)) : 0;
}

/** What feet stand on: hill, bridge, level ground, or the bed sloping away under the water. Out at sea it is the water that holds you up. */
export function bedAt(p: THREE.Vector3) {
  const height = heightAt(p);
  if (height > 0) return height;
  const bank = shoreAt(p);
  if (bank > 0) return 0;
  return Math.max(-FLOAT, -DEPTH * THREE.MathUtils.smoothstep(-bank, 0, 0.7) - DEEPER * THREE.MathUtils.smoothstep(-seaAt(p), 0.6, 3.6));
}
