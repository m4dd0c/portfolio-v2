import { type House, house } from "./parts";
import { PALETTES } from "./palette";
import { toPlanet } from "./planet";
import { shoreAt } from "./shore";
import type { Site } from "./site";

/**
 * A house in its district's colours, picked by its number, so rows look mixed but never change.
 * `more` overrides anything, such as what is behind the shutter.
 */
export function home(site: Site, n: number, x: number, z: number, turn: number, w: number, d: number, h: number, shop?: string, y = 0, more: Partial<House> = {}) {
  const { walls, trims, boards, loud, shutters, cloth } = PALETTES[site.index];
  const bright = loud[n % loud.length];
  const o: House = {
    w, d, h, shop, cloth,
    color: walls[n % walls.length],
    accent: trims[n % trims.length],
    shutter: shutters[n % shutters.length],
    tank: n % 3 === 1,
    // One loud thing each: the sign, the awning or the door
    board: shop && n % 3 === 0 ? [bright, "#4a2636"] : boards[n % boards.length],
    awning: shop && n % 3 === 1 ? bright : undefined,
    door: bright,
    ...more,
  };
  // Houses by the water give up whatever floor space would stand in it.
  const c = Math.cos(turn), s = Math.sin(turn);
  const fit = (cx: number, cz: number, fw: number, fd: number) => {
    let worst = Infinity, side = 1;
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      const land = shoreAt(toPlanet(site.index, cx + (a * fw * c) / 2 + (b * fd * s) / 2, cz - (a * fw * s) / 2 + (b * fd * c) / 2));
      if (land < worst) [worst, side] = [land, a];
    }
    return { worst, side };
  };
  for (;;) {
    const { worst, side } = fit(x, z, o.w, o.d);
    if (worst > 0.55) break;
    if (o.w < 3 || o.d < 2.3) return;
    // Trim either the back or the side nearest the water, whichever helps more.
    const back = [x + 0.05 * s, z + 0.05 * c, o.w, o.d - 0.1] as const;
    const flank = [x - side * 0.05 * c, z + side * 0.05 * s, o.w - 0.1, o.d] as const;
    [x, z, o.w, o.d] = fit(...back).worst >= fit(...flank).worst ? back : flank;
  }
  house(site, x, z, turn, o, y);
}
