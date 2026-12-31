import * as THREE from "three";
import { newId, type Kit, type Vec3 } from "./kit";

/** One lump of a crown: centre, radius, and how it is squashed. */
export type Lump = { at: Vec3; r: number; scale?: Vec3 };

type Crown = {
  /** A second colour on the sunny side, for trees in flower. */
  bloom?: string;
  /** Loose leaves drawn on their own here and there. */
  sprigs?: number;
  ink?: number;
};

let crowns = 0;
/** IDs from 100 up belong to leaves: the ink pass draws no lines inside them, only round the outside. */
export const crownId = () => 100 + (crowns++ % 60);

const Z = new THREE.Vector3(0, 0, 1);
const GOLDEN = Math.PI * (3 - Math.sqrt(5));

/** Collects square cards. The shader cuts each into a rosette of leaves, picked by the whole part of its uv. */
class Cards {
  private readonly position: number[] = [];
  private readonly normal: number[] = [];
  private readonly uv: number[] = [];

  /** `lit` is the way the light sees it: close to the crown's own shape, so sun and shade fall in large areas. */
  add(at: THREE.Vector3, facing: THREE.Vector3, lit: THREE.Vector3, spin: number, size: number, seed: number, kind: number) {
    const q = new THREE.Quaternion().setFromUnitVectors(Z, facing).multiply(new THREE.Quaternion().setFromAxisAngle(Z, spin));
    for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
      const v = new THREE.Vector3((a - 0.5) * size, (b - 0.5) * size, 0).applyQuaternion(q).add(at);
      this.position.push(v.x, v.y, v.z);
      this.normal.push(lit.x, lit.y, lit.z);
      // Just inside the square, so neighbouring whole numbers never mix.
      this.uv.push(seed + 0.002 + a * 0.996, kind + 0.002 + b * 0.996);
    }
  }

  build() {
    if (!this.position.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.position, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.normal, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    return g;
  }
}

/**
 * Leaves for a tree or bush: every lump is a dark core under a skin of overlapping leaf cards.
 * The whole crown shares one ID, so its outline follows the leaves at the edge and nothing else.
 */
export function foliage(kit: Kit, lumps: Lump[], color: string, { bloom, sprigs = 0, ink = 0.9 }: Crown = {}) {
  const leaves = kit.leaves;
  const id = crownId();
  let s = crowns * 7919 + 13;
  const random = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const main = new Cards(), flowers = new Cards(), loose = new Cards();
  const at = new THREE.Vector3(), out = new THREE.Vector3(), facing = new THREE.Vector3();
  const buried = (lump: Lump) => lumps.some((o) => {
    if (o === lump) return false;
    const [sx, sy, sz] = o.scale ?? [1, 1, 1];
    return Math.hypot((at.x - o.at[0]) / sx, (at.y - o.at[1]) / sy, (at.z - o.at[2]) / sz) < o.r * 0.84;
  });
  const skin: { at: THREE.Vector3; out: THREE.Vector3 }[] = [];

  for (const lump of lumps) {
    const [sx, sy, sz] = lump.scale ?? [1, 1, 1];
    const core = new THREE.IcosahedronGeometry(lump.r * 0.88, 1);
    const uv = core.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, -5, -5);
    leaves.add(core, color, { at: lump.at, scale: [sx, sy, sz], id, ink });

    const size = THREE.MathUtils.clamp(lump.r * 0.8, 0.16, 0.86);
    const count = Math.max(12, Math.round((lump.r / size) ** 2 * 24));
    const roll = random() * 6;
    for (let i = 0; i < count; i++) {
      const y = 1 - (2 * (i + 0.5)) / count, ring = Math.sqrt(1 - y * y), a = i * GOLDEN + roll;
      out.set(Math.cos(a) * ring, y, Math.sin(a) * ring);
      at.set(out.x * sx, out.y * sy, out.z * sz).multiplyScalar(lump.r * (0.9 + random() * 0.1)).add(facing.set(...lump.at));
      if (buried(lump)) continue;
      out.set(out.x / sx, out.y / sy, out.z / sz).normalize();
      facing.copy(out).add(new THREE.Vector3(random() - 0.5, random() - 0.5, random() - 0.5).multiplyScalar(0.75)).normalize();
      const lit = facing.clone().lerp(out, 0.78).normalize();
      const sunny = bloom && out.y > 0.05 && random() < 0.6;
      (sunny ? flowers : main).add(at, facing, lit, random() * 6.3, size * (0.85 + random() * 0.35), Math.floor(random() * 9), 0);
      skin.push({ at: at.clone(), out: out.clone() });
    }
  }
  for (let i = 0; i < sprigs && skin.length; i++) {
    const spot = skin[Math.floor(random() * skin.length)];
    loose.add(spot.at.addScaledVector(spot.out, 0.1), spot.out, spot.out, random() * 6.3, 0.34, Math.floor(random() * 9), 1);
  }
  const cards = main.build(), petals = flowers.build(), loners = loose.build();
  if (cards) leaves.add(cards, color, { id, ink });
  if (petals) leaves.add(petals, bloom!, { id, ink });
  if (loners) leaves.add(loners, color, { id: newId(), ink: 0.85 });
}

/** Only the cores cast shadows; the cards would throw square ones. */
export const leafShadow = () => {
  const material = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace("#include <project_vertex>", "if (uv.x > -1.0) transformed = vec3(0.0);\n#include <project_vertex>");
  };
  return material;
};

/** Wires, bulbs and window bars are drawn without a line, and would only scratch the walls with thin shadows. */
export const solidShadow = () => {
  const material = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "attribute float aInk;\n#include <common>").replace("#include <project_vertex>", "if (aInk < 0.05) transformed = vec3(0.0);\n#include <project_vertex>");
  };
  return material;
};
