import * as THREE from "three";
import { Kit, newId, paint } from "./kit";

/** A straw hat, a bobbed haircut, a waistcoat and a full skirt. */
export type Summer = { hat: string; ribbon: string; waistcoat: string; socks: string };

/** A ruffled edge, so nothing cut from straw or hair comes out perfectly round. */
function ruffle(g: THREE.BufferGeometry, by: (angle: number, radius: number) => number) {
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + by(Math.atan2(p.getX(i), p.getZ(i)), Math.hypot(p.getX(i), p.getZ(i))));
  g.computeVertexNormals();
  return g;
}

/** Bobbed hair with a fringe, on a head whose face looks along +z. */
export function addBob(kit: Kit, hair: string) {
  const id = newId();
  const gap = 0.92;
  // Everything but the face
  kit.add(new THREE.SphereGeometry(0.137, 28, 16, Math.PI / 2 + gap, Math.PI * 2 - gap * 2, 0, Math.PI * 0.72), hair, { at: [0, 0.112, -0.012], scale: [1, 1.12, 1.02], id });
  kit.add(new THREE.SphereGeometry(0.128, 24, 10, 0, Math.PI * 2, 0, Math.PI * 0.42), hair, { at: [0, 0.128, 0], scale: [1, 1.06, 1.02], id });
  // Loose ends at the jaw, a little uneven
  for (let i = 0; i < 11; i++) {
    const a = Math.PI + (i - 5) * 0.41;
    kit.ball(0.042, hair, { at: [Math.sin(a) * 0.118, 0.018 - (i % 3) * 0.009, Math.cos(a) * 0.118 - 0.012], scale: [0.95, 1.35, 0.8], rot: [0, a, 0], id });
  }
  // The fringe
  for (const [x, y, tilt] of [[-0.082, 0.17, 0.4], [-0.046, 0.176, 0.2], [-0.008, 0.18, -0.1], [0.032, 0.176, -0.25], [0.072, 0.17, -0.45]] as const) {
    kit.ball(0.034, hair, { at: [x, y, 0.104 - Math.abs(x) * 0.45], scale: [0.85, 1.2, 0.5], rot: [-0.15, x * 5, tilt], id });
  }
  // A lock in front of each ear
  for (const s of [-1, 1]) kit.ball(0.034, hair, { at: [s * 0.108, 0.075, 0.045], scale: [0.55, 2, 0.8], id });
}

/** A wide straw hat with a ribbon, tied in a bow at the back. */
export function createHat(material: THREE.Material, { hat, ribbon }: Summer) {
  const group = new THREE.Group();
  const straw = newId(), band = newId();
  const profile = (points: [number, number][]) => new THREE.LatheGeometry(new THREE.SplineCurve(points.map((p) => new THREE.Vector2(...p))).getPoints(12), 40);
  const kit = new Kit()
    // Drawn from the rim inwards, so that the upper side counts as its front.
    .add(ruffle(profile([[0.35, -0.045], [0.29, -0.012], [0.2, 0.012], [0.12, 0.012]]), (a, r) => Math.max(0, r - 0.14) * (0.09 * Math.sin(a * 2 + 0.6) + 0.05 * Math.sin(a * 5) + 0.03 * Math.sin(a * 13))), hat, { id: straw })
    .add(profile([[0.147, 0], [0.142, 0.07], [0.118, 0.128], [0.06, 0.156], [0, 0.16]]), "#fdf4e0", { id: straw })
    .add(profile([[0.151, 0.006], [0.151, 0.03], [0.146, 0.056]]), ribbon, { id: band });
  // The bow: two loops, a knot and two tails down over the brim
  const bow = (x: number, y: number) => [x, y, -0.152 - Math.abs(x) * 0.12] as [number, number, number];
  for (const s of [-1, 1]) {
    kit.ball(0.044, ribbon, { at: bow(s * 0.052, 0.04), scale: [1.25, 0.78, 0.42], rot: [0, s * 0.25, s * 0.3], id: band, ink: 0.9 });
    kit.cut([[-0.016, 0], [0.016, 0], [0.034, -0.13], [0.006, -0.112], [-0.022, -0.136]], 0.008, ribbon, { at: [s * 0.018, 0.03, -0.165], rot: [1.05, 0, s * 0.35], id: band, ink: 0.9 });
  }
  kit.ball(0.021, ribbon, { at: [0, 0.036, -0.168], ink: 0.9 });
  group.add(kit.mesh(material));
  return group;
}

