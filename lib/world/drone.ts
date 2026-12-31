import * as THREE from "three";
import { R } from "./planet";

const UP = new THREE.Vector3(0, 1, 0);
/** Above the summit and its trees. */
const LOWEST = R + 17;
const SECONDS = 1.8;
/** Higher than the evening sun, so that more of the planet is lit from above. */
const HIGH_SUN = new THREE.Vector3(-0.62, 1, 0.55).normalize();

/**
 * A camera that flies around the planet, looking down.
 *
 * Everything is worked out as if it hovered right above the player, then turned about the
 * planet's centre by `orbit`. The sun is turned too, so the side in view is always lit.
 */
export function createDrone() {
  const goal = new THREE.Quaternion();
  const orbit = new THREE.Quaternion();
  const turned = new THREE.Quaternion();
  const step = new THREE.Quaternion();
  const ahead = new THREE.Vector3(0, 0, -1);
  const axis = new THREE.Vector3();
  const over = new THREE.Vector3();
  const below = new THREE.Vector3();
  const forward = new THREE.Vector3();
  const sun = { direction: new THREE.Vector3(), blend: 0 };
  let flying = false;
  let progress = 0;
  let whole = R * 3;
  let distanceTo = whole;
  let distance = whole;

  return {
    get flying() {
      return flying;
    },
    /** True until the camera is all the way back on the street. */
    get airborne() {
      return flying || progress > 0;
    },
    /** `yaw` is where the street camera stands, so that "up" on screen stays the way you were facing. */
    launch(yaw: number) {
      flying = true;
      if (progress > 0) return;
      goal.identity();
      orbit.identity();
      ahead.set(-Math.sin(yaw), 0, -Math.cos(yaw));
      distance = distanceTo = whole;
    },
    land() {
      flying = false;
    },
    /** How far out the whole planet fits on screen. */
    fit(fov: number, aspect: number) {
      const wasWhole = distanceTo === whole;
      const half = Math.tan(THREE.MathUtils.degToRad(fov / 2));
      whole = (R + 7) / Math.sin(Math.atan(half * Math.min(1, aspect)));
      distanceTo = wasWhole ? whole : Math.min(distanceTo, whole);
    },
    /** Radians along the ground, to the right and up as seen on screen. */
    fly(right: number, up: number) {
      const angle = Math.hypot(right, up);
      if (angle < 1e-6) return;
      axis.crossVectors(ahead, UP).multiplyScalar(-up).addScaledVector(ahead, right).normalize().applyQuaternion(goal);
      goal.premultiply(step.setFromAxisAngle(axis, angle)).normalize();
    },
    /** Dragging by `dx`, `dy` pixels keeps the ground under the finger. */
    drag(dx: number, dy: number, fov: number, screenHeight: number) {
      const perPixel = (2 * Math.tan(THREE.MathUtils.degToRad(fov / 2)) * (distance - R)) / screenHeight / R;
      this.fly(-dx * perPixel, dy * perPixel);
    },
    /** Above 1 climbs, below 1 descends. */
    zoom(factor: number) {
      distanceTo = THREE.MathUtils.clamp(R + (distanceTo - R) * factor, LOWEST, whole);
    },
    /** Moves `position` and `target` from the street camera towards the drone. Returns how much of the way. */
    update(dt: number, instant: boolean, centre: THREE.Vector3, position: THREE.Vector3, target: THREE.Vector3, up: THREE.Vector3, streetSun: THREE.Vector3) {
      progress = instant ? Number(flying) : THREE.MathUtils.clamp(progress + (flying ? dt : -dt) / SECONDS, 0, 1);
      const t = progress * progress * progress * (progress * (progress * 6 - 15) + 10);
      sun.blend = t;
      sun.direction.copy(streetSun).lerp(HIGH_SUN, t).normalize();
      up.copy(UP);
      if (progress === 0) return sun;

      orbit.slerp(goal, 1 - Math.exp(-9 * dt));
      distance += (distanceTo - distance) * (1 - Math.exp(-6 * dt));
      turned.identity().slerp(orbit, t);
      sun.direction.applyQuaternion(turned);

      // Low down, look ahead rather than straight at the rooftops.
      const low = 1 - THREE.MathUtils.smoothstep(distance, LOWEST, LOWEST + 22);
      forward.copy(UP).multiplyScalar(Math.cos(0.5)).addScaledVector(ahead, Math.sin(0.5)).multiplyScalar(R * low);
      below.copy(target).sub(centre).lerp(forward, t);
      // Coming home from the far side, climb a little to clear the roofs on the way.
      const arc = Math.sin(Math.PI * t) * turned.angleTo(step.identity()) * 9;
      over.copy(UP).multiplyScalar(distance);
      over.lerpVectors(position.clone().sub(centre), over, t).addScaledVector(UP, arc);

      position.copy(over).applyQuaternion(turned).add(centre);
      target.copy(below).applyQuaternion(turned).add(centre);
      up.lerp(ahead, t).normalize().applyQuaternion(turned);
      return sun;
    },
  };
}
