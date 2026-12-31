import * as THREE from "three";
import { type Kit, newId } from "./kit";

/** A shape drawn as slices along z: [z, half width, height of the top, height of the underside, sideways shift]. */
function loft(slices: [number, number, number, number, number?][], round = 0.8) {
  const AROUND = 14, position: number[] = [], index: number[] = [];
  for (const [z, half, top, under, shift = 0] of slices) for (let i = 0; i < AROUND; i++) {
    const a = (i / AROUND) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    const mid = under + (top - under) * 0.36;
    position.push(shift + Math.sign(c) * Math.abs(c) ** round * half, s > 0 ? mid + s ** round * (top - mid) : mid - (-s) ** 0.45 * (mid - under), z);
  }
  for (let j = 0; j + 1 < slices.length; j++) for (let i = 0; i < AROUND; i++) {
    const a = j * AROUND + i, b = j * AROUND + ((i + 1) % AROUND);
    index.push(a, b, a + AROUND, b, b + AROUND, a + AROUND);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((position.length / 3) * 2), 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

const KNUCKLES = -0.293;
/** Four fingers, curling towards the body. `y` is measured from the knuckles. */
export function addFingers(kit: Kit, side: number, skin: string, id: number, curl: number) {
  [[-0.0225, 0.041], [-0.0075, 0.05], [0.0075, 0.053], [0.022, 0.047]].forEach(([z, length], i) => {
    const bend = curl * (1.15 - i * 0.1), inward = -side;
    const a = [inward * Math.sin(bend * 0.45) * length * 0.55, -Math.cos(bend * 0.45) * length * 0.55];
    const b = [a[0] + inward * Math.sin(bend * 1.35) * length * 0.55, a[1] - Math.cos(bend * 1.35) * length * 0.55];
    kit.line([[0, 0.006, z * 0.95], [a[0], a[1], z * 1.02], [b[0], b[1], z * 0.98]], 0.0082, skin, { id, ink: 0.55 }, 6).ball(0.0083, skin, { at: [b[0], b[1], z * 0.98], id, ink: 0.55 });
  });
}

/** A palm with a thumb, thumb side forward, hanging from the wrist. */
export function addPalm(kit: Kit, side: number, skin: string, id: number) {
  kit.add(loft([[-0.03, 0.003, 0.022, -0.02], [-0.027, 0.011, 0.034, -0.03], [-0.01, 0.0145, 0.043, -0.031], [0.012, 0.015, 0.042, -0.031], [0.026, 0.012, 0.03, -0.028], [0.031, 0.004, 0.014, -0.018]], 1), skin, { at: [0, KNUCKLES + 0.03, 0], id, ink: 0.7 })
    .line([[-side * 0.002, KNUCKLES + 0.058, 0.016], [-side * 0.006, KNUCKLES + 0.036, 0.036], [-side * 0.011, KNUCKLES + 0.01, 0.043]], 0.0092, skin, { id, ink: 0.7 }, 6)
    .ball(0.0092, skin, { at: [-side * 0.011, KNUCKLES + 0.01, 0.043], id, ink: 0.7 });
}
export const FINGERS_AT = KNUCKLES;

/** The outline of a sole from above, big toe on the inner side. */
const sole = (side: number, grow: number): [number, number][] =>
  [[0.026, -0.066], [0.036, -0.045], [0.034, 0], [0.043, 0.055], [0.045, 0.092], [0.034, 0.13], [0.008, 0.152], [-0.018, 0.153], [-0.036, 0.132], [-0.041, 0.095], [-0.036, 0.055], [-0.027, 0.01], [-0.033, -0.045], [-0.022, -0.068], [0, -0.076]]
    .map(([x, z]) => [side * x * grow, -z * grow]);

type Shoe = { kind: "sneaker" | "sandal" | "strap"; color: string; trim: string; skin: string; sock?: string };

/** What goes on a foot, measured from the ankle: the ground is 7 cm down and the toes point along +z. */
export function addShoe(kit: Kit, side: number, { kind, color, trim, skin, sock }: Shoe) {
  const flat = { rot: [-Math.PI / 2, 0, 0] as [number, number, number] };
  const s = side * 0.004;
  const foot = (grow: number, low: number): [number, number, number, number, number?][] => [
    [-0.066 * grow, 0.012, 0.02, low + 0.012], [-0.058 * grow, 0.029 * grow, 0.034, low], [-0.025, 0.034 * grow, 0.036, low], [0.02, 0.035 * grow, 0.016, low, s],
    [0.06, 0.04 * grow, -0.01, low, s], [0.1, 0.0405 * grow, -0.023, low, s], [0.13 * grow, 0.032 * grow, -0.032, low, 0], [0.147 * grow, 0.018, -0.044, low + 0.006, -s],
  ];
  if (kind === "sandal") {
    kit.cut(sole(side, 1.06), 0.014, color, { at: [0, -0.062, 0], ...flat }, 0.003);
    const bare = newId();
    kit.add(loft(foot(0.93, -0.054).slice(0, -1)), skin, { id: bare });
    [[-0.027, 0.139, 0.0125], [-0.009, 0.138, 0.0095], [0.006, 0.133, 0.009], [0.02, 0.125, 0.0085], [0.031, 0.114, 0.0075]].forEach(([x, z, r]) => kit.ball(r, skin, { at: [side * x, -0.046, z], scale: [0.95, 0.85, 1.35], id: bare, ink: 0.7 }));
    for (const end of [-1, 1]) kit.line([[side * -0.016, -0.037, 0.122], [end * 0.022, -0.012, 0.076], [end * 0.039, -0.042, 0.036]], 0.0068, trim, { ink: 0.7 }, 8);
    return;
  }
  const upper = newId();
  kit.cut(sole(side, 1.09), 0.018, kind === "strap" ? "#7d4a33" : trim, { at: [0, -0.058, 0], ...flat }, 0.003);
  if (kind === "strap") {
    // A low, round-toed shoe: open over the instep, one strap with a button
    kit.add(loft([[-0.064, 0.012, -0.002, -0.046], [-0.056, 0.032, 0.008, -0.05], [-0.02, 0.037, -0.008, -0.05], [0.03, 0.039, -0.022, -0.05, s], [0.066, 0.043, -0.013, -0.05, s], [0.1, 0.043, -0.02, -0.05, s], [0.13, 0.035, -0.03, -0.05], [0.15, 0.018, -0.041, -0.046, -s]]), color, { id: upper })
      .add(loft([[-0.052, 0.012, 0.02, -0.03], [-0.045, 0.029, 0.038, -0.03], [-0.01, 0.033, 0.03, -0.03], [0.03, 0.033, 0.004, -0.03, s], [0.065, 0.032, -0.014, -0.03, s]]), sock ?? skin, { ink: 0.6 })
      .line([[-0.04, -0.03, 0.02], [-0.03, 0.004, 0.026], [0, 0.018, 0.028], [0.03, 0.004, 0.026], [0.04, -0.03, 0.02]], 0.0085, color, { id: upper }, 14)
      .ball(0.0095, "#f6e3c0", { at: [side * 0.037, -0.006, 0.027], scale: [0.6, 1, 1], ink: 0.5 });
    return;
  }
  kit.add(loft(foot(1.06, -0.05)), color, { id: upper })
    // Padded collar, toe cap, tongue and laces
    .ring(0.034, 0.0095, color, { at: [0, 0.03, -0.02], rot: [Math.PI / 2 + 0.14, 0, 0], scale: [0.95, 1.12, 1], id: upper, ink: 0.7 })
    .add(loft([[0.106, 0.0435, -0.019, -0.048, s], [0.13, 0.036, -0.028, -0.048], [0.15, 0.021, -0.039, -0.046, -s], [0.159, 0.006, -0.046, -0.05, -s]]), trim, { ink: 0.7 })
    .soft(0.03, 0.05, 0.012, 0.005, trim, { at: [s, 0.024, 0.03], rot: [-0.95, 0, 0], ink: 0.6 });
  for (const [y, z, w] of [[0.021, 0.034, 0.021], [0.011, 0.053, 0.022], [0.001, 0.072, 0.022]]) kit.line([[s - w, y - 0.006, z], [s, y + 0.004, z + 0.002], [s + w, y - 0.006, z]], 0.0036, "#fbf3e4", { ink: 0.3 }, 6);
}
