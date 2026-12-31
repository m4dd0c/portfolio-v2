import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export type Vec3 = [number, number, number];

export type Place = {
  at?: Vec3;
  rot?: Vec3;
  scale?: Vec3 | number;
  /** 0 = no outline, 1 = full outline. */
  ink?: number;
  /** 1 = ignores light and shadow, for bulbs and lit windows. */
  glow?: number;
  /** Parts with the same ID get no line between them. Omit for a fresh one. */
  id?: number;
};

let nextId = 1;

/** IDs wrap at 80; two touching parts sharing one by accident is very unlikely. */
export const newId = () => (nextId++ % 80) + 1;

/** Stamps a colour, a surface ID and an outline strength onto every vertex. */
export function paint(geometry: THREE.BufferGeometry, color: string, ink = 1, glow = 0, id = newId()) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  if (g !== geometry) geometry.dispose();
  const count = g.attributes.position.count;
  const c = new THREE.Color(color);
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) c.toArray(colors, i * 3);
  g.setAttribute("aColor", new THREE.BufferAttribute(colors, 3));
  g.setAttribute("aId", new THREE.BufferAttribute(new Float32Array(count).fill(id), 1));
  g.setAttribute("aInk", new THREE.BufferAttribute(new Float32Array(count).fill(ink), 1));
  g.setAttribute("aGlow", new THREE.BufferAttribute(new Float32Array(count).fill(glow), 1));
  return g;
}

/** Collects simple shapes and merges them into one mesh, so a prop is one draw call. */
export class Kit {
  private parts: THREE.BufferGeometry[] = [];

  /** `base` is applied to every new part, for building things in groups. */
  constructor(readonly base = new THREE.Matrix4()) {}

  private leafKit?: Kit;

  /** Leaf cards are drawn with their own material, so they collect here. Shares this kit's placement. */
  get leaves(): Kit {
    return (this.leafKit ??= new Kit(this.base));
  }

  get empty() {
    return this.parts.length === 0;
  }

  add(geometry: THREE.BufferGeometry, color: string, place: Place = {}) {
    const { at = [0, 0, 0], rot = [0, 0, 0], scale = 1, ink = 1, glow = 0, id } = place;
    const s = typeof scale === "number" ? new THREE.Vector3().setScalar(scale) : new THREE.Vector3(...scale);
    const matrix = new THREE.Matrix4().compose(
      new THREE.Vector3(...at),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)),
      s,
    );
    this.parts.push(paint(geometry, color, ink, glow, id).applyMatrix4(matrix).applyMatrix4(this.base));
    return this;
  }

  box(w: number, h: number, d: number, color: string, place?: Place) {
    return this.add(new THREE.BoxGeometry(w, h, d), color, place);
  }

  soft(w: number, h: number, d: number, radius: number, color: string, place?: Place) {
    return this.add(new RoundedBoxGeometry(w, h, d, 3, radius), color, place);
  }

  tube(rTop: number, rBottom: number, h: number, color: string, place?: Place, sides = 18) {
    return this.add(new THREE.CylinderGeometry(rTop, rBottom, h, sides), color, place);
  }

  ball(r: number, color: string, place?: Place) {
    return this.add(new THREE.SphereGeometry(r, 22, 16), color, place);
  }

  /** A rougher ball, for foliage. */
  leaf(r: number, color: string, place?: Place) {
    return this.add(new THREE.SphereGeometry(r, 12, 8), color, place);
  }

  /** A turned shape: [radius, height] from bottom to top. */
  turned(profile: [number, number][], color: string, place?: Place) {
    return this.add(new THREE.LatheGeometry(new THREE.SplineCurve(profile.map((p) => new THREE.Vector2(...p))).getPoints(14).map((p) => (p.x < 0 ? p.setX(0) : p)), 18), color, place);
  }

  ring(r: number, thickness: number, color: string, place?: Place, arc = Math.PI * 2) {
    return this.add(new THREE.TorusGeometry(r, thickness, 10, 28, arc), color, place);
  }

  /** A rope, arm or tail through the given points. */
  line(points: Vec3[], r: number, color: string, place?: Place, segments = 20) {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
    return this.add(new THREE.TubeGeometry(curve, segments, r, 7), color, place);
  }

  /** A sagging cable. */
  wire(a: Vec3, b: Vec3, sag: number, r = 0.012, color = "#33232f") {
    const mid: Vec3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - sag, (a[2] + b[2]) / 2];
    return this.line([a, mid, b], r, color, { ink: 0 }, 16);
  }

  /** A flat outline pushed out to a thickness, centred on z. */
  cut(points: [number, number][], depth: number, color: string, place?: Place, bevel = 0) {
    const shape = new THREE.Shape(points.map((p) => new THREE.Vector2(...p)));
    const g = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: bevel > 0,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: 2,
    });
    return this.add(g.translate(0, 0, -depth / 2), color, place);
  }

  mesh(material: THREE.Material) {
    const geometry = mergeGeometries(this.parts);
    if (!geometry) throw new Error("Kit parts could not be merged");
    this.parts.forEach((p) => p.dispose());
    this.parts = [];
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }
}

/** Corrugated sheet: ridges run along z (roof) unless rotated. */
export function corrugated(width: number, depth: number, ridges: number, height: number) {
  const g = new THREE.PlaneGeometry(width, depth, ridges * 6, 1);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((p.getX(i) / width) * ridges * Math.PI * 2) * height);
  g.computeVertexNormals();
  return g;
}
