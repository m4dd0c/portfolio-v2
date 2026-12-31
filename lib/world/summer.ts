import * as THREE from "three";
import { Kit, newId, paint } from "./kit";
import { SHIN, THIGH } from "./motion";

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
const AROUND = 44, DOWN = 11;
const HIP = { x: 0.078, y: -0.05 }, WAIST = 0.05, LENGTH = 0.56;
const { clamp, lerp, smoothstep } = THREE.MathUtils;

/**
 * A skirt that is reshaped round the legs every frame. Each half goes with its own leg, as a wide sleeve would, and the
 * cloth in between is stretched from one to the other. Whatever still touches a leg after that is pushed off it.
 */
export function createSkirt(material: THREE.Material, color: string, legs: Leg[], id: number) {
  const g = new THREE.BufferGeometry();
  const index: number[] = [];
  for (let j = 0; j < DOWN; j++) for (let i = 0; i < AROUND; i++) {
    const a = j * AROUND + i, b = j * AROUND + ((i + 1) % AROUND);
    index.push(a, a + AROUND, b, b, a + AROUND, b + AROUND);
  }
  const count = AROUND * (DOWN + 1);
  // `paint` splits every triangle apart; this one has to stay joined to keep its folds soft.
  const swatch = paint(new THREE.PlaneGeometry(1, 1), color, 1, 0, id);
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

  const at = position.array as Float32Array;
  const hip = legs.map(() => new THREE.Vector3()), knee = legs.map(() => new THREE.Vector3()), calf = legs.map(() => new THREE.Vector3()), ankle = legs.map(() => new THREE.Vector3());
  const P = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), N = new THREE.Vector3();
  /** `length` metres along a leg that is lifted by `t` and tipped sideways by `tip`. */
  const reach = (out: THREE.Vector3, from: THREE.Vector3, length: number, t: number, tip: number) =>
    out.set(from.x + Math.cos(t) * Math.sin(tip) * length, from.y - Math.cos(t) * Math.cos(tip) * length, from.z - Math.sin(t) * length);

  /** Which way is out of the skirt, for every point of the cloth. */
  const outward = new Float32Array(count * 3), O = new THREE.Vector3();
  /**
   * Moves P outwards until it is off a bone `r0` thick at one end and `r1` at the other. With `through`, that goes for
   * bones that have come right out on the far side too.
   */
  const clear = (a: THREE.Vector3, b: THREE.Vector3, r0: number, r1: number, through: boolean) => {
    A.subVectors(b, a);
    const long = A.length(), along = B.subVectors(P, a).dot(A.divideScalar(long)), t = clamp(along / long, 0, 1);
    const r = lerp(r0, r1, t);
    B.addScaledVector(A, -t * long);
    if (B.length() > r && !through) return;
    // Past either end there is only the round tip to get off.
    const on = along > 0 && along < long, d = N.copy(O);
    if (on) d.addScaledVector(A, -O.dot(A));
    const size = d.length();
    if (size < 0.2) return;
    d.divideScalar(size);
    const facing = B.dot(d), root = facing * facing - B.lengthSq() + r * r;
    if (root <= 0) return;
    const way = Math.sqrt(root) - facing;
    if (way > 0) P.addScaledVector(d, Math.min(way, 0.3));
  };
  const clearAll = (floor: number) => {
    for (let i = AROUND * 2; i < count; i++) {
      P.fromArray(at, i * 3);
      O.fromArray(outward, i * 3);
      for (let n = 0; n < 2; n++) {
        clear(hip[n], knee[n], 0.086, 0.076, true);
        // The cloth goes over a knee, but a heel kicked up behind stays outside it.
        clear(knee[n], calf[n], 0.076, 0.068, true);
        clear(calf[n], ankle[n], 0.068, 0.05, false);
      }
      // Kneeling, the hem lies on the ground instead of going through it.
      if (P.y < floor) P.y = floor;
      P.toArray(at, i * 3);
    }
  };

  /** Where the cloth would be if it only had leg `n` to think about. */
  let cling = 0;
  const drape = (out: THREE.Vector3, n: number, v: number, sx: number, sz: number, fold: number) => {
    const { side, thigh } = legs[n], t = thigh.rotation.x, tip = thigh.rotation.z;
    const down = v * LENGTH, along = Math.max(0, down - (WAIST - HIP.y)), above = Math.max(0, WAIST - HIP.y - down);
    const bend = smoothstep(down, 0.02, 0.2), turn = t * bend, lean = tip * bend;
    const upper = Math.min(along, THIGH);
    reach(out, hip[n], upper, t, tip);
    // Past the knee it just hangs.
    if (along > upper) reach(out, out, along - upper, t * 0.3, tip);
    out.y += above;
    // On top of a raised leg the cloth lies close; underneath it hangs free.
    const over = clamp(-Math.sin(t) * sz * 1.5, 0, 1) * bend;
    const x = sx * lerp(0.14, lerp(0.25, 0.165, cling), v) * fold - side * HIP.x, z = sz * lerp(lerp(0.092, lerp(0.215, 0.115, cling), v) * fold, 0.09, over);
    const y = -Math.sin(turn) * z, forward = Math.cos(turn) * z;
    out.x += x * Math.cos(lean) - y * Math.sin(lean);
    out.y += x * Math.sin(lean) + y * Math.cos(lean);
    out.z += forward;
  };

  const other = new THREE.Vector3();
  return {
    mesh,
    /** `height` is how far the hips are off the ground, and `wet` is 1 when the water has it plastered to the legs. */
    update(time: number, speed: number, height: number, wet: number) {
      cling = wet;
      legs.forEach((leg, n) => {
        const t = leg.thigh.rotation.x, tip = leg.thigh.rotation.z;
        reach(knee[n], hip[n].set(leg.side * HIP.x, HIP.y, 0), THIGH, t, tip);
        reach(ankle[n], knee[n], SHIN, t + leg.shin.rotation.x, tip);
        calf[n].lerpVectors(knee[n], ankle[n], 0.3);
      });
      const apart = clamp(legs[1].thigh.rotation.x - legs[0].thigh.rotation.x, -1, 1);
      for (let j = 0; j <= DOWN; j++) {
        const v = j / DOWN;
        for (let i = 0; i < AROUND; i++) {
          const a = (i / AROUND) * Math.PI * 2, sx = Math.sin(a), sz = Math.cos(a);
          const fold = 1 + 0.045 * v * Math.cos(a * 9 + 0.5);
          // In front the leg that is further forward takes more than its half of the cloth, and the same behind.
          const w = smoothstep(sx - 0.3 * sz * apart, -0.42, 0.42);
          drape(P, 0, v, sx, sz, fold);
          drape(other, 1, v, sx, sz, fold);
          P.lerp(other, w);
          const flutter = v * v * (Math.sin(time * 1.7 + a * 2) * 0.006 + Math.sin(time * 9 + a * 3) * 0.004 * speed);
          P.y += flutter;
          P.z -= v * v * speed * 0.008;
          P.toArray(at, (j * AROUND + i) * 3);
          const turn = lerp(legs[0].thigh.rotation.x, legs[1].thigh.rotation.x, w) * smoothstep(v * LENGTH, 0.02, 0.2);
          O.set(sx, -Math.sin(turn) * sz, Math.cos(turn) * sz).toArray(outward, (j * AROUND + i) * 3);
        }
      }
      const floor = 0.015 - height;
      clearAll(floor);
      // Evens out the dents, then checks once more.
      for (let j = 2; j <= DOWN; j++) for (let i = 0; i < AROUND; i++) {
        const o = j * AROUND, me = (o + i) * 3, left = (o + ((i + AROUND - 1) % AROUND)) * 3, right = (o + ((i + 1) % AROUND)) * 3;
        const up = me - AROUND * 3, below = j < DOWN ? me + AROUND * 3 : me;
        for (let c = 0; c < 3; c++) at[me + c] = at[me + c] * 0.5 + (at[left + c] + at[right + c]) * 0.17 + (at[up + c] + at[below + c]) * 0.08;
      }
      clearAll(floor);
      position.needsUpdate = true;
      g.computeVertexNormals();
    },
  };
}
