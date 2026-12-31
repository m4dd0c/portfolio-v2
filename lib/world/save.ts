import * as THREE from "three";
import { R } from "./planet";

/** Raise the number whenever the shape below changes, or the map moves enough to strand people. */
const KEY = "tapri-place-1";

export type SavedCat = { p: THREE.Vector3; q: THREE.Quaternion; /** The way back to the player, so it never cuts through a wall */ trail: THREE.Vector3[] };
/** Everything is in the planet's own space, except the headings, which go with how the planet was `rolled`. */
export type Saved = { p: THREE.Vector3; rolled: THREE.Quaternion; heading: number; yaw: number; /** Null while it is still asleep on the scooter */ cat: SavedCat | null };

const pack = (v: THREE.Vector3 | THREE.Quaternion) => v.toArray().map((n) => Math.round(n * 1e4) / 1e4);

const numbers = (value: unknown, count: number) => {
  if (!Array.isArray(value) || value.length !== count || !value.every(Number.isFinite)) throw new Error("Not a place");
  return value as number[];
};
const point = (value: unknown) => {
  const p = new THREE.Vector3().fromArray(numbers(value, 3));
  if (p.length() < R - 5 || p.length() > R + 15) throw new Error("Not on the planet");
  return p;
};
const rotation = (value: unknown) => {
  const q = new THREE.Quaternion().fromArray(numbers(value, 4));
  if (q.length() < 0.5) throw new Error("Not a rotation");
  return q.normalize();
};

/** Where the visitor left off, or null for a first visit. Anything unreadable counts as a first visit. */
export function recall(): Saved | null {
  try {
    const kept = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (!kept) return null;
    const [heading, yaw] = numbers(kept.facing, 2);
    const cat = kept.cat && { p: point(kept.cat.p), q: rotation(kept.cat.q), trail: (kept.cat.trail as unknown[]).map(point) };
    return { p: point(kept.p), rolled: rotation(kept.rolled), heading, yaw, cat };
  } catch {
    return null;
  }
}

/** Storage can be full or switched off, and then the place simply isn't kept. */
export function keep({ p, rolled, heading, yaw, cat }: Saved) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ p: pack(p), rolled: pack(rolled), facing: [heading, yaw], cat: cat && { p: pack(cat.p), q: pack(cat.q), trail: cat.trail.map(pack) } }));
  } catch {}
}

export function forget() {
  try {
    localStorage.removeItem(KEY);
  } catch {}
}
