import * as THREE from "three";
import { brookBank, hillAt, plungeBank } from "./land";
import { districtAt, HILL, toFlat } from "./planet";
import { shoreAt } from "./shore";

export const RIM = { width: 0.32, height: 0.15 };
/** Deep enough that only head and shoulders stay dry. */
export const DEPTH = 1.25;
const PADDLE = 0.4;

/** Metres to the nearest water: the sea, the pool under the falls, or the brook. Negative in the water. */
export function bankAt(p: THREE.Vector3) {
  const sea = shoreAt(p);
  if (districtAt(p) !== HILL) return sea;
  const { x, z } = toFlat(HILL, p);
  return Math.min(sea, plungeBank(x, z), brookBank(x, z));
}

/** Height of the bare land: 0 everywhere except on the hill. */
export function heightAt(p: THREE.Vector3) {
  if (districtAt(p) !== HILL) return 0;
  const { x, z } = toFlat(HILL, p);
  return hillAt(x, z);
}

const slope = (top: number, depth: number, bank: number) => THREE.MathUtils.lerp(top, -depth, THREE.MathUtils.smoothstep(-bank, 0, depth * 0.9));

/** What feet stand on: hill, stone rim, or the bed sloping away under the water. */
export function bedAt(p: THREE.Vector3) {
  const sea = shoreAt(p);
  if (sea < 0) return slope(RIM.height, DEPTH, sea);
  if (districtAt(p) === HILL) {
    const { x, z } = toFlat(HILL, p);
    const plunge = plungeBank(x, z), brook = brookBank(x, z);
    if (plunge < 0) return Math.max(hillAt(x, z), slope(0, DEPTH, plunge));
    if (brook < 0) return slope(0, PADDLE, brook);
    const hill = hillAt(x, z);
    if (hill > 0) return hill;
  }
  return sea < RIM.width ? RIM.height : 0;
}

