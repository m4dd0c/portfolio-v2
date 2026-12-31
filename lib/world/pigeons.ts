import * as THREE from "three";
import { Kit } from "./kit";
import { orient, toPlanet } from "./planet";

const FLIGHT = 5.5;

/** Flocks that peck about until you run through them. */
export function createPigeons(material: THREE.Material, spots: [number, number, number][]) {
  const object = new THREE.Group();
  const GREY = "#8f93ad";
  const body = () => new Kit().ball(0.085, GREY, { at: [0, 0.12, 0], scale: [0.85, 0.85, 1.45] }).ball(0.045, "#5f7a86", { at: [0, 0.215, 0.1] }).box(0.07, 0.015, 0.11, "#5a5a75", { at: [0, 0.13, -0.16] }).ball(0.014, "#e8964a", { at: [0, 0.205, 0.148], ink: 0 });
  const perched = body().mesh(material).geometry;
  const flying = body().box(0.26, 0.015, 0.12, "#c5c8d8", { at: [0.17, 0.15, 0] }).box(0.26, 0.015, 0.12, "#c5c8d8", { at: [-0.17, 0.15, 0] }).mesh(material).geometry;

  const flocks = spots.map(([k, x, z], f) => {
    const stand = new THREE.Group();
    stand.position.copy(toPlanet(k, x, z, 0.06));
    stand.quaternion.copy(orient(k, x, z));
    object.add(stand);
    const birds = Array.from({ length: 7 }, (_, i) => {
      const mesh = new THREE.Mesh(perched, material);
      mesh.castShadow = true;
      const a = i * 2.4 + f;
      const home = new THREE.Vector3(Math.cos(a) * (0.3 + i * 0.13), 0, Math.sin(a) * (0.3 + i * 0.13));
      mesh.position.copy(home);
      mesh.rotation.y = a * 3;
      stand.add(mesh);
      return { mesh, home, a };
    });
    return { stand, birds, since: FLIGHT };
  });

  return {
    object,
    update(player: THREE.Vector3, time: number, dt: number) {
      for (const flock of flocks) {
        const d = flock.stand.position.distanceTo(player);
        flock.stand.visible = d < 30;
        if (!flock.stand.visible) continue;
        flock.since += dt;
        if (flock.since > FLIGHT && d < 1.9) flock.since = 0;
        const t = Math.min(flock.since / FLIGHT, 1);
        const airborne = t < 1;
        flock.birds.forEach(({ mesh, home, a }, i) => {
          mesh.geometry = airborne ? flying : perched;
          if (airborne) {
            // Up, round in a circle, and back to the same crumbs.
            const lift = Math.sin(t * Math.PI);
            const angle = a + t * Math.PI * 2;
            const r = 3.2 * lift;
            mesh.position.set(home.x + Math.cos(angle) * r, lift * (3.4 + (i % 3) * 0.5), home.z + Math.sin(angle) * r);
            mesh.rotation.set(0, -angle, 0);
            mesh.scale.set(0.55 + 0.45 * Math.abs(Math.sin(time * 16 + i)), 1, 1);
          } else {
            mesh.position.copy(home);
            mesh.scale.set(1, 1, 1);
            mesh.rotation.set(Math.sin(time * 2 + a * 5) > 0.6 ? 0.75 : 0, a * 3 + Math.floor(time * 0.4 + a) * 0.9, 0);
          }
        });
      }
    },
  };
}
