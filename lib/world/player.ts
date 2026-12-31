import * as THREE from "three";
import type { Solid } from "./physics";
import type { Motion } from "./motion";
import { createPerson } from "./person";
import { R, walk, type Walker } from "./planet";
import { DEPTH, FLOAT } from "./water";

/** The only pace there is: an easy run. */
export const RUN = 4.2;
const JUMP = 4.7;
/** An unhurried crawl. */
const SWIM = 1.9;
/** In water up to here the feet leave the ground, and they find it again when it is a little shallower. */
const AFLOAT = 1, STANDING = 0.88;

const damp = (from: number, to: number, rate: number, dt: number) => from + (to - from) * (1 - Math.exp(-rate * dt));
export const turnTowards = (from: number, to: number, amount: number) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * amount;

const UP = new THREE.Vector3(0, 1, 0);

/**
 * The player never leaves the top of the ball: walking rolls the planet underneath them.
 * That way camera, sun and sky can all pretend the world is flat.
 */
export function createPlayer(material: THREE.Material, solids: Solid[][], planet: THREE.Object3D, spawn: THREE.Vector3, heading: number, onStep: (weight: number) => void, onSplash: (at: THREE.Vector3, force: number, foot: boolean) => void) {
  const person = createPerson(material, {
    skin: "#e2a57c", hair: "#2b2130", top: "#f8edd2", bottom: "#e79a9c", shoes: "#cf8a4e", accent: "#f0703f", height: 0.93,
    summer: { hat: "#efdcb2", ribbon: "#f0703f", waistcoat: "#a8c0ae", socks: "#c4747a" },
  });
  const walker: Walker = { p: spawn.clone(), vy: 0, grounded: true };
  const velocity = new THREE.Vector3();
  const inverse = new THREE.Quaternion();
  const roll = new THREE.Quaternion();
  const top = new THREE.Vector3();
  const motion = { speed: 0, air: 0, rise: 0, squash: 0, talking: 0, turn: 0, gaze: null, idle: null, water: 0, swim: 0, onStep: () => onStep(1),
    onSplash: (what: "hand" | "foot", i: number) => {
      const foot = what === "foot";
      onSplash(person.object.localToWorld(foot ? person.foot(i, splash) : person.hand(i, splash)), foot ? 0.4 : 1, foot);
    },
  } satisfies Motion as Required<Omit<Motion, "act">>;
  const splash = new THREE.Vector3();
  /** How far a plunge has taken the swimmer under, and how fast that is changing. */
  const plunge = { y: 0, v: 0 };
  let lastHeading = heading;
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
    /** 1 while swimming. */
    get swim() {
      return motion.swim;
    },
    /** What to do while standing about; see lull.ts. */
    set idle(idle: Motion["idle"]) {
      motion.idle = idle ?? null;
    },
    get grounded() {
      return walker.grounded;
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
      // Wading is slower, and slower still with water up to the waist.
      const depth = R - walker.p.length();
      const wet = THREE.MathUtils.clamp(depth / DEPTH, 0, 1), waist = THREE.MathUtils.smoothstep(depth, 0.4, 0.95);
      if (walker.grounded) motion.swim = depth > (motion.swim ? STANDING : AFLOAT) ? 1 : 0;
      const pace = motion.swim ? SWIM / RUN : (1 - wet * 0.35) * (1 - waist * 0.36);
      want = { x: want.x * pace, z: want.z * pace };
      // Off the mark briskly, and a step or so to stop
      // In the water it takes a stroke or two to get going, and you glide to a stop.
      const grip = motion.swim ? (want.x || want.z ? 2.2 : 1.3) : walker.grounded ? (want.x || want.z ? 8 : 10) : 3;
      velocity.x = damp(velocity.x, want.x, grip, dt);
      velocity.z = damp(velocity.z, want.z, grip, dt);
      jumpQueued -= dt;
      if (jumpQueued > 0 && walker.grounded) {
        // Out of your depth there is nothing to push off from but water.
        walker.vy = motion.swim ? 2.1 : JUMP * (1 - waist * 0.4);
        walker.grounded = false;
        jumpQueued = 0;
      }

      const fall = Math.min(0, walker.vy);
      inverse.copy(planet.quaternion).invert();
      walk(walker, velocity.clone().applyQuaternion(inverse), dt, 0.24, 1.7, solids);
      // Roll the planet by the shortest turn that brings the player back to the top.
      top.copy(walker.p).normalize().applyQuaternion(planet.quaternion);
      this.moved.set(top.x * R, 0, top.z * R);
      planet.quaternion.premultiply(roll.setFromUnitVectors(top, UP)).normalize();
      planet.updateMatrixWorld();
      // Keep only the speed we really achieved, so walking into a wall stops the legs.
      if (dt > 0) velocity.copy(this.moved).divideScalar(dt);
      if (!wasGrounded && walker.grounded) {
        const under = THREE.MathUtils.clamp((R - walker.p.length()) / FLOAT, 0, 1);
        motion.squash = 1 - under;
        onStep(1.8);
        if (under > 0.15) onSplash(splash.set(0, 0, 0), Math.min(5, -fall * (0.5 + under * 0.5)), false);
        // Water gives way, then pushes back.
        plunge.v += fall * 0.62 * under;
      }
      const steps = Math.max(1, Math.ceil(dt / 0.012)), h = dt / steps;
      for (let i = 0; i < steps; i++) {
        plunge.v += (-26 * plunge.y - 5 * plunge.v) * h;
        plunge.y += plunge.v * h;
      }

      motion.speed = velocity.length();
      if (Math.hypot(want.x, want.z) > 0.2) heading = turnTowards(heading, Math.atan2(want.x, want.z), 1 - Math.exp(-dt * (motion.swim ? 3.6 : 10)));
      // Kerbs are instant for physics but smoothed for the eye.
      const height = walker.p.length() - R;
      shownY = walker.grounded ? damp(shownY, height, 18, dt) : height;
      if (walker.grounded) motion.water = Math.max(0, -shownY);
      person.object.position.y = shownY + plunge.y;
      person.object.rotation.y = heading;
      motion.air = damp(motion.air, walker.grounded ? 0 : 1, 14, dt);
      motion.squash = damp(motion.squash, 0, 9, dt);
      motion.rise = walker.vy;
      motion.talking = talking * 0.35;
      motion.gaze = talking > 0 ? { yaw: 0, pitch: 0 } : null;
      if (dt > 0) motion.turn = damp(motion.turn, turnTowards(0, heading - lastHeading, 1) / dt, 14, dt);
      lastHeading = heading;
      person.animate(motion, time, dt);
    },
  };
}
