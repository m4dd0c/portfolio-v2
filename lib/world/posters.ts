import * as THREE from "three";
import { toon } from "./materials";
import { text } from "./signs";

/** The posters pasted all over the mohalla, drawn as things and never as faces. First the references, then the neighbours' own notices. */
type Art = (c: CanvasRenderingContext2D) => void;
type Poster = { paper: string; ink: string; top: string; bottom: string; art: Art };

const INK = "#3a1f33", CREAM = "#f6e3c0", MUSTARD = "#f2b632", RED = "#c8453c", MAROON = "#8e2f3b", TEAL = "#5fa39a", TEAL_DARK = "#2f6b68", BLUE = "#3d78a8", PINK = "#e07a9a";
/** One poster is 300 × 420 on the sheet. */
const W = 300, H = 420, COLUMNS = 7;

/** Fills and outlines the current path. */
const painted = (c: CanvasRenderingContext2D, fill: string) => {
  c.fillStyle = fill;
  c.fill();
  c.stroke();
};
const shape = (c: CanvasRenderingContext2D, fill: string, points: [number, number][]) => {
  c.beginPath();
  points.forEach(([x, y]) => c.lineTo(x, y));
  c.closePath();
  painted(c, fill);
};
const blob = (c: CanvasRenderingContext2D, fill: string, x: number, y: number, rx: number, ry = rx, turn = 0) => {
  c.beginPath();
  c.ellipse(x, y, rx, ry, turn, 0, 7);
  painted(c, fill);
};
const stroke = (c: CanvasRenderingContext2D, points: [number, number][]) => {
  c.beginPath();
  points.forEach(([x, y]) => c.lineTo(x, y));
  c.stroke();
};
const word = (c: CanvasRenderingContext2D, value: string, x: number, y: number, size: number, color: string, turn = 0) => {
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  text(c, font, value, 0, 0, size, color, 280);
  c.restore();
};
let font = "sans-serif";

