import * as THREE from "three";
import { Kit, newId } from "./kit";

export type Look = {
  skin: string;
  hair: string;
  top: string;
  bottom: string;
  shoes: string;
  accent: string;
  height?: number;
  backpack?: boolean;
  moustache?: boolean;
  /** Long shirt over the trousers. */
  kurta?: boolean;
  sari?: boolean;
  cap?: string;
  bun?: boolean;
  glasses?: boolean;
  headphones?: boolean;
  /** A long plait down the back. */
  braid?: boolean;
  /** A scarf over the shoulder, in the accent colour. */
  dupatta?: boolean;
};

/** Things people do with their hands (or legs) besides walking and talking. */
export type Act = "sit" | "pot" | "iron" | "water" | "hold" | "cheer";

export type Motion = { speed: number; air: number; squash: number; talking: number; /** 0 on foot, 1 afloat. */ swim?: number; act?: Act };

const lerp = THREE.MathUtils.lerp;
const AHEAD = new THREE.Vector3(0, 0, 1);

function joint(parent: THREE.Object3D, x: number, y: number, z: number) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}

/** A person built from joints. Faces +z, feet at y = 0. */
export function createPerson(material: THREE.Material, look: Look) {
  const { skin, hair, top, bottom, shoes, accent } = look;
  const object = new THREE.Group();
  const body = joint(object, 0, 0, 0);
  body.scale.setScalar(look.height ?? 1);
  const hips = joint(body, 0, 0.88, 0);

  // Parts that share an ID are drawn as one shape, with no line across the joint.
  const topId = newId();
  const skinId = newId();
  const bottomId = newId();

  const torso = joint(hips, 0, 0, 0);
  const chest = new Kit()
    // Waist, ribs and sloping shoulders, flattened front to back
    .turned([[0.001, -0.02], [0.142, 0], [0.132, 0.12], [0.15, 0.28], [0.168, 0.4], [0.14, 0.485], [0.055, 0.525], [0.001, 0.53]], top, { scale: [1.08, 1, 0.66], id: topId })
    .turned([[0.001, -0.14], [0.13, -0.1], [0.15, -0.02], [0.138, 0.05], [0.001, 0.06]], bottom, { scale: [1.08, 1, 0.74], id: bottomId })
    .tube(0.042, 0.05, 0.13, skin, { at: [0, 0.56, 0.004], id: skinId });
  if (look.kurta) chest.turned([[0.21, -0.36], [0.185, -0.2], [0.155, 0], [0.135, 0.14]], top, { scale: [1.05, 1, 0.74], id: topId });
  if (look.sari) {
    chest.turned([[0.235, -0.84], [0.2, -0.5], [0.165, -0.05], [0.14, 0.1]], bottom, { scale: [1.05, 1, 0.85] });
    chest.line([[-0.12, -0.02, 0.09], [0, 0.22, 0.125], [0.13, 0.46, 0.06], [0.13, 0.4, -0.1], [0.08, -0.1, -0.15]], 0.045, bottom, { scale: [1, 1, 0.9] });
  }
  if (look.dupatta) chest.line([[-0.15, -0.25, -0.12], [-0.11, 0.4, -0.12], [-0.06, 0.5, 0.05], [0.06, 0.3, 0.125], [0.17, 0.02, 0.09], [0.2, -0.3, 0.05]], 0.034, accent, { scale: [1, 1, 1] });
  if (look.backpack) {
    chest.soft(0.27, 0.36, 0.14, 0.06, accent, { at: [0, 0.29, -0.17] }).soft(0.19, 0.15, 0.05, 0.02, accent, { at: [0, 0.21, -0.25] });
    for (const s of [-1, 1]) chest.line([[s * 0.09, 0.5, -0.05], [s * 0.105, 0.5, 0.05], [s * 0.1, 0.36, 0.115], [s * 0.115, 0.2, 0.08]], 0.018, accent);
  }
  torso.add(chest.mesh(material));

  const head = joint(torso, 0, 0.61, 0.008);
  const face = new Kit()
    .ball(0.112, skin, { at: [0, 0.115, 0], scale: [0.92, 1.08, 0.98], id: skinId })
    .ball(0.078, skin, { at: [0, 0.045, 0.024], scale: [0.95, 0.85, 1], id: skinId })
    .ball(0.016, skin, { at: [0, 0.088, 0.112], scale: [0.85, 1.1, 1], ink: 0.45 })
    .line([[-0.024, 0.036, 0.1], [0, 0.031, 0.106], [0.024, 0.036, 0.1]], 0.004, "#7a3b3b", { ink: 0 });
  if (look.cap) {
    face.add(new THREE.SphereGeometry(0.122, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), look.cap, { at: [0, 0.135, -0.004] }).soft(0.17, 0.018, 0.12, 0.008, look.cap, { at: [0, 0.142, 0.14], rot: [0.12, 0, 0] });
    face.ball(0.105, hair, { at: [0, 0.095, -0.03], scale: [0.98, 0.8, 0.85] });
  } else {
    face.add(new THREE.SphereGeometry(0.124, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), hair, { at: [0, 0.128, -0.014], rot: [-0.42, 0, 0], scale: [0.96, 1.08, 1] });
    if (!look.sari) for (const [x, y, r] of [[-0.05, 0.225, 0.045], [0.01, 0.24, 0.05], [0.06, 0.22, 0.042]]) face.ball(r, hair, { at: [x, y, 0.055], scale: [1.2, 0.75, 1.1], ink: 0.6 });
  }
  if (look.bun) face.ball(0.06, hair, { at: [0, 0.13, -0.135] });
  if (look.braid) face.line([[0, 0.14, -0.12], [0, -0.02, -0.15], [0.03, -0.2, -0.17], [0.02, -0.4, -0.15]], 0.03, hair).ball(0.03, accent, { at: [0.02, -0.41, -0.15] });
  if (look.moustache) face.line([[-0.042, 0.048, 0.1], [0, 0.062, 0.114], [0.042, 0.048, 0.1]], 0.012, hair, { ink: 0 });
  for (const s of [-1, 1]) {
    face.ball(0.0165, "#fffaf0", { at: [s * 0.04, 0.112, 0.096], scale: [1.15, 0.9, 0.5], ink: 0 });
    face.ball(0.0105, "#2e2030", { at: [s * 0.039, 0.112, 0.105], scale: [1, 1.15, 0.5], ink: 0 });
    face.box(0.038, 0.009, 0.01, hair, { at: [s * 0.041, 0.143, 0.1], rot: [0, 0, -s * 0.1], ink: 0 });
    face.ball(0.024, skin, { at: [s * 0.103, 0.1, -0.005], scale: [0.45, 1, 0.75], id: skinId });
    if (look.glasses) face.ring(0.028, 0.004, "#2e2030", { at: [s * 0.041, 0.112, 0.113], ink: 0 });
    if (look.headphones) face.tube(0.042, 0.042, 0.035, accent, { at: [s * 0.118, 0.105, 0], rot: [0, 0, Math.PI / 2] });
  }
  if (look.headphones) face.ring(0.128, 0.013, accent, { at: [0, 0.115, 0] }, Math.PI);
  head.add(face.mesh(material));

  const limbs = [-1, 1].map((side) => {
    const thigh = joint(hips, side * 0.078, -0.05, 0);
    const legs = !look.sari;
    if (legs) thigh.add(new Kit().turned([[0.001, -0.44], [0.055, -0.42], [0.062, -0.3], [0.082, -0.08], [0.07, 0.03], [0.001, 0.06]], bottom, { id: bottomId }).mesh(material));
    const shin = joint(thigh, 0, -0.39, 0);
    const lower = new Kit()
      .soft(0.088, 0.075, 0.225, 0.036, shoes, { at: [0, -0.393, 0.045] })
      .box(0.09, 0.022, 0.225, accent, { at: [0, -0.429, 0.045], ink: 0.5 });
    if (legs) lower.turned([[0.001, -0.37], [0.052, -0.36], [0.05, -0.28], [0.064, -0.12], [0.056, 0], [0.001, 0.05]], bottom, { id: bottomId });
    shin.add(lower.mesh(material));

    const armId = newId();
    const arm = joint(torso, side * 0.17, 0.445, 0);
    arm.add(
      new Kit()
        .turned([[0.001, -0.19], [0.056, -0.18], [0.058, -0.08], [0.052, 0.01], [0.001, 0.045]], top, { id: topId })
        .turned([[0.001, -0.29], [0.031, -0.27], [0.038, -0.14], [0.001, -0.1]], skin, { id: armId })
        .mesh(material),
    );
    const forearm = joint(arm, 0, -0.265, 0);
    forearm.add(
      new Kit()
        .turned([[0.001, -0.25], [0.022, -0.235], [0.034, -0.08], [0.03, 0], [0.001, 0.03]], skin, { id: armId })
        .ball(0.036, skin, { at: [0, -0.272, 0.004], scale: [0.6, 1.15, 0.95], id: armId })
        .ball(0.014, skin, { at: [0, -0.255, 0.034], scale: [0.8, 1.7, 0.8], id: armId })
        .mesh(material),
    );
    return { side, thigh, shin, arm, forearm };
  });

  let stride = Math.random() * 6;
  let swing = 0;
  let stroke = 0;
  let prone = 0;
  const RUN = 5.2;

  const perform = (act: Act, time: number) => {
    const [left, right] = limbs;
    if (act === "sit" || act === "pot") {
      hips.position.y = 0.52;
      for (const l of limbs) {
        l.thigh.rotation.x = -1.45;
        l.thigh.rotation.z = l.side * (act === "pot" ? 0.32 : 0.06);
        l.shin.rotation.x = 1.4 + Math.sin(time * 1.3 + l.side) * (act === "sit" ? 0.12 : 0);
        l.arm.rotation.x = act === "sit" ? -0.5 : -0.95 + Math.sin(time * 1.6) * 0.06;
        l.arm.rotation.z = act === "sit" ? l.side * 0.12 : -l.side * 0.14;
        l.forearm.rotation.x = act === "sit" ? -0.6 : -0.5 + Math.sin(time * 1.6 + 1) * 0.08;
      }
      if (act === "pot") [torso.rotation.x, head.rotation.x] = [0.32, 0.25];
    } else if (act === "iron") {
      const sweep = Math.sin(time * 2.1);
      right.arm.rotation.set(-0.85 - Math.abs(sweep) * 0.12, 0, -0.1 + sweep * 0.32);
      right.forearm.rotation.x = -0.45;
      left.arm.rotation.set(-0.7, 0, -0.1);
      left.forearm.rotation.x = -0.5;
      [torso.rotation.x, head.rotation.x] = [0.2, 0.3];
    } else if (act === "water") {
      right.arm.rotation.set(-1.0 + Math.sin(time * 1.1) * 0.08, 0, Math.sin(time * 0.7) * 0.15);
      right.forearm.rotation.x = -0.25;
      head.rotation.x = 0.3;
    } else if (act === "hold") {
      for (const l of limbs) {
        l.arm.rotation.set(-0.55, 0, -l.side * 0.18);
        l.forearm.rotation.x = -1.15;
      }
    } else {
      const hop = Math.abs(Math.sin(time * 5.2));
      hips.position.y += hop * 0.12;
      for (const l of limbs) l.arm.rotation.set(-2.6 + Math.sin(time * 10 + l.side) * 0.25, 0, l.side * 0.25);
    }
  };

  return {
    object,
    /** What a hand holds should hang from here. */
    hands: limbs.map((l) => l.forearm),
    animate(m: Motion, time: number, dt: number) {
      const effort = Math.min(m.speed / RUN, 1);
      stride += m.speed * dt * lerp(3.9, 2.6, effort);
      swing += ((m.speed > 0.15 ? lerp(0.42, 0.95, effort) : 0) - swing) * (1 - Math.exp(-dt * 12));
      const rest = 1 - Math.min(swing * 2, 1);
      const breath = Math.sin(time * 1.9) * rest;

      limbs.forEach(({ side, thigh, shin, arm, forearm }, i) => {
        const phase = stride + i * Math.PI;
        const lift = Math.max(0, Math.cos(phase));
        const crouch = m.squash * 0.45;
        thigh.rotation.x = lerp(-Math.sin(phase) * swing - crouch - swing * 0.12, i ? -0.75 : 0.2, m.air);
        shin.rotation.x = lerp(lift * swing * 1.5 + crouch * 2 + swing * 0.12, i ? 0.95 : 0.6, m.air);
        // Hands move in little beats while talking.
        const gesture = m.talking * (0.55 + 0.45 * Math.sin(time * 4.2 + i * 2.1));
        arm.rotation.x = lerp(Math.sin(phase) * swing * 0.85, i ? 0.4 : -0.7, m.air) - gesture * 0.45;
        arm.rotation.z = side * (0.13 + breath * 0.012 + gesture * 0.1);
        forearm.rotation.x = -0.16 - swing * 1.05 * effort - swing * 0.25 - m.air * 0.4 - gesture * 1.1;
      });
      // Weight shifts from foot to foot when standing.
      const sway = Math.sin(time * 0.6) * rest;
      hips.position.set(sway * 0.012, 0.88 + Math.abs(Math.cos(stride)) * swing * 0.05 - swing * 0.035 - m.squash * 0.1, 0);
      hips.rotation.y = -Math.sin(stride) * swing * 0.1;
      torso.rotation.set(effort * 0.16 + breath * 0.01, Math.sin(stride) * swing * 0.22, -sway * 0.02);
      head.rotation.set(-effort * 0.1 + breath * 0.02 + m.talking * Math.sin(time * 5) * 0.05, -Math.sin(stride) * swing * 0.1 + Math.sin(time * 0.43) * 0.12 * rest * (1 - m.talking), m.talking * Math.sin(time * 2.3) * 0.05);

      if (m.act) perform(m.act, time);

      const swim = m.swim ?? 0;
      prone += ((m.speed > 0.4 ? swim : 0) - prone) * (1 - Math.exp(-dt * 5));
      if (swim < 0.01 && prone < 0.01) {
        body.position.set(0, 0, 0);
        body.rotation.x = 0;
        return;
      }
      // Moving, the body lies along the surface and crawls; at rest it treads water upright.
      stroke += dt * (2.2 + m.speed * 1.5);
      const tilt = prone * 1.25;
      body.rotation.x = tilt;
      body.position.set(0, 1.32 * (1 - Math.cos(tilt)) + Math.sin(time * 2.1) * 0.03 * swim, 0).addScaledVector(AHEAD, -Math.sin(tilt));
      head.rotation.x -= prone * 0.75;
      limbs.forEach(({ side, thigh, shin, arm, forearm }, i) => {
        const kick = Math.sin(time * 9 + i * Math.PI) * 0.28;
        thigh.rotation.x = lerp(thigh.rotation.x, lerp(Math.sin(time * 3 + i * Math.PI) * 0.35 - 0.2, kick, prone), swim);
        shin.rotation.x = lerp(shin.rotation.x, lerp(0.5, 0.2, prone), swim);
        // Round and round for the crawl, small sweeps out to the sides when treading.
        const round = (stroke + i * Math.PI) % (Math.PI * 2);
        arm.rotation.x = lerp(arm.rotation.x, lerp(-0.7, round, prone), swim);
        arm.rotation.z = lerp(arm.rotation.z, side * lerp(1.05 + Math.sin(time * 3) * 0.2, 0.12, prone), swim);
        forearm.rotation.x = lerp(forearm.rotation.x, lerp(-0.4, -0.25 - 0.6 * Math.max(0, Math.sin(round)), prone), swim);
      });
    },
  };
}
