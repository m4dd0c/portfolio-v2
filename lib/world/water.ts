import * as THREE from "three";
import { deckAt, hillAt } from "./land";
import { districtAt, HILL, SEASIDE, toFlat } from "./planet";
import { shoreAt } from "./shore";

export const RIM = { width: 0.32, height: 0.15 };
/** Deep enough that only head and shoulders stay dry. */
export const DEPTH = 1.25;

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

/** Whether the water here has a sandy edge rather than a stone one. */
export const isNatural = (k: number) => k === HILL || k === SEASIDE;

/** What feet stand on: hill, bridge, stone rim, or the bed sloping away under the water. */
export function bedAt(p: THREE.Vector3) {
  const height = heightAt(p);
  if (height > 0) return height;
  const bank = shoreAt(p);
  if (bank > RIM.width) return 0;
  const top = isNatural(districtAt(p)) ? 0 : RIM.height;
  return bank > 0 ? top : THREE.MathUtils.lerp(top, -DEPTH, THREE.MathUtils.smoothstep(-bank, 0, DEPTH * 0.9));
}