// Art is drawn in a 300 × 210 window between the two lines of text.
const POSTERS: Poster[] = [
  { paper: CREAM, ink: MAROON, top: "देख रहा है?", bottom: "MISSING: BINOD", art: (c) => {
    for (const x of [92, 208]) {
      blob(c, "#fffaf0", x, 105, 46, 52);
      blob(c, INK, x + 14, 112, 17, 20);
      stroke(c, [[x - 48, 40], [x + 40, 28]]);
    }
  } },
  { paper: MUSTARD, ink: MAROON, top: "पैसा DOUBLE", bottom: "PROBLEM भी DOUBLE", art: (c) => {
    for (const [x, y] of [[95, 150], [95, 128], [95, 106], [200, 150], [200, 128], [200, 106], [200, 84], [200, 62], [200, 40]]) blob(c, y % 44 ? "#ffd86b" : "#f3c24a", x, y, 46, 17);
    word(c, "₹", 200, 40, 26, INK);
    word(c, "₹", 95, 106, 26, INK);
  } },
  { paper: TEAL, ink: "#fffaf0", top: "जल लीजिए", bottom: "थक गए होंगे", art: (c) => {
    shape(c, "#e8f4f2", [[105, 15], [195, 15], [182, 175], [118, 175]]);
    shape(c, "#7fbcd0", [[110, 65], [190, 65], [181, 173], [119, 173]]);
    blob(c, "#c9c6cf", 150, 184, 105, 15);
  } },
  { paper: BLUE, ink: CREAM, top: "SECURITY भर्ती", bottom: "1 पद · 1 करोड़ फ़ॉर्म", art: (c) => {
    blob(c, "#4d3b58", 150, 78, 88, 52);
    shape(c, "#4d3b58", [[72, 95], [228, 95], [222, 135], [78, 135]]);
    blob(c, INK, 150, 143, 92, 19);
    shape(c, MUSTARD, [[150, 44], [160, 70], [187, 70], [165, 86], [173, 112], [150, 96], [127, 112], [135, 86], [113, 70], [140, 70]]);
  } },
  { paper: RED, ink: CREAM, top: "उठा ले रे देवा", bottom: "मेरे को नहीं!", art: (c) => {
    // Round glasses and a moustache are enough.
    for (const x of [95, 205]) blob(c, "#fffaf0", x, 82, 48);
    c.beginPath();
    c.arc(150, 88, 16, Math.PI, 0);
    c.stroke();
    c.beginPath();
    c.moveTo(150, 145);
    c.bezierCurveTo(120, 125, 85, 140, 70, 172);
    c.bezierCurveTo(105, 180, 135, 178, 150, 162);
    c.bezierCurveTo(165, 178, 195, 180, 230, 172);
    c.bezierCurveTo(215, 140, 180, 125, 150, 145);
    painted(c, INK);
  } },
  { paper: TEAL_DARK, ink: MUSTARD, top: "CHAI GPT", bottom: "हर सवाल का जवाब: चाय", art: (c) => {
    shape(c, "#c47a3d", [[102, 62], [198, 62], [184, 184], [116, 184]]);
    shape(c, "#f3ddb8", [[100, 44], [200, 44], [198, 68], [102, 68]]);
    stroke(c, [[126, 80], [132, 172]]);
    stroke(c, [[174, 80], [168, 172]]);
    stroke(c, [[135, 32], [126, 18], [137, 4]]);
    stroke(c, [[166, 32], [175, 18], [164, 4]]);
  } },
  // From here on, the neighbours' own
  { paper: CREAM, ink: BLUE, top: "चप्पल खोई है", bottom: "LEFT ONE ONLY. ₹20", art: (c) => {
    blob(c, BLUE, 150, 104, 58, 98, 0.32);
    blob(c, "#a9c7d0", 150, 104, 44, 84, 0.32);
    c.lineWidth = 13;
    stroke(c, [[104, 118], [164, 56], [200, 136]]);
  } },
  { paper: "#a9c7d0", ink: INK, top: "पानी आएगा", bottom: "5:10 से 5:14 तक", art: (c) => {
    shape(c, RED, [[92, 92], [208, 92], [192, 186], [108, 186]]);
    blob(c, "#e8f4f2", 150, 92, 58, 13);
    shape(c, "#c9c6cf", [[60, 14], [152, 14], [152, 44], [128, 44], [128, 32], [60, 32]]);
    blob(c, "#3d78a8", 140, 66, 6, 10);
  } },
  { paper: MUSTARD, ink: MAROON, top: "बिल्ली से सावधान", bottom: "मछली छुपा लें", art: (c) => {
    // What is left of dinner
    shape(c, "#fffaf0", [[42, 62], [84, 104], [42, 146]]);
    stroke(c, [[80, 104], [206, 104]]);
    for (let i = 0; i < 4; i++) stroke(c, [[104 + i * 26, 70 + i * 3], [112 + i * 26, 104], [104 + i * 26, 138 - i * 3]]);
    shape(c, "#fffaf0", [[204, 62], [264, 104], [204, 146]]);
    blob(c, INK, 224, 94, 6);
  } },
  { paper: "#fbedcb", ink: TEAL_DARK, top: "कूलर बिकाऊ है", bottom: "आवाज़ HELICOPTER जैसी", art: (c) => {
    shape(c, TEAL, [[72, 14], [228, 14], [228, 172], [72, 172]]);
    blob(c, "#e8f4f2", 150, 92, 62);
    for (let i = 0; i < 4; i++) blob(c, TEAL_DARK, 150 + Math.cos(i * 1.57 + 0.4) * 30, 92 + Math.sin(i * 1.57 + 0.4) * 30, 28, 11, i * 1.57 + 0.4);
    blob(c, MUSTARD, 150, 92, 9);
    stroke(c, [[88, 172], [82, 194]]);
    stroke(c, [[212, 172], [218, 194]]);
  } },
  { paper: PINK, ink: "#fffaf0", top: "हारमोनियम क्लास", bottom: "पड़ोसियों से माफ़ी", art: (c) => {
    shape(c, "#9a5f3c", [[58, 30], [242, 30], [250, 88], [50, 88]]);
    shape(c, MAROON, [[50, 88], [250, 88], [250, 178], [50, 178]]);
    shape(c, "#fffaf0", [[62, 102], [238, 102], [238, 146], [62, 146]]);
    for (let i = 1; i < 8; i++) stroke(c, [[62 + i * 22, 104], [62 + i * 22, 144]]);
    c.lineWidth = 11;
    for (const i of [1, 2, 4, 5, 6]) stroke(c, [[62 + i * 22, 106], [62 + i * 22, 122]]);
  } },
  { paper: TEAL_DARK, ink: CREAM, top: "छाता मिला है", bottom: "बारिश में लौटाएँगे", art: (c) => {
    c.beginPath();
    c.moveTo(48, 108);
    c.bezierCurveTo(62, 0, 238, 0, 252, 108);
    c.bezierCurveTo(226, 88, 206, 88, 184, 108);
    c.bezierCurveTo(166, 88, 136, 88, 116, 108);
    c.bezierCurveTo(94, 88, 72, 88, 48, 108);
    painted(c, RED);
    c.strokeStyle = MUSTARD;
    c.lineWidth = 9;
    c.beginPath();
    c.moveTo(150, 98);
    c.lineTo(150, 168);
    c.arc(166, 168, 16, Math.PI, 0, true);
    c.stroke();
  } },
  { paper: "#4b3a55", ink: MUSTARD, top: "रतजगा", bottom: "EARPLUGS ₹5", art: (c) => {
    // A loudspeaker, pointed at your window
    shape(c, "#c9c6cf", [[96, 78], [226, 18], [226, 172], [96, 116]]);
    blob(c, "#dedbe2", 226, 95, 22, 78);
    blob(c, INK, 228, 95, 9, 34);
    shape(c, RED, [[60, 76], [98, 76], [98, 118], [60, 118]]);
    stroke(c, [[122, 124], [122, 186]]);
  } },
  { paper: RED, ink: "#fffaf0", top: "LUDO फ़ाइनल", bottom: "दोस्ती अपने RISK पर", art: (c) => {
    shape(c, "#fffaf0", [[66, 14], [234, 14], [234, 182], [66, 182]]);
    for (const [x, y, color] of [[66, 14, MUSTARD], [170, 14, TEAL], [66, 118, BLUE], [170, 118, PINK]] as const) {
      shape(c, color, [[x, y], [x + 64, y], [x + 64, y + 64], [x, y + 64]]);
      blob(c, "#fffaf0", x + 32, y + 32, 17);
    }
    shape(c, MAROON, [[136, 84], [164, 84], [164, 112], [136, 112]]);
  } },
];
/** By name, for whoever hangs one by hand. */
export const PRINT = { binod: 0, double: 1, water: 2, security: 3, deva: 4, chai: 5, slipper: 6, tap: 7, cat: 8, cooler: 9, harmonium: 10, umbrella: 11, speaker: 12, ludo: 13 };
/** What goes on the side walls, in the order they are built. Each reference is up once in the whole mohalla; the local ones may come round again. */
export const WALL_POSTERS = [PRINT.slipper, PRINT.water, PRINT.cooler, PRINT.tap, PRINT.double, PRINT.speaker, PRINT.cat, PRINT.ludo, PRINT.umbrella, PRINT.security, PRINT.harmonium, PRINT.slipper, PRINT.tap, PRINT.deva, PRINT.cooler, PRINT.umbrella, PRINT.ludo, PRINT.harmonium, PRINT.cat, PRINT.speaker];

