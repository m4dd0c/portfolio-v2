import { home } from "./districts";
import { shut } from "./fronts";
import { hillAt } from "./land";
import { CREAM, DARK, MAROON, MUSTARD, RED, STEEL, TEAL_DARK, WOOD } from "./parts";
import { text } from "./signs";
import type { Site } from "./site";
import { kiosk } from "./street";

/**
 * Ordinary street signs that mean one thing to the street and another to whoever listens to hip-hop.
 * Two rules: each must be a sensible sign for the spot it stands on, and nothing in the game ever explains it.
 */

type Line = [value: string, y: number, size: number, color?: string];

/** A bordered board of centred lines; `y` and `size` are shares of its height. */
function board(site: Site, w: number, h: number, at: [number, number, number], paper: string, ink: string, lines: Line[]) {
  site.props.box(w + 0.06, h + 0.06, 0.04, ink, { at: [at[0], at[1], at[2] - 0.026] });
  site.sign(w, h, { at }, (c, cw, ch, f) => {
    c.fillStyle = paper;
    c.fillRect(0, 0, cw, ch);
    c.strokeStyle = ink;
    c.lineWidth = Math.min(cw, ch) * 0.03;
    const gap = Math.min(cw, ch) * 0.06;
    c.strokeRect(gap, gap, cw - gap * 2, ch - gap * 2);
    for (const [value, y, size, color = ink] of lines) text(c, f, value, cw / 2, ch * y, ch * size, color, cw * 0.78);
  });
}

/** Seedhe Maut. A hill-road warning on the lip of the drop: bend for home, straight on for the other thing. */
export function cliffSign(site: Site, x: number, z: number, turn: number) {
  site.group(x, z, turn, () => {
    for (const s of [-1, 1]) site.props.tube(0.035, 0.035, 2.3, STEEL, { at: [s * 0.45, 1.15, -0.08] });
    site.props.box(1.46, 1.06, 0.05, DARK, { at: [0, 1.85, -0.03] });
    site.sign(1.4, 1, { at: [0, 1.85, 0.002] }, (c, w, h, f) => {
      c.fillStyle = MUSTARD;
      c.fillRect(0, 0, w, h);
      c.fillStyle = MAROON;
      c.fillRect(0, h * 0.46, w, h * 0.54);
      // Arrows: a bend to the left above, straight on below
      const arrow = (color: string, points: [number, number][], tip: [number, number], dx: number, dy: number) => {
        c.strokeStyle = c.fillStyle = color;
        c.lineWidth = h * 0.05;
        c.lineJoin = "round";
        c.beginPath();
        points.forEach(([px, py]) => c.lineTo(px * w, py * h));
        c.stroke();
        c.beginPath();
        const [tx, ty] = [tip[0] * w, tip[1] * h], r = h * 0.085;
        c.moveTo(tx + dx * r * 1.2, ty + dy * r * 1.2);
        c.lineTo(tx + dy * r, ty + dx * r);
        c.lineTo(tx - dy * r, ty - dx * r);
        c.fill();
      };
      arrow(DARK, [[0.2, 0.38], [0.2, 0.22], [0.13, 0.22]], [0.13, 0.22], -1, 0);
      arrow(CREAM, [[0.16, 0.9], [0.16, 0.68]], [0.16, 0.68], 0, -1);
      text(c, f, "मुड़े तो घर", w * 0.61, h * 0.25, h * 0.25, DARK, w * 0.66);
      text(c, f, "सीधे मौत", w * 0.61, h * 0.75, h * 0.34, CREAM, w * 0.68);
    });
    site.block(0, -0.08, 1.0, 0.1, 2.4);
  }, hillAt(x, z));
}

/** Seedhe Maut and KR$NA, "Khatta Flow": lemon soda on tap. */
export function sourSoda(site: Site, x: number, z: number, turn: number) {
  kiosk(site, x, z, turn, "खट्टा FLOW", "#e6d3b0", TEAL_DARK);
  site.group(x, z, turn, () => {
    site.sign(1.9, 0.72, { at: [0, 0.6, 0.555], ink: 0.6 }, (c, w, h, f) => {
      c.fillStyle = TEAL_DARK;
      c.fillRect(0, 0, w, h);
      text(c, f, "ताज़ा नींबू सोडा", w / 2, h * 0.36, h * 0.4, MUSTARD, w * 0.9);
      text(c, f, "एक साँस में पियो", w / 2, h * 0.76, h * 0.25, CREAM, w * 0.8);
    });
    for (const [lx, y] of [[-0.12, 1.16], [0.02, 1.16], [0.16, 1.16], [-0.05, 1.27], [0.09, 1.27]]) site.props.ball(0.07, "#f4d03f", { at: [lx, y, 0.77], scale: [1.2, 0.95, 0.95], ink: 0.7 });
  });
}

