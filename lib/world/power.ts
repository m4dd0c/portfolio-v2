import { type Kit, type Vec3 } from "./kit";
import { VERGE, bend } from "./road";
import { districts, HILL, MARKET, OLD_TOWN, TAPRI, toFlat, toPlanet } from "./planet";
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

/** Poles all the way round the ring road, on the same side, every wire running from one to the next until the loop closes. */
export function buildPowerLine(sites: Site[]) {
  const poles: Pole[] = [];
  for (const [k, wanted] of [[TAPRI, [-13, null, 6, 14.5]], [MARKET, [-14.1, -4.7, 4.7, 14.1]], [OLD_TOWN, [-14.1, -4.7, 4.7, 14.1]], [HILL, [-13.5, -5.4, 7.6, 15]]] as const) {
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
  poles.forEach((a, i) => {
    const b = poles[(i + 1) % poles.length];
    for (const pin of PINS) for (const row of [0, 1]) {
      if (row && Math.abs(pin) < 0.5) continue;
      // The next pole may belong to the next district: find it on this one's paper.
      const end = toFlat(a.k, toPlanet(b.k, b.x, b.z + pin, b.y - row * b.gap));
      const start: Vec3 = [a.x, a.y - row * a.gap, a.z + pin];
      sites[a.k].props.wire(start, [end.x, end.y, end.z], 0.45 + row * 0.15 + Math.abs(pin) * 0.1);
    }
  });
  return poles;
}
