import * as THREE from "three";
import { Kit, newId } from "./kit";
import { R, standing as standOn } from "./planet";

const FUR = "#625c6e";
/** The top of the head, the ears, the paws and the tip of the tail */
const BLACK = "#38313f";
const MUZZLE = "#777083";
const DARK = "#1f1722";

/** Metres of the player's path the cat stays behind. */
const LEAD = 1.25;
const NAP_AFTER = 9;
/** The cat paddles with its back above the water, however deep you are. */
const PADDLE = R - 0.17;
const afloat = (p: THREE.Vector3) => (p.length() < PADDLE ? p.setLength(PADDLE) : p);

function createHead(material: THREE.Material) {
  const head = new THREE.Group();
  const mask = newId();
  const kit = new Kit()
    .ball(0.115, BLACK, { scale: [1.08, 0.92, 0.95], id: mask })
    .ball(0.098, FUR, { at: [0, -0.026, 0.022], scale: [1.08, 0.72, 0.96], ink: 0 })
    .ball(0.046, MUZZLE, { at: [0, -0.04, 0.084], scale: [1.15, 0.7, 0.7], ink: 0 })
    .ball(0.012, "#c98079", { at: [0, -0.018, 0.12], scale: [1.2, 0.8, 0.8], ink: 0 });
  for (const s of [-1, 1]) {
    kit.add(new THREE.ConeGeometry(0.052, 0.125, 4), BLACK, { at: [s * 0.068, 0.118, 0], rot: [0, Math.PI / 4, -s * 0.24], id: mask });
    kit.add(new THREE.ConeGeometry(0.028, 0.085, 3), "#a8757c", { at: [s * 0.068, 0.108, 0.026], rot: [0.05, 0, -s * 0.24], scale: [1, 1, 0.5], ink: 0 });
    for (const [y, end] of [[-0.03, -0.012], [-0.042, -0.05]]) kit.line([[s * 0.045, y, 0.1], [s * 0.1, y + 0.004, 0.1], [s * 0.165, end, 0.078]], 0.0028, "#d8cfd8", { ink: 0 }, 8);
  }
  const closed = new Kit();
  const open = new Kit();
  for (const s of [-1, 1]) {
    closed.ring(0.022, 0.0045, "#d8dd8a", { at: [s * 0.05, 0.022, 0.098], rot: [0, s * 0.4, Math.PI], ink: 0 }, Math.PI);
    open
      .ball(0.028, "#dfe27c", { at: [s * 0.05, 0.018, 0.087], scale: [1.05, 0.95, 0.8], rot: [0, 0, s * 0.25], ink: 0 })
      .ball(0.014, DARK, { at: [s * 0.052, 0.018, 0.105], scale: [0.55, 1.35, 0.6], ink: 0 });
  }
  const closedEyes = closed.mesh(material);
  const openEyes = open.mesh(material);
  head.add(kit.mesh(material), closedEyes, openEyes);
  return {
    head,
    eyes(isOpen: boolean) {
      openEyes.visible = isOpen;
      closedEyes.visible = !isOpen;
    },
  };
}

/** Curled up asleep, head towards +x. */
function createCurled(material: THREE.Material) {
  const group = new THREE.Group();
  const kit = new Kit()
    .ball(0.2, FUR, { scale: [1.3, 0.72, 0.95], at: [0, 0.13, 0] })
    .ball(0.13, FUR, { scale: [1, 0.85, 1.1], at: [-0.17, 0.11, 0.05] });
  kit.line([[-0.26, 0.08, 0], [-0.27, 0.06, 0.16], [-0.08, 0.05, 0.24], [0.1, 0.055, 0.23]], 0.036, FUR);
  kit.ball(0.042, BLACK, { at: [0.11, 0.055, 0.23] });
  const body = kit.mesh(material);
  const { head, eyes } = createHead(material);
  head.position.set(0.24, 0.13, 0.1);
  eyes(false);
  group.add(body, head);
  return {
    group,
    update(time: number) {
      const breath = Math.sin(time * 1.7);
      body.scale.set(1 + breath * 0.008, 1 + breath * 0.035, 1);
      head.position.y = 0.13 + breath * 0.003;
      head.rotation.set(0.35, 0.35, -0.25);
    },
  };
}