/** Eminem. The columnar ashoka really is slim, and shady, and this is the gardener's label for the real one. */
export function treeLabel(site: Site, x: number, z: number, turn: number) {
  site.group(x, z, turn, () => {
    site.props.box(0.07, 1.1, 0.05, WOOD, { at: [0, 0.55, -0.07] });
    board(site, 1.0, 0.68, [0, 1.12, 0], TEAL_DARK, CREAM, [["असली अशोक", 0.3, 0.29, MUSTARD], ["THE REAL ONE:", 0.56, 0.15], ["SLIM, SHADY", 0.77, 0.2]]);
    site.block(0, -0.05, 0.9, 0.12, 1.45);
  });
}

/** Kanye, "Power": the electricity board has seen what is hooked up to this pole. */
export function powerNotice(site: Site, x: number, y: number, z: number) {
  board(site, 0.74, 0.74, [x, y, z], MUSTARD, MAROON, [["बिजली विभाग", 0.18, 0.12], ["एक आदमी,", 0.38, 0.17, DARK], ["इतनी POWER?", 0.59, 0.19], ["ONE MAN, ONE METER", 0.82, 0.1, DARK]]);
}

/** 2Pac, "Changes": what every conductor says to a ₹500 note. For the side of a bus. */
export function noChange(site: Site, x: number, z: number, turn: number) {
  site.group(x, z, turn, () => board(site, 2.3, 0.56, [0, 0.88, 0], CREAM, MAROON, [["छुट्टा नहीं है", 0.36, 0.4], ["STILL I SEE NO CHANGE", 0.74, 0.23, DARK]]));
}

/** Kendrick, "HUMBLE.": beside a bench, by the circle where people come to show off. */
export function benchSign(site: Site, x: number, z: number, turn: number) {
  site.group(x, z, turn, () => {
    site.props.tube(0.035, 0.035, 1.5, STEEL, { at: [0, 0.75, -0.07] });
    board(site, 1.0, 0.74, [0, 1.55, 0], CREAM, RED, [["बैठ जाइए", 0.33, 0.33], ["PLEASE BE", 0.61, 0.13, DARK], ["HUMBLE.", 0.79, 0.19, DARK]]);
    site.block(0, -0.06, 0.12, 0.12, 1.9);
  });
}

/** DIVINE, "Kohinoor": a jeweller who is honest about where the real one is. */
export function jeweller(site: Site, n: number, x: number, z: number, turn: number, w: number, d: number, h: number) {
  home(site, n, x, z, turn, w, d, h, "कोहिनूर ज्वेलर्स", 0, {
    bare: true,
    board: ["#4a2636", MUSTARD],
    front: (at, sw, front) => shut(at, sw, front, "#b9a894", 0, ["असली LONDON में है", "ये गली का अपना हीरा है"]),
  });
}

/** KR$NA, "No Cap": leave your hat at the door. In Hindi, putting a cap on someone is conning them, and this barber never does. */
export function salon(site: Site, n: number, x: number, z: number, turn: number, w: number, d: number, h: number) {
  home(site, n, x, z, turn, w, d, h, "NO CAP SALON", 0, {
    front: (at, sw, front) => shut(at, sw, front, "#a9b8b4", 0, ["यहाँ टोपी नहीं पहनाते", "HAIRCUT ₹50. सच में।"]),
  });
}

/** Hanumankind, "Big Dawgs": the sign on every gate in the country. The dog is asleep underneath. */
export function dogSign(site: Site, x: number, y: number, z: number, turn: number) {
  site.group(x, z, turn, () => board(site, 0.84, 0.62, [0, 0, 0], RED, CREAM, [["BIG DAWGS", 0.36, 0.3, MUSTARD], ["से सावधान", 0.7, 0.27]]), y);
}
