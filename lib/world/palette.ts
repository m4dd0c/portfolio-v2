import { MARKET, OLD_TOWN, SEASIDE } from "./planet";

/**
 * The colours one district is built from. Walls are mostly quiet; every building gets exactly one
 * loud thing. Orange-red is left out on purpose: it belongs to people and to places you can enter.
 */
export type Palette = {
  walls: string[];
  /** Window frames, skirtings and railings. */
  trims: string[];
  /** Sign boards: the board, then its letters. */
  boards: [string, string][];
  /** For the door, the awning or the sign; never more than one of them on the same house. */
  loud: string[];
  shutters: string[];
  /** Washing. */
  cloth: string[];
};

const LIMEWASH = "#efe6d6", CEMENT = "#aaa6a1", PLASTER = "#d3c2ab", CREAM = "#f6e3c0";

const market: Palette = {
  walls: [LIMEWASH, CEMENT, "#c9a68c", "#e4d9c6", "#bcb6ac", "#93a7a3", PLASTER, "#9d9a98", "#c7a79f"],
  trims: ["#5d4a4c", "#6b5a52", "#4c5557"],
  boards: [["#7d2f3a", CREAM], ["#6b2a3c", CREAM], ["#8a3b3a", CREAM]],
  loud: ["#eeb033", "#e8a62e"],
  shutters: ["#a3a6a8", "#b3aca0", "#8f9a9d"],
  cloth: [LIMEWASH, "#b7bcc0", "#eeb033", "#d9cdbb"],
};
const oldTown: Palette = {
  walls: ["#e3bfae", CREAM, "#d9b3a2", "#ecd3b8", "#cfa896", "#e9cdbd", "#f0dfc4", "#d3b5a8", "#dcc3a6"],
  trims: ["#7a4a44", "#6d5148", "#8a5a4c"],
  boards: [["#7a3d38", CREAM], ["#5f4a45", CREAM]],
  loud: ["#f09a35", "#eda23e"],
  shutters: ["#b9a497", "#a8968e", "#c4ae98"],
  cloth: [CREAM, "#e3bfae", "#f09a35", "#cdb9ac"],
};
const seaside: Palette = {
  walls: ["#f3e6cb", "#bfd8c6", "#efdcc0", "#cfe0d0", "#e9d6bd"],
  trims: ["#4f8580", "#6f9a93"],
  boards: [["#2f6b68", CREAM], ["#3d7f7c", CREAM]],
  loud: ["#eab04a", "#7fc0b6"],
  shutters: ["#a9c4bb", "#c9c3b0"],
  cloth: [CREAM, "#bfd8c6", "#eab04a"],
};

export const PALETTES: Record<number, Palette> = { [MARKET]: market, [OLD_TOWN]: oldTown, [SEASIDE]: seaside };
