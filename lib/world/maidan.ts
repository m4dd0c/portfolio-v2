import type { Kit } from "./kit";
import { GATE, PITCH, TREES, WALL_Z } from "./layout";
import { broadleaf } from "./green";
import { auto } from "./parts";
import { carrom, charpai, cycle, dog, handPump, hoarding, kiosk, laundry, milestone, moneyPlant, phoneBooth, postBox, taxi, thela } from "./street";
import { text } from "./signs";
import type { Site } from "./site";

const CREAM = "#f6e3c0";
const WOOD = "#9a5f3c";
const DARK = "#3f2c3c";
const BRICK = "#c4704f";

function wall(kit: Kit, x1: number, z1: number, x2: number, z2: number) {
  const length = Math.hypot(x2 - x1, z2 - z1);
  const alongX = Math.abs(x2 - x1) > Math.abs(z2 - z1);
  const at = (y: number): [number, number, number] => [(x1 + x2) / 2, y, (z1 + z2) / 2];
  const size = (h: number, d: number): [number, number, number] => (alongX ? [length, h, d] : [d, h, length]);
  kit.box(...size(0.94, 0.2), "#e3b98f", { at: at(0.47) });
  kit.box(...size(0.09, 0.3), CREAM, { at: at(0.98) });
  kit.box(...size(0.2, 0.22), "#a8606a", { at: at(0.1) });
}