/** Up and walking, facing +z. */
function createStanding(material: THREE.Material) {
  const group = new THREE.Group();
  const fur = newId();
  const body = new THREE.Group();
  body.position.y = 0.27;
  const kit = new Kit().add(new THREE.CapsuleGeometry(0.088, 0.25, 8, 16), FUR, { rot: [Math.PI / 2, 0, 0], id: fur });
  kit.ball(0.072, FUR, { at: [0, 0.035, 0.16], scale: [0.9, 1.1, 0.9], id: fur });
  body.add(kit.mesh(material));
  const { head, eyes } = createHead(material);
  head.position.set(0, 0.115, 0.235);
  head.scale.setScalar(0.92);
  eyes(true);
  body.add(head);

  const tail = new THREE.Group();
  tail.position.set(0, 0.04, -0.2);
  tail.add(new Kit().line([[0, 0, 0], [0, 0.09, -0.1], [0, 0.25, -0.11], [0, 0.36, -0.05], [0, 0.4, 0.02]], 0.022, FUR, { id: fur }).ball(0.023, BLACK, { at: [0, 0.4, 0.024], scale: [1, 1, 1.4] }).mesh(material));
  body.add(tail);

  const legs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([sx, sz]) => {
    const leg = new THREE.Group();
    leg.position.set(sx * 0.055, -0.03, sz * 0.14);
    const limb = new Kit().add(new THREE.CapsuleGeometry(0.026, 0.17, 5, 10), FUR, { at: [0, -0.11, 0], id: fur }).ball(0.032, BLACK, { at: [0, -0.21, 0.012], scale: [1, 0.7, 1.25], ink: 0.8 });
    if (sz < 0) limb.ball(0.062, FUR, { at: [sx * 0.012, -0.03, 0.012], scale: [0.62, 1.2, 1.1], id: fur });
    leg.add(limb.mesh(material));
    body.add(leg);
    return leg;
  });
  group.add(body);

  let stride = 0;
  let swing = 0;
  let sit = 0;
  /** How far the back tips up when sitting. */
  const TIP = 0.78;
  return {
    group,
    update(time: number, dt: number, speed: number, happy: number, sitting: boolean) {
      sit += ((sitting ? 1 : 0) - sit) * (1 - Math.exp(-dt * 6));
      stride += speed * dt * 9;
      swing += ((speed > 0.1 ? Math.min(0.35 + speed * 0.09, 0.75) : 0) - swing) * (1 - Math.exp(-dt * 12));
      legs.forEach((leg, i) => (leg.rotation.x = Math.sin(stride + (i === 0 || i === 3 ? 0 : Math.PI)) * swing + sit * (i < 2 ? TIP + 0.04 : TIP - 1.5)));
      // Sitting: chest up on straight front legs, haunches on the ground
      body.rotation.x = -TIP * sit;
      body.position.y = 0.27 - 0.108 * sit + Math.abs(Math.sin(stride)) * swing * 0.03;
      tail.rotation.set(-swing * 0.5 + sit * 0.35, 0, Math.sin(time * 2.4) * 0.25);
      head.rotation.set(-happy * 0.45 + sit * TIP * 0.92, Math.sin(time * 0.7) * 0.3 * (1 - swing), Math.sin(time * 9) * 0.12 * happy);
      eyes(happy < 0.4 && time % 4.3 > 0.13);
    },
  };
}

/**
 * Sleeps on the scooter until you come close, then hops down and follows. It walks the
 * exact path you walked, so it never needs to find its own way around walls.
 * All positions are in the planet's own space.
 */