type Leg = { side: number; thigh: THREE.Object3D; shin: THREE.Object3D };
const AROUND = 36, DOWN = 8;
const HIP = { x: 0.078, y: -0.05 }, KNEE = 0.39, WAIST = 0.05, LENGTH = 0.54;

/** A skirt that is reshaped round the legs every frame, so knees never poke through. */
export function createSkirt(material: THREE.Material, color: string, legs: Leg[]) {
  const g = new THREE.BufferGeometry();
  const index: number[] = [];
  for (let j = 0; j < DOWN; j++) for (let i = 0; i < AROUND; i++) {
    const a = j * AROUND + i, b = j * AROUND + ((i + 1) % AROUND);
    index.push(a, a + AROUND, b, b, a + AROUND, b + AROUND);
  }
  const count = AROUND * (DOWN + 1);
  // `paint` splits every triangle apart; this one has to stay joined to keep its folds soft.
  const swatch = paint(new THREE.PlaneGeometry(1, 1), color, 1);
  for (const name of ["aColor", "aId", "aInk", "aGlow"]) {
    const one = swatch.attributes[name];
    const all = new Float32Array(count * one.itemSize);
    for (let i = 0; i < all.length; i++) all[i] = one.array[i % one.itemSize];
    g.setAttribute(name, new THREE.BufferAttribute(all, one.itemSize));
  }
  swatch.dispose();
  const position = new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage);
  g.setAttribute("position", position);
  g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(count * 2), 2));
  g.setIndex(index);
  const mesh = new THREE.Mesh(g, material);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;

  const at = legs.map(() => ({ x: 0, y: 0, z: 0 }));
  return {
    mesh,
    update(time: number, speed: number) {
      for (let j = 0; j <= DOWN; j++) {
        const v = j / DOWN;
        // Where each leg is, this far down
        const along = Math.max(0, v * LENGTH - (WAIST - HIP.y));
        const above = Math.max(0, WAIST - HIP.y - v * LENGTH);
        legs.forEach((leg, n) => {
          const t = leg.thigh.rotation.x, s = t + leg.shin.rotation.x;
          const upper = Math.min(along, KNEE), lower = along - upper;
          // Legs tip sideways as well, when the weight is on one of them.
          const tip = leg.thigh.rotation.z, down = Math.cos(t) * upper + Math.cos(s) * lower;
          at[n].x = leg.side * HIP.x + Math.sin(tip) * down;
          at[n].y = HIP.y + above - Math.cos(tip) * down;
          at[n].z = -Math.sin(t) * upper - Math.sin(s) * lower;
        });
        const rx = THREE.MathUtils.lerp(0.148, 0.25, v), rz = THREE.MathUtils.lerp(0.104, 0.215, v);
        for (let i = 0; i < AROUND; i++) {
          const a = (i / AROUND) * Math.PI * 2;
          const sx = Math.sin(a), sz = Math.cos(a);
          const [p, q] = at;
          const dp = p.x * sx + p.z * sz, dq = q.x * sx + q.z * sz;
          // The cloth hangs from whichever leg is furthest out on this side.
          const w = 1 / (1 + Math.exp((dq - dp) * 22));
          const reach = Math.max(dp, dq) + 0.082 + v * 0.014;
          const hang = 1 / Math.hypot(sx / rx, sz / rz);
          const r = Math.max(reach * Math.min(1, v * 3), hang) * (1 + 0.045 * v * Math.cos(a * 9 + 0.5));
          const flutter = v * v * (Math.sin(time * 1.7 + a * 2) * 0.006 + Math.sin(time * 9 + a * 3) * 0.004 * speed);
          position.setXYZ(j * AROUND + i, sx * r, p.y * w + q.y * (1 - w) + flutter, sz * r - v * v * speed * 0.012);
        }
      }
      position.needsUpdate = true;
      g.computeVertexNormals();
    },
  };
}
