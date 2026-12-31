import { bench, BLUE, CREAM, DARK, house, type House, lampPost, MAROON, MUSTARD, RED, STEEL, TEAL, TEAL_DARK, WOOD } from "./parts";
import { toPlanet } from "./planet";
import { shoreAt } from "./shore";
import type { Site } from "./site";
import { charpai, cycle, dog, garland, laundry, rangoli, sacks, thela } from "./street";

const PLASTERS = ["#cf8f6a", TEAL, "#e9b468", "#b98a94", "#7f9fb0", "#e0a66c", "#d18f7e", "#9fb08a", "#cf8f8a"];
const SHUTTERS = ["#7ea3b5", "#8fb08a", "#b5949a", "#a9a3b5"];
const AWNINGS = [RED, MUSTARD, BLUE, CREAM];

/** A house whose colours come from its number, so rows look mixed but never change. */
export function home(site: Site, n: number, x: number, z: number, turn: number, w: number, d: number, h: number, shop?: string, y = 0) {
  const o: House = {
    w, d, h, shop,
    color: PLASTERS[n % PLASTERS.length],
    accent: [MAROON, TEAL_DARK, "#7a3b6b"][n % 3],
    awning: shop && n % 4 !== 3 ? AWNINGS[n % 4] : undefined,
    shutter: SHUTTERS[n % 4],
    tank: n % 3 === 1,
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

/** Shop street with a tight gully crossing it. Later, each shutter can open onto a project. */
export function buildBazaar(site: Site) {
  const { props } = site;
  // A dress shop, tapes, biscuits, an optician, a bakery and a watchmaker…
  const north = ["LOOKING LIKE A WOW", "कैसेट घर", "₹10 वाला बिस्कुट", "देख रहा है बिनोद", "प्रशांत CROISSANT", "अपना टाइम आएगा"];
  // …a photographer, a cycle garage, spices, pots and pans, exam books and radios.
  const south = ["SIDE SMILE STUDIO", "स्टार गैरेज", "स्वादानुसार मसाले", "रसोड़े में कौन था", "पढ़ो लिखो IAS बनो", "मोये मोये RADIO"];
  [-15.2, -10, -4.7, 4.7, 10, 15.2].forEach((x, i) => {
    const w = Math.abs(x) > 15 ? 4.4 : 5.1;
    home(site, i, x, -6.5, 0, w, 5, [5.6, 4.4, 6.4, 7.0, 4.8, 6.2][i], north[i]);
    home(site, i + 5, x, 6.5, Math.PI, w, 5, [6.6, 5.4, 4.6, 5.8, 7.2, 4.6][i], south[i]);
  });
  // The gully: houses lean in on both sides
  [-1, 1].forEach((s, i) => {
    [-1, 1].forEach((e, j) => {
      home(site, 11 + i * 2 + j, s * 4.4, e * 13, -s * (Math.PI / 2), 5.4, 4.5, 5.6 + ((i + j) % 2) * 1.2, ["सो ब्यूटीफुल", undefined, undefined, "सो एलिगेंट"][i * 2 + j]);
      home(site, 15 + i * 2 + j, s * 10.6, e * 12.6, e > 0 ? Math.PI : 0, 5.6, 5, 5 + ((i * 2 + j) % 3));
      laundry(site, -2.1, e * (11.4 + i * 2.8), 2.1, e * (11.6 + i * 2.8), 4.1 + i * 0.5, i * 3 + j);
      lampPost(site, s * 17.6, e * 3.7, e > 0 ? Math.PI / 2 : -Math.PI / 2);
    });
  });

  // Bunting across the road
  for (const x of [-12.6, -7.3, 7.3, 12.6]) {
    props.wire([x, 4.2, -4.1], [x, 4.2, 4.1], 0.6);
    for (let i = 1; i < 10; i++) {
      const t = i / 10;
      props.cut([[-0.16, 0], [0.16, 0], [0, -0.3]], 0.01, [RED, MUSTARD, TEAL, CREAM][i % 4], { at: [x, 4.2 - 0.6 * (1 - (2 * t - 1) ** 2), -4.1 + 8.2 * t], rot: [0, Math.PI / 2, 0], ink: 0.6 });
    }
  }
  thela(site, 1.2, -5.2, -Math.PI / 2, "flowers");
  thela(site, -13.4, 3.1, Math.PI, "fruit");
  thela(site, 7.4, 3.1, Math.PI, "panipuri");
  thela(site, 12.8, -3.1, 0, "coconut");
  sacks(site, -4.6, -3.5, 0);
  sacks(site, -5.0, 3.55, Math.PI);
  cycle(site, -9.2, 3.45, 0);
  cycle(site, 1.55, 12.2, Math.PI / 2, RED);
  dog(site, 9, -3.2, 0.3);
  rangoli(site, 0, -9.4, 0.85);
  charpai(site, -1.35, 9.2, Math.PI / 2);
  // The cypher circle, at the far end of the gully
  for (const [r, color, y] of [[1.5, MUSTARD, 0.045], [1.22, "#7a3b6b", 0.062]] as const) props.tube(r, r, 0.02, color, { at: [0, y, -12.6], ink: 0.5 }, 40);
  // Two radios on opposite sides. For Biggie and 2Pac.
  for (const [x, turn, color] of [[-1.3, 0.5, RED], [1.3, -0.5, BLUE]] as const) {
    site.group(x, -14.2, turn, () => {
      props.box(0.9, 0.4, 0.5, WOOD, { at: [0, 0.2, 0] }).soft(0.95, 0.5, 0.26, 0.05, color, { at: [0, 0.66, 0] });
      for (const s of [-1, 1]) props.tube(0.17, 0.17, 0.04, DARK, { at: [s * 0.28, 0.64, 0.14], rot: [Math.PI / 2, 0, 0] }).tube(0.07, 0.07, 0.05, STEEL, { at: [s * 0.28, 0.64, 0.15], rot: [Math.PI / 2, 0, 0] });
      props.box(0.2, 0.1, 0.03, CREAM, { at: [0, 0.76, 0.14] }).line([[-0.35, 0.9, 0], [-0.3, 1.05, 0], [0.3, 1.05, 0], [0.35, 0.9, 0]], 0.02, STEEL);
      site.block(0, 0, 0.95, 0.5, 0.95);
    });
  }
  // Where the gully meets the water, somewhere to sit and look at it
  for (const e of [-1, 1]) bench(site, 0, e * 15.4, e > 0 ? 0 : Math.PI);
  garland(site, [-2.1, 3.2, -9.05], [2.1, 3.2, -9.05], 4);
  garland(site, [-2.1, 3.2, 9.05], [2.1, 3.2, 9.05], 4);
}
