import * as THREE from "three";
import { Grass } from "./grass";
import { quarters } from "./horizon";
import { Kit, type Vec3 } from "./kit";
import { leafShadow, solidShadow } from "./leaves";
import { toon } from "./materials";
import { poster, posterMaterial } from "./posters";
import { solid, type Solid } from "./physics";
import { districts, orient, subdivide, toPlanet, wrap } from "./planet";
import { sign, type Draw } from "./signs";

const LEAF_SHADOW = leafShadow(), SOLID_SHADOW = solidShadow();

/** One district under construction: draw on flat paper, then `finish` wraps it onto the ball. */
export class Site {
  readonly root = new THREE.Group();
  readonly props = new Kit();
  readonly walls = new Kit();
  readonly posters = new Kit();
  readonly grass = new Grass();
  readonly solids: Solid[] = [];
  /** How many wall notices and posters are up so far. All districts share one count, so a joke is never told twice. */
  pasted = { notices: 0, posters: 0 };
  /** Repaints the hoarding that waits for the visitor's name. */
  rename?: (name: string) => void;
  /** Meshes that never move. */
  readonly still: THREE.Mesh[] = [];
  /** Shapes overhead: only the camera avoids them. */
  readonly overhead: Solid[] = [];
  /** Where trees ended up, for the map: x, z, size. */
  readonly trees: [number, number, number][] = [];
  /** Rectangles to keep free of random trees: x, z, width, depth. */
  readonly clear: [number, number, number, number][] = [];
  private readonly floors: Solid[] = [];
  private origin = { x: 0, y: 0, z: 0, turn: 0 };

  constructor(readonly index: number, readonly font: string) {}

  /** Everything drawn inside `build` is placed at x, z, turned, and raised by `y`. Groups may hold groups. */
  group(x: number, z: number, turn: number, build: () => void, y = 0) {
    const outer = this.origin;
    const c = Math.cos(outer.turn), s = Math.sin(outer.turn);
    this.enter({ x: outer.x + x * c + z * s, y: outer.y + y, z: outer.z - x * s + z * c, turn: outer.turn + turn });
    build();
    this.enter(outer);
  }

  private enter(origin: typeof this.origin) {
    this.origin = origin;
    const matrix = new THREE.Matrix4().makeRotationY(origin.turn).setPosition(origin.x, origin.y, origin.z);
    this.props.base.copy(matrix);
    this.walls.base.copy(matrix);
    this.posters.base.copy(matrix);
  }

  block(x: number, z: number, w: number, d: number, top: number, turn = 0, bottom = 0) {
    const o = this.origin;
    const c = Math.cos(o.turn), s = Math.sin(o.turn);
    this.solids.push(solid(o.x + x * c + z * s, o.z - x * s + z * c, w, d, top + o.y, turn + o.turn, bottom && bottom + o.y));
  }

  /** A camera-only box, relative to the current group. */
  upstairs(x: number, z: number, w: number, d: number, top: number, bottom: number) {
    this.block(x, z, w, d, top, 0, bottom);
    return [this.solids.pop()!];
  }

  /** Bends finished geometry and adds it to the district. */
  place(mesh: THREE.Mesh, detail = 1.5) {
    mesh.updateMatrix();
    const o = this.origin;
    mesh.geometry.applyMatrix4(mesh.matrix).applyMatrix4(new THREE.Matrix4().makeRotationY(o.turn).setPosition(o.x, o.y, o.z));
    mesh.position.set(0, 0, 0);
    mesh.rotation.set(0, 0, 0);
    mesh.geometry = wrap(subdivide(mesh.geometry, detail), this.index);
    this.root.add(mesh);
    this.still.push(mesh);
    return mesh;
  }

  sign(width: number, height: number, place: { at: Vec3; rot?: Vec3; ink?: number }, draw: Draw) {
    return this.place(sign(this.font, width, height, place, draw));
  }

  /** Pastes up poster number `n`. */
  poster(n: number, height: number, place: { at: Vec3; rot?: Vec3 }) {
    this.posters.add(poster(n, height), "#ffffff", { ...place, ink: 0.7 });
  }

  /** Stands an unbent object on the ball. */
  stand<T extends THREE.Object3D>(object: T, x: number, y: number, z: number, turn = 0) {
    object.position.copy(toPlanet(this.index, x, z, y));
    object.quaternion.copy(orient(this.index, x, z, turn));
    this.root.add(object);
    return object;
  }

  ground(x: number, z: number, w: number, d: number, color: string, material: THREE.Material, y = 0.02) {
    const sheet = new THREE.PlaneGeometry(w, d);
    // Slabs are drawn in metres.
    const uv = sheet.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w, uv.getY(i) * d);
    const mesh = new Kit().add(sheet, color, { at: [x, y, z], rot: [-Math.PI / 2, 0, 0], ink: 0.6 }).mesh(material);
    mesh.castShadow = false;
    this.clear.push([x, z, w, d]);
    this.floors.push(solid(x, z, w, d, y));
    return this.place(mesh, 0.9);
  }

  finish() {
    // Added last, so they never count as obstacles while things are being placed.
    this.solids.push(...this.floors);
    for (const [kit, material] of [[this.props, toon({ dissolve: true })], [this.walls, toon()], [this.props.leaves, toon({ defines: { LEAVES: "" }, dissolve: true })], [this.posters, posterMaterial(this.font)]] as const) {
      if (kit.empty) continue;
      const whole = this.place(kit.mesh(material));
      this.still.pop();
      this.root.remove(whole);
      const parts = quarters(whole, districts[this.index].q);
      if (kit === this.props.leaves) for (const part of parts) part.customDepthMaterial = LEAF_SHADOW;
      if (kit === this.props) for (const part of parts) part.customDepthMaterial = SOLID_SHADOW;
      this.root.add(...parts);
      this.still.push(...parts);
    }
    const grass = this.grass.mesh(toon({ defines: { GRASS: "" } }));
    if (grass) {
      const parts = quarters(grass, districts[this.index].q);
      this.root.add(...parts);
      this.still.push(...parts);
    }
    return this.root;
  }
}

/** Distance from a point to the nearest thing standing there. */
export function room(site: Site, x: number, z: number) {
  let best = Infinity;
  for (const b of site.solids) {
    if (b.top < 0.3) continue;
    const dx = x - b.x, dz = z - b.z;
    const u = Math.abs(dx * b.cos - dz * b.sin) - b.hx, v = Math.abs(dx * b.sin + dz * b.cos) - b.hz;
    best = Math.min(best, Math.hypot(Math.max(u, 0), Math.max(v, 0)));
  }
  return best;
}
