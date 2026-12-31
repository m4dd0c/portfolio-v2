import * as THREE from "three";
import type { Solid } from "./physics";
import { createPerson } from "./person";
import { R, walk, type Walker } from "./planet";
import { DEPTH } from "./water";

export const WALK = 2.5;
export const RUN = 5.2;
const JUMP = 4.7;

const damp = (from: number, to: number, rate: number, dt: number) => from + (to - from) * (1 - Math.exp(-rate * dt));
export const turnTowards = (from: number, to: number, amount: number) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * amount;

const UP = new THREE.Vector3(0, 1, 0);

/**
 * The player never leaves the top of the ball: walking rolls the planet underneath them.
 * That way camera, sun and sky can all pretend the world is flat.
 */
export function createPlayer(material: THREE.Material, solids: Solid[][], planet: THREE.Object3D, spawn: THREE.Vector3, heading: number) {
  const person = createPerson(material, {
    skin: "#e2a57c", hair: "#2b2130", top: "#f8edd2", bottom: "#e79a9c", shoes: "#cf8a4e", accent: "#f0703f", height: 0.93,
    summer: { hat: "#efdcb2", ribbon: "#f0703f", waistcoat: "#a8c0ae", socks: "#c4747a" },
  });
  const walker: Walker = { p: spawn.clone(), vy: 0, grounded: true };
  const velocity = new THREE.Vector3();
  const inverse = new THREE.Quaternion();
  const roll = new THREE.Quaternion();
  const top = new THREE.Vector3();
  const motion = { speed: 0, air: 0, squash: 0, talking: 0, swim: 0 };
  let shownY = 0;
  let jumpQueued = 0;

  return {
    object: person.object,
    /** Where the player is on the ball, in the planet's own space. */
    position: walker.p,
    /** How far the ground moved this frame, so the camera can lag a little. */
    moved: new THREE.Vector3(),
    get heading() {
      return heading;
    },
    get speed() {
      return motion.speed;
    },
    /** Remembered briefly, so pressing just before landing still works. */
    jump() {
      jumpQueued = 0.12;
    },
    face(direction: number, dt: number) {
      heading = turnTowards(heading, direction, 1 - Math.exp(-dt * 8));
    },
    update(want: { x: number; z: number }, talking: number, time: number, dt: number) {
      const wasGrounded = walker.grounded;
      // Water slows you down the deeper you are in it.
      const wet = THREE.MathUtils.clamp((R - walker.p.length()) / DEPTH, 0, 1);
      want = { x: want.x * (1 - wet * 0.4), z: want.z * (1 - wet * 0.4) };
      const grip = walker.grounded ? 11 : 3;
      velocity.x = damp(velocity.x, want.x, grip, dt);
      velocity.z = damp(velocity.z, want.z, grip, dt);
      jumpQueued -= dt;
      if (jumpQueued > 0 && walker.grounded) {
        walker.vy = JUMP * (1 - wet * 0.3);
        walker.grounded = false;
        jumpQueued = 0;
      }

      inverse.copy(planet.quaternion).invert();
      walk(walker, velocity.clone().applyQuaternion(inverse), dt, 0.24, 1.7, solids);
      // Roll the planet by the shortest turn that brings the player back to the top.
      top.copy(walker.p).normalize().applyQuaternion(planet.quaternion);
      this.moved.set(top.x * R, 0, top.z * R);
      planet.quaternion.premultiply(roll.setFromUnitVectors(top, UP)).normalize();
      planet.updateMatrixWorld();
      // Keep only the speed we really achieved, so walking into a wall stops the legs.
      if (dt > 0) velocity.copy(this.moved).divideScalar(dt);
      if (!wasGrounded && walker.grounded && wet < 0.5) motion.squash = 1;

      motion.speed = velocity.length();
      if (Math.hypot(want.x, want.z) > 0.2) heading = turnTowards(heading, Math.atan2(want.x, want.z), 1 - Math.exp(-dt * 12));
      // Kerbs are instant for physics but smoothed for the eye.
      const height = walker.p.length() - R;
      shownY = walker.grounded ? damp(shownY, height, 18, dt) : height;
      person.object.position.y = shownY;
      person.object.rotation.y = heading;
      motion.air = damp(motion.air, walker.grounded ? 0 : 1, 14, dt);
      motion.squash = damp(motion.squash, 0, 9, dt);
      motion.swim = damp(motion.swim, walker.grounded ? THREE.MathUtils.smoothstep(wet, 0.65, 0.95) : 0, 8, dt);
      motion.talking = talking * 0.35;
      person.animate(motion, time, dt);
    },
  };
}
