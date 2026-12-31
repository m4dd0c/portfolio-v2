import * as THREE from "three";
import { Kit } from "./kit";
import { floorAt, pushOut, type Solid } from "./physics";
import { districtAt, flatToTangent, R, toFlat, toPlanet } from "./planet";
import { bankAt, heightAt, stopAtSea } from "./water";

const SIZE = 0.09;
const E = 1e-3;

/** A taped cricket ball. Run into it to send it flying, right round the planet if you like. */
export function createBall(material: THREE.Material, solids: Solid[][], start: THREE.Vector3) {
  const object = new Kit().ball(SIZE, "#e0445a").ring(SIZE * 0.99, 0.008, "#f6e3c0", { ink: 0 }).ring(SIZE * 0.99, 0.008, "#f6e3c0", { rot: [0, Math.PI / 2, 0], ink: 0 }).mesh(material);
  const p = start.clone().setLength(R + SIZE);
  /** Along the surface, in planet space. */
  const v = new THREE.Vector3();
  const away = new THREE.Vector3();
  const up = new THREE.Vector3();
  let vy = 0;
  object.position.copy(p);

  return {
    object,
    position: p,
    hit(direction: THREE.Vector3, speed: number) {
      v.copy(direction).setLength(speed);
      vy = 1.1;
    },
    update(player: THREE.Vector3, speed: number, dt: number) {
      up.copy(p).normalize();
      away.copy(p).sub(player);
      // Someone wading has their feet below the ball, which floats.
      const lift = p.length() - Math.max(player.length(), R);
      away.addScaledVector(up, -away.dot(up));
      if (away.length() < 0.36 && lift < 0.6 && lift > -0.2) {
        v.copy(away).setLength(1.2 + speed * 1.45);
        if (speed > 3) vy = 1.2 + speed * 0.45;
      }

      const steps = Math.max(1, Math.ceil((v.length() * dt) / (SIZE * 0.8)));
      for (let i = 0; i < steps && v.lengthSq() > 1e-6; i++) {
        const k = districtAt(p);
        const a = toFlat(k, p);
        const b = toFlat(k, p.clone().addScaledVector(v, E));
        let vx = (b.x - a.x) / E;
        let vz = (b.z - a.z) / E;
        const foot = { x: a.x + (vx * dt) / steps, y: a.y - SIZE, z: a.z + (vz * dt) / steps };
        const hit = pushOut(foot, SIZE, SIZE * 2, solids[k]);
        const into = hit ? vx * hit.nx + vz * hit.nz : 0;
        if (hit && into < 0) {
          vx -= 1.6 * into * hit.nx;
          vz -= 1.6 * into * hit.nz;
        }
        toPlanet(k, foot.x, foot.z, a.y, p);
        const back = stopAtSea(p);
        if (back) {
          // The sea wall sends it back up the beach.
          const out = v.dot(back);
          if (out < 0) v.addScaledVector(back, -1.6 * out);
          break;
        }
        if (heightAt(p) > foot.y + 0.2) {
          // Bounces back off the hill
          toPlanet(k, a.x, a.z, a.y, p);
          v.multiplyScalar(-0.5);
          break;
        }
        v.copy(flatToTangent(k, foot.x, foot.z, vx, vz));
      }

      const k = districtAt(p);
      const flat = toFlat(k, p);
      vy -= 15 * dt;
      let y = flat.y + vy * dt;
      const floor = floorAt(flat.x, flat.y - SIZE, flat.z, solids[k], 0, heightAt(p)) + SIZE;
      if (y <= floor) {
        y = floor;
        vy = vy < -1 ? -vy * 0.5 : 0;
        v.multiplyScalar(Math.exp(-dt * (bankAt(p) < 0 ? 2.2 : 1.1)));
      }
      p.setLength(R + y);
      const rolled = v.length() * dt;
      if (rolled > 1e-5) object.rotateOnWorldAxis(up.copy(p).cross(v).normalize(), rolled / SIZE);
      object.position.copy(p);
    },
  };
}
