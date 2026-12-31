import * as THREE from "three";
import { R } from "./planet";

type Piece = { mesh: THREE.Mesh; towards: THREE.Vector3; spread: number };

const POINT = new THREE.Vector3();

/** Cuts a wrapped, unindexed mesh into quarters around `up`, so far quarters can be skipped. */
export function quarters(mesh: THREE.Mesh, q: THREE.Quaternion) {
  const g = mesh.geometry;
  const position = g.attributes.position;
  const inverse = q.clone().invert();
  const picks: number[][] = [[], [], [], []];
  for (let i = 0; i < position.count; i += 3) {
    POINT.fromBufferAttribute(position, i).applyQuaternion(inverse);
    picks[(POINT.x > 0 ? 1 : 0) + (POINT.z > 0 ? 2 : 0)].push(i);
  }
  const parts = picks.filter((p) => p.length).map((pick) => {
    const part = new THREE.BufferGeometry();
    for (const [name, a] of Object.entries(g.attributes)) {
      const size = a.itemSize;
      const data = new Float32Array(pick.length * 3 * size);
      pick.forEach((from, to) => data.set((a.array as Float32Array).subarray(from * size, (from + 3) * size), to * 3 * size));
      part.setAttribute(name, new THREE.BufferAttribute(data, size));
    }
    const piece = new THREE.Mesh(part, mesh.material);
    piece.castShadow = mesh.castShadow;
    piece.receiveShadow = mesh.receiveShadow;
    return piece;
  });
  g.dispose();
  return parts;
}

/** Hides still things the planet itself is hiding. */
export function createHorizon(meshes: THREE.Mesh[]) {
  const pieces = meshes.map((mesh): Piece => {
    const position = mesh.geometry.attributes.position;
    const sphere = new THREE.Box3().setFromBufferAttribute(position as THREE.BufferAttribute).getBoundingSphere(new THREE.Sphere());
    const towards = sphere.center.clone().normalize();
    let spread = 0;
    let radius = 0;
    for (let i = 0; i < position.count; i++) {
      POINT.fromBufferAttribute(position, i);
      const d = POINT.length();
      // Every third point is plenty: triangles are small, and there is slack below.
      if (i % 3 === 0) spread = Math.max(spread, POINT.angleTo(towards) + Math.acos(Math.min(1, R / d)));
      radius = Math.max(radius, POINT.distanceTo(sphere.center));
    }
    sphere.radius = radius;
    mesh.geometry.boundingSphere = sphere;
    return { mesh, towards, spread };
  });
  const eye = new THREE.Vector3();
  return (camera: THREE.Vector3, planet: THREE.Object3D) => {
    planet.worldToLocal(eye.copy(camera));
    const sees = Math.acos(Math.min(1, R / eye.length())) + 0.05;
    for (const p of pieces) p.mesh.visible = eye.angleTo(p.towards) < sees + p.spread;
  };
}
