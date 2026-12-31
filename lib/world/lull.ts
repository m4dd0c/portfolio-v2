import * as THREE from "three";
import type { createCat } from "./cat";
import { type Idle, IDLES } from "./motion";
import type { createPlayer } from "./player";

const FIRST_AFTER = 6;
const ALONE: Idle[] = ["stretch", "look", "sway", "yawn", "lace"];

/** What the player gets up to when nobody is steering: stretching, yawning, a loose strap, and mostly the cat. */
export function createLull(player: ReturnType<typeof createPlayer>, cat: ReturnType<typeof createCat>, planet: THREE.Object3D) {
  let quiet = 0, next = FIRST_AFTER, turn = 0;
  let bag: Idle[] = [];
  let now: { name: Idle; t: number; reach?: THREE.Vector3 } | null = null;
  let call: ReturnType<typeof cat.come> | null = null;
  const spot = new THREE.Vector3(), along = new THREE.Vector3(), reach = new THREE.Vector3(), inverse = new THREE.Quaternion();

  const stop = () => {
    if (call) cat.letGo();
    call = null;
    now = null;
    player.idle = null;
  };
  const near = () => cat.awake && cat.object.position.distanceTo(player.position) < 4.5;
  /** Not in the middle of anything. */
  const idle = () => near() && ["", "groom", "nap"].includes(cat.trick);
  const whistle = () => {
    // Side on, just in front of the feet
    const h = player.heading;
    inverse.copy(planet.quaternion).invert();
    planet.updateWorldMatrix(true, false);
    planet.worldToLocal(spot.set(Math.sin(h) * 0.45 + Math.cos(h) * 0.06, player.object.position.y, Math.cos(h) * 0.45 - Math.sin(h) * 0.06));
    along.set(Math.cos(h), 0, -Math.sin(h)).applyQuaternion(inverse);
    call = cat.come(spot, along);
  };

  return {
    /** True while the player is busy with something of their own. */
    get busy() {
      return now !== null || call !== null;
    },
    /** Seconds since anyone touched the controls. */
    get quiet() {
      return quiet;
    },
    /** Someone pressed the button for it. */
    pet(time: number) {
      if (!near()) return cat.pet(time, player.position);
      if (call) return;
      stop();
      whistle();
    },
    update(free: boolean, dt: number) {
      if (!free) {
        if (now || call) stop();
        quiet = 0;
        next = FIRST_AFTER;
        return;
      }
      quiet += dt;
      if (call && !now) {
        if (call.failed) {
          stop();
          next = quiet + 1;
        } else if (call.ready) now = { name: "pet", t: 0, reach };
      }
      if (now) {
        now.t += dt;
        if (now.name === "pet") {
          planet.updateWorldMatrix(true, false);
          player.object.worldToLocal(planet.localToWorld(cat.nape(reach)));
        }
        player.idle = now;
        if (now.t > IDLES[now.name]) {
          stop();
          next = quiet + 2.5 + Math.random() * 4;
        }
      } else if (!call && quiet > next) {
        // The cat gets every other turn, if it is about.
        if (turn % 2 === 0 && idle()) {
          turn++;
          return whistle();
        }
        if (turn % 2) turn++;
        if (!bag.length) bag = [...ALONE].sort(() => Math.random() - 0.5);
        now = { name: bag.pop()!, t: 0 };
      }
    },
  };
}