/** The rest of the first district: back walls, the rose, and the cricket ground. */
export function buildMaidan(site: Site) {
  const { props: kit, walls } = site;
  site.clear.push([PITCH.x, PITCH.z, 12, 5]);

  // Street life around the tapri
  taxi(site, 8.6, 5.25, Math.PI);
  auto(site, -8.8, 5.3, 0);
  kiosk(site, 10.3, -3.6, 0, "JUICY", "#e0a04a", "#7a3b6b", true);
  phoneBooth(site, -15.2, -4.3, 0.15);
  postBox(site, -5.6, -1.5, 0);
  milestone(site, -8.9, -1.35, 0.1);
  charpai(site, -12.4, -4.2, 0.05);
  cycle(site, -7.1, -3.55, 0.05);
  cycle(site, 13.6, -3.7, 0.1, "#c8453c");
  moneyPlant(site, 6.1, -3.9);
  dog(site, 7.4, -1.7, 0.4);
  // The maidan, on a normal evening
  carrom(site, -7.6, 9, 0.3);
  charpai(site, -9.8, 12.2, 1.4);
  handPump(site, 11.6, 8.2, 0.6);
  cycle(site, 7.4, 6.75, 0, "#5f8f4e");
  hoarding(site, -5.6, 17.4, Math.PI, "अपना नाम यहाँ", "YOUR NAME HERE", "#2f6b68");
  thela(site, 8.6, 8.1, 0.1, "panipuri");
  // The scoreboard
  site.group(3.4, 17.7, Math.PI, () => {
    for (const s of [-1, 1]) kit.tube(0.05, 0.05, 2.3, "#9a5f3c", { at: [s * 1.05, 1.15, -0.08] });
    kit.box(2.4, 1.3, 0.08, "#9a5f3c", { at: [0, 1.65, 0] });
    site.sign(2.25, 1.15, { at: [0, 1.65, 0.05] }, (c, w, h, f) => {
      c.fillStyle = "#33423c";
      c.fillRect(0, 0, w, h);
      text(c, f, "स्कोर 94 / 3", w / 2, h * 0.36, h * 0.4, CREAM, w * 0.9);
      text(c, f, "NEXT BATTER: YOU", w / 2, h * 0.76, h * 0.2, "#f2b632", w * 0.88);
    });
    site.block(0, 0, 2.4, 0.2, 2.3);
  });
  dog(site, -4.4, 14.8, 2.4, "#6b4a3f");
  laundry(site, 9.2, 17.6, 13.4, 13.6, 1.9, 2);
  for (const [px, pz] of [[9.2, 17.6], [13.4, 13.6]]) {
    kit.tube(0.04, 0.04, 2.0, "#9a5f3c", { at: [px, 1, pz] });
    site.block(px, pz, 0.12, 0.12, 2);
  }

  walls.box(4, 6, 5, "#e0a66c", { at: [15, 3, -7] });
  kit.box(4.2, 0.16, 5.2, CREAM, { at: [15, 6.05, -7] });
  walls.box(6.4, 4.6, 5.4, "#b9826f", { at: [2.4, 2.3, -10.9] });
  walls.box(1.5, 2.2, 0.3, "#c9977f", { at: [-8.35, 1.1, -5.7] });
  // The lane runs through a gap in this wall and on to the park
  walls.box(0.9, 3, 0.3, "#c9977f", { at: [5.95, 1.5, -13.4] });
  site.sign(0.8, 0.5, { at: [5.95, 1.9, -13.235] }, (c, w, h, f) => {
    c.fillStyle = "#2f6b68";
    c.fillRect(0, 0, w, h);
    text(c, f, "बाग़ ↑", w / 2, h * 0.54, h * 0.42, CREAM, w * 0.88);
  });
  for (const x of [14.1, 15.9]) {
    kit.box(0.9, 1.1, 0.08, "#4b3a55", { at: [x, 4.7, -4.47] }).box(1.1, 0.07, 0.3, CREAM, { at: [x, 5.35, -4.4] });
  }
  kit.box(1.1, 2.1, 0.08, "#2f6b68", { at: [15, 1.2, -4.47] });

  // One rose, growing where it shouldn't. For 2Pac.
  const rose: [number, number] = [6.75, -12.7];
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05;
    kit.cut([[0, 0], [0.07, 0.26], [-0.05, 0.32]], 0.03, "#8f7d86", { at: [rose[0] + Math.sin(a) * 0.05, 0.02, rose[1] + Math.cos(a) * 0.05], rot: [-Math.PI / 2, 0, a], ink: 1 });
  }
  kit.line([[rose[0], 0, rose[1]], [rose[0] + 0.03, 0.2, rose[1]], [rose[0], 0.4, rose[1]]], 0.012, "#4f7f46");
  kit.ball(0.06, "#e0304a", { at: [rose[0], 0.44, rose[1]], scale: [1, 0.9, 1] }).ring(0.05, 0.02, "#b81f3a", { at: [rose[0], 0.46, rose[1]], rot: [1.3, 0, 0] });
  kit.ball(0.04, "#5f8f4e", { at: [rose[0] + 0.06, 0.22, rose[1]], scale: [1.3, 0.4, 0.8] });

  // Boundary walls
  wall(kit, -13, WALL_Z, GATE.from, WALL_Z);
  wall(kit, GATE.to, WALL_Z, 14, WALL_Z);
  wall(kit, -13, 6, -13, 18.5);
  wall(kit, 14, 6, 14, 18.5);
  wall(kit, -13, 18.5, -1, 18.5);
  wall(kit, 2, 18.5, 14, 18.5);
  for (const x of [GATE.from, GATE.to]) kit.box(0.36, 1.35, 0.36, BRICK, { at: [x, 0.67, WALL_Z] }).box(0.46, 0.1, 0.46, CREAM, { at: [x, 1.4, WALL_Z] });
  TREES.forEach(([x, z, size], i) => broadleaf(kit, x, z, size, i));

  // Gully cricket: proper stumps at one end, a brick stack at the other
  const { x, z, length } = PITCH;
  const west = x - length / 2 + 0.6;
  const east = x + length / 2 - 0.6;
  for (const dz of [-0.11, 0, 0.11]) kit.tube(0.018, 0.018, 0.72, CREAM, { at: [west, 0.36, z + dz] }, 8);
  kit.box(0.03, 0.025, 0.26, WOOD, { at: [west, 0.73, z] });
  for (let i = 0; i < 5; i++) kit.box(0.2, 0.12, 0.3, i % 2 ? BRICK : "#b4604a", { at: [east, 0.08 + i * 0.12, z], rot: [0, i * 0.12, 0] });
  for (const cx of [west + 0.8, east - 0.8]) kit.box(0.06, 0.012, 1.9, CREAM, { at: [cx, 0.032, z], ink: 0 });
  // A bat somebody left against the wall
  kit.box(0.11, 0.56, 0.05, "#d9ab6b", { at: [GATE.from - 0.8, 0.32, WALL_Z + 0.24], rot: [-0.22, 0, 0.06] }).tube(0.018, 0.018, 0.3, DARK, { at: [GATE.from - 0.825, 0.74, WALL_Z + 0.15], rot: [-0.22, 0, 0.06] }, 8);

  kit.box(length + 0.8, 0.03, 2.1, "#e8bd8b", { at: [x, 0.012, z], ink: 0.4 });

  // "Fighting over OUT is prohibited."
  site.sign(4.6, 0.62, { at: [-3.2, 0.56, WALL_Z - 0.115], rot: [0, Math.PI, 0] }, (c, w, h, f) => {
    text(c, f, "OUT पर झगड़ा मना है", w / 2, h * 0.54, h * 0.72, "#8e2f3b", w * 0.96);
  });
}
