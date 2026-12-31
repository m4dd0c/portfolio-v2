import * as THREE from "three";
import { deckAt, hillAt } from "./land";
import { districtAt, HILL, SEASIDE, toFlat } from "./planet";
import { inland, seaAt, shoreAt } from "./shore";

export const RIM = { width: 0.32, height: 0.15 };
/** How deep the river and the pond are: just below the knee. */
export const DEPTH = 0.32;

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
  return bank > 0 ? top : THREE.MathUtils.lerp(top, -DEPTH, THREE.MathUtils.smoothstep(-bank, 0, 0.7));
}

/** As close to the sea as anyone gets, in metres. */
export const WALL = 0.12;

/** An unseen wall along the sea: anything past it is set back on the shore. Returns the way inland if it was needed. */
export function stopAtSea(p: THREE.Vector3) {
  if (seaAt(p) >= WALL) return null;
  const flat = onHill(p);
  if (flat && deckAt(flat.x, flat.z) > 0) return null;
  const height = p.length();
  // The shore curves, so one push may land a little short.
  for (let i = 0; i < 3; i++) {
    const past = WALL - seaAt(p);
    if (past <= 1e-4) break;
    p.addScaledVector(inland(p, BACK, seaAt), past).setLength(height);
  }
  return BACK;
}
const BACK = new THREE.Vector3();