let sheet: { font: string; map: THREE.CanvasTexture } | null = null;

/** All of them on one picture, so a whole street of posters is a single draw. */
function print(family: string) {
  font = family;
  const canvas = document.createElement("canvas");
  canvas.width = W * COLUMNS;
  canvas.height = H * Math.ceil(POSTERS.length / COLUMNS);
  const c = canvas.getContext("2d")!;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.lineJoin = c.lineCap = "round";
  POSTERS.forEach((p, i) => {
    c.save();
    c.translate((i % COLUMNS) * W, Math.floor(i / COLUMNS) * H);
    c.beginPath();
    c.rect(0, 0, W, H);
    c.clip();
    c.fillStyle = p.paper;
    c.fillRect(0, 0, W, H);
    c.strokeStyle = p.ink;
    c.lineWidth = 5;
    c.setLineDash([26, 8, 15, 8]);
    c.strokeRect(13, 13, W - 26, H - 26);
    c.setLineDash([]);
    text(c, family, p.top, W / 2, 66, 58, p.ink, W - 52);
    text(c, family, p.bottom, W / 2, H - 56, 44, p.ink, W - 52);
    c.translate(0, 112);
    c.strokeStyle = INK;
    c.lineWidth = 6;
    p.art(c);
    c.restore();
  });
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

/** Every district's posters share one texture. */
export function posterMaterial(family: string) {
  if (sheet?.font !== family) sheet = { font: family, map: print(family) };
  return toon({ defines: { SIGN: "" }, uniforms: { uMap: { value: sheet.map } }, dissolve: true });
}

/** A flat sheet of paper showing poster `n`, facing +z. */
export function poster(n: number, height: number) {
  const geometry = new THREE.PlaneGeometry((height * W) / H, height);
  const rows = Math.ceil(POSTERS.length / COLUMNS), i = n % POSTERS.length;
  const uv = geometry.attributes.uv;
  for (let v = 0; v < uv.count; v++) uv.setXY(v, ((i % COLUMNS) + uv.getX(v)) / COLUMNS, 1 - (Math.floor(i / COLUMNS) + 1 - uv.getY(v)) / rows);
  return geometry;
}