export function createCat(material: THREE.Material, bed: { p: THREE.Vector3; q: THREE.Quaternion }) {
  const object = new THREE.Group();
  const curled = createCurled(material);
  const standing = createStanding(material);
  object.add(curled.group, standing.group);
  object.position.copy(bed.p);
  object.quaternion.copy(bed.q);
  const at = object.position;

  const heart = new Kit()
    .cut([[0, -0.09], [0.09, 0.01], [0.085, 0.065], [0.045, 0.08], [0, 0.045], [-0.045, 0.08], [-0.085, 0.065], [-0.09, 0.01]], 0.03, "#e0445a", { glow: 0.6 })
    .mesh(material);
  heart.castShadow = false;
  object.add(heart);

  let state: "asleep" | "hopping" | "following" = "asleep";
  let trail: THREE.Vector3[] = [];
  let hop = 0;
  const landing = new THREE.Vector3();
  let still = 0;
  let happy = 0;
  let pettedUntil = -1;
  const facing = new THREE.Quaternion();
  const step = new THREE.Vector3();

  const turn = (direction: THREE.Vector3, amount: number) => object.quaternion.slerp(standOn(at, direction, facing), amount);

  const wake = (player: THREE.Vector3) => {
    // Jump off sideways, clear of the wheels, on whichever side the player is.
    const side = new THREE.Vector3(0, 0, 1).applyQuaternion(bed.q);
    const left = step.copy(player).sub(bed.p).dot(side) < 0;
    landing.copy(bed.p).addScaledVector(side, left ? -0.8 : 0.8).setLength(R + (left ? 0.15 : 0));
    trail = [landing.clone(), player.clone()];
    hop = 0;
    state = "hopping";
  };

  return {
    object,
    pet(time: number, player: THREE.Vector3) {
      pettedUntil = time + 1.8;
      still = 0;
      if (state === "asleep") wake(player);
    },
    update(player: THREE.Vector3, time: number, dt: number) {
      let speed = 0;
      if (state === "asleep" && player.distanceTo(bed.p) < 2.2) wake(player);
      if (state !== "asleep" && afloat(step.copy(player)).distanceTo(trail[trail.length - 1]) > 0.12) trail.push(afloat(player.clone()));

      if (state === "hopping") {
        hop = Math.min(1, hop + dt * 2.2);
        const height = THREE.MathUtils.lerp(bed.p.length(), landing.length(), hop) + Math.sin(hop * Math.PI) * 0.35;
        at.lerpVectors(bed.p, landing, hop).setLength(height);
        turn(step.copy(landing).sub(bed.p), 1 - Math.exp(-dt * 12));
        if (hop === 1) state = "following";
      } else if (state === "following") {
        let remaining = 0;
        let previous = at;
        for (const p of trail) {
          remaining += p.distanceTo(previous);
          previous = p;
        }
        speed = remaining > LEAD ? Math.min((remaining - LEAD) * 3.2, 6.5) : 0;
        let budget = speed * dt;
        while (budget > 0 && trail.length > 1) {
          step.copy(trail[0]).sub(at);
          const d = step.length();
          if (d > 0.01) turn(step, 1 - Math.exp(-dt * 10));
          if (d <= budget) at.copy(trail.shift()!);
          else at.addScaledVector(step, budget / d);
          budget -= d;
        }
        still = speed > 0.05 ? 0 : still + dt;
        if (speed <= 0.05) {
          // If you stop mid-jump the trail can end in the air: settle to your level.
          at.setLength(at.length() + (Math.max(player.length(), PADDLE) - at.length()) * (1 - Math.exp(-dt * 8)));
        }
      }

      const petted = time < pettedUntil;
      happy += ((petted ? 1 : 0) - happy) * (1 - Math.exp(-dt * 8));
      const lying = state === "asleep" || (still > NAP_AFTER && at.length() > R - 0.03);
      curled.group.visible = lying;
      standing.group.visible = !lying;
      curled.update(time);
      standing.update(time, dt, speed, happy, state === "following" && still > 1.1 && at.length() > R - 0.03);

      heart.visible = happy > 0.05;
      heart.scale.setScalar(Math.max(happy, 0.001));
      heart.position.set(0, 0.68 + Math.sin(time * 5) * 0.03, 0.1);
      heart.rotation.y = time * 2.5;
    },
  };
}
