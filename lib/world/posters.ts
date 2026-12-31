import * as THREE from "three";
import { toon } from "./materials";
import { text } from "./signs";

/** The posters pasted all over the mohalla: desi memes, drawn as things and never as faces. */
type Art = (c: CanvasRenderingContext2D) => void;
type Poster = { paper: string; ink: string; top: string; bottom: string; art: Art };

const INK = "#3a1f33", CREAM = "#f6e3c0", MUSTARD = "#f2b632", RED = "#c8453c", MAROON = "#8e2f3b", TEAL = "#5fa39a", TEAL_DARK = "#2f6b68", BLUE = "#3d78a8", PINK = "#e07a9a";
/** One poster is 300 × 420 on the sheet. */
const W = 300, H = 420, COLUMNS = 6;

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
  { paper: "#a9c7d0", ink: INK, top: "₹10 वाला बिस्कुट", bottom: "कितने का है जी?", art: (c) => {
    c.beginPath();
    c.roundRect(50, 35, 200, 140, 18);
    painted(c, "#e2a95c");
    for (let i = 0; i < 15; i++) blob(c, "#b9793a", 86 + (i % 5) * 32, 67 + Math.floor(i / 5) * 38, 4);
  } },
  { paper: MUSTARD, ink: MAROON, top: "पैसा DOUBLE", bottom: "PROBLEM भी DOUBLE", art: (c) => {
    for (const [x, y] of [[95, 150], [95, 128], [95, 106], [200, 150], [200, 128], [200, 106], [200, 84], [200, 62], [200, 40]]) blob(c, y % 44 ? "#ffd86b" : "#f3c24a", x, y, 46, 17);
    word(c, "₹", 200, 40, 26, INK);
    word(c, "₹", 95, 106, 26, INK);
  } },
  { paper: MAROON, ink: CREAM, top: "रसोड़े में", bottom: "कौन था?", art: (c) => {
    c.beginPath();
    c.roundRect(75, 75, 140, 105, 26);
    painted(c, "#c9c6cf");
    shape(c, INK, [[208, 92], [266, 84], [266, 102], [208, 110]]);
    blob(c, "#dedbe2", 145, 76, 74, 16);
    shape(c, RED, [[135, 42], [155, 42], [158, 62], [132, 62]]);
    stroke(c, [[120, 34], [110, 18], [122, 4]]);
    stroke(c, [[172, 34], [182, 18], [170, 4]]);
  } },
  { paper: PINK, ink: "#fffaf0", top: "SO BEAUTIFUL", bottom: "JUST LIKE A WOW", art: (c) => {
    shape(c, MUSTARD, [[118, 20], [135, 34], [165, 34], [182, 20], [212, 48], [192, 72], [184, 66], [222, 186], [78, 186], [116, 66], [108, 72], [88, 48]]);
    stroke(c, [[84, 165], [216, 165]]);
    for (let i = 0; i < 6; i++) blob(c, RED, 106 + (i % 3) * 44, 105 + Math.floor(i / 3) * 36, 6);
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
  { paper: "#4b3a55", ink: "#a9c7d0", top: "मोये मोये", bottom: "ये दुख ख़त्म क्यों नहीं होता", art: (c) => {
    c.beginPath();
    c.moveTo(75, 118);
    c.bezierCurveTo(25, 110, 45, 50, 95, 62);
    c.bezierCurveTo(105, 5, 185, 5, 200, 55);
    c.bezierCurveTo(260, 40, 275, 112, 225, 118);
    c.closePath();
    painted(c, "#c9c6cf");
    for (let i = 0; i < 5; i++) stroke(c, [[90 + i * 32, 138], [80 + i * 32, 172]]);
  } },
  { paper: "#f0a35c", ink: INK, top: "SIX SEVEN", bottom: "मतलब? पता नहीं", art: (c) => {
    word(c, "6", 98, 122, 170, "#fffaf0", -0.16);
    word(c, "7", 208, 92, 170, MAROON, 0.16);
  } },
  { paper: "#fbedcb", ink: "#9a5f3c", top: "प्रशांत", bottom: "NOT CROISSANT", art: (c) => {
    for (const [x, y, r, t] of [[62, 142, 26, 0.9], [238, 142, 26, -0.9], [98, 98, 38, 0.5], [202, 98, 38, -0.5], [150, 80, 46, 0]]) blob(c, r > 40 ? "#e8a552" : "#d98f3f", x, y, r, r * 1.05, t);
    stroke(c, [[128, 52], [138, 112]]);
    stroke(c, [[172, 52], [162, 112]]);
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
];
export const POSTER_COUNT = POSTERS.length;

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
