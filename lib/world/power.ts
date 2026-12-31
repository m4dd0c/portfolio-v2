import { type Kit, type Vec3 } from "./kit";
import { VERGE, bend } from "./road";
import { occupied } from "./physics";
import { districtAt, districts, HILL, MARKET, OLD_TOWN, R, TAPRI, toFlat, toPlanet } from "./planet";
import { room, type Site } from "./site";
import { bankAt, heightAt } from "./water";

/** Insulators along a cross-arm, in metres from the pole. */
export const PINS = [-0.7, -0.35, 0.35, 0.7];
/** The pole by the tapri, with the famous tangle, is part of the line too. */
export const TAPRI_POLE = { x: -3, z: -0.75, height: 6.65 };

type Pole = { k: number; x: number; z: number; /** Height of the insulators, and how far below them the second row is. */ y: number; gap: number };

function pole(kit: Kit, h: number) {
  kit.tube(0.085, 0.13, h, "#a8949c", { at: [0, h / 2, 0] }, 10);
  for (const y of [h - 0.4, h - 1]) {
    kit.box(0.09, 0.09, 1.6, "#6b5a68", { at: [0, y, 0] });
    for (const z of PINS) kit.tube(0.035, 0.05, 0.13, "#f6e3c0", { at: [0, y + 0.11, z] }, 8);
  }
}

/**
 * How far below the flat line between its ends a wire hangs, `t` of the way along.
 * Wrapping lifts the middle of anything long: over 15 m that is more than a metre, enough to
 * pull a slack wire straight. So that comes off first, and `sag` is what is really seen.
 */
const drop = (a: Vec3, b: Vec3, sag: number, t: number) => {
  const turned = Math.hypot(b[0] - a[0], b[2] - a[2]) / R;
  return 4 * t * (1 - t) * (sag + ((R + (a[1] + b[1]) / 2) * turned ** 2) / 8);
};
const along = (a: Vec3, b: Vec3, sag: number, t: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - drop(a, b, sag, t), a[2] + (b[2] - a[2]) * t];

/** A long wire between two points on a district's paper, with a sag that survives the wrapping. */
export function hang(kit: Kit, a: Vec3, b: Vec3, sag: number) {
  kit.line(Array.from({ length: 13 }, (_, i) => along(a, b, sag, i / 12)), 0.012, "#33232f", { ink: 0 }, 32);
}

/** Poles all the way round the ring road, on the same side, every wire running from one to the next until the loop closes. */
export function buildPowerLine(sites: Site[]) {
  const poles: Pole[] = [];
  for (const [k, wanted] of [[TAPRI, [-13, null, 9.4, 16]], [MARKET, [-12.9, 1.9, 12.7]], [OLD_TOWN, [-14.1, -8.6, 5.6, 14.1]], [HILL, [-13.5, -5.4, 7.6, 15]]] as const) {
    const site = sites[k];
    for (const x0 of wanted) {
      if (x0 === null) {
        poles.push({ k, x: TAPRI_POLE.x, z: TAPRI_POLE.z, y: TAPRI_POLE.height + 0.17, gap: 0.45 });
        continue;
      }
      let best: { x: number; z: number; cost: number } | null = null;
      for (let dx = -3; dx <= 3; dx += 0.25) for (let off = VERGE + 0.45; off < VERGE + 2.4; off += 0.15) for (const side of [-1, 1]) {
        const x = x0 + dx, z = districts[k].oz + bend(k, x) + side * off;
        const cost = Math.abs(dx) + off + (side > 0 ? 6 : 0);
        if ((best && cost >= best.cost) || room(site, x, z) < 0.3 || bankAt(toPlanet(k, x, z)) < 0.8) continue;
        best = { x, z, cost };
      }
      if (!best) continue;
      const { x, z } = best, h = 6.9, ground = heightAt(toPlanet(k, x, z));
      site.group(x, z, 0, () => {
        pole(site.props, h);
        site.block(0, 0, 0.26, 0.26, h);
      }, ground);
      site.clear.push([x, z, 1.4, 1.4]);
      poles.push({ k, x, z, y: ground + h - 0.23, gap: 0.6 });
    }
  }
  // Tree crowns are the square ones up high, and a wire may well pass through leaves.
  const inTheWay = sites.map((site) => [...site.solids, ...site.overhead.filter((s) => s.hx !== s.hz || s.top < 3.5)]);
  /** Is there a hand's breadth of air under the whole wire? */
  const clear = (k: number, a: Vec3, b: Vec3, sag: number) => {
    for (let t = 0.06; t < 0.95; t += 0.02) {
      const [x, y, z] = along(a, b, sag, t), p = toPlanet(k, x, z, y), there = districtAt(p), flat = toFlat(there, p);
      if (occupied(flat.x, flat.y - 0.1, flat.z, inTheWay[there], 0.06)) return false;
    }
    return true;
  };
  let n = 0;
  poles.forEach((a, i) => {
    const b = poles[(i + 1) % poles.length];
    for (const pin of PINS) for (const row of [0, 1]) {
      if (row && Math.abs(pin) < 0.5) continue;
      // The next pole may belong to the next district: find it on this one's paper.
      const end = toFlat(a.k, toPlanet(b.k, b.x, b.z + pin, b.y - row * b.gap));
      const start: Vec3 = [a.x, a.y - row * a.gap, a.z + pin];
      const to: Vec3 = [end.x, end.y, end.z];
      // Every wire was put up by somebody else, so no two are equally slack.
      let sag = Math.hypot(to[0] - start[0], to[2] - start[2]) * (0.085 + 0.02 * Math.sin(n++ * 2.4) + row * 0.01);
      while (sag > 0.15 && !clear(a.k, start, to, sag)) sag *= 0.85;
      hang(sites[a.k].props, start, to, sag);
    }
  });
  return poles;
}
