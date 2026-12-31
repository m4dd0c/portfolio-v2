import * as THREE from "three";
import type { NpcId } from "./dialogue";
import { Kit } from "./kit";
import { createChai } from "./chai";
import type { Mood } from "./crowd";
import type { Act } from "./motion";
import { createPerson, type Look } from "./person";
import { MARKET, PARK, TAPRI, orient, SEASIDE, OLD_TOWN, toPlanet } from "./planet";
import { alongWall } from "./promenade";
import type { Site } from "./site";

const at = (x: number, inland: number, y: number): [number, number, number, number, number] => {
  const p = alongWall(x, inland);
  return [SEASIDE, p.x, y, p.z, p.turn + Math.PI];
};

/** district, x, height, z, which way they face when nobody's around */
const PLACES: Record<NpcId, [number, number, number, number, number]> = {
  bhai: [TAPRI, 0, 0.15, -2.05, 0],
  chacha: [MARKET, -7.7, 0.05, -3.55, -0.4],
  mali: [PARK, -0.9, 0.02, 12.3, 0.3],
  chhotu: [MARKET, 0, 0.07, -13.1, 0.2],
  auntie: at(-7.2, 4, 0.03),
  pinky: [PARK, 1, 0.72, -6.1, 0.4],
  juice: [SEASIDE, 14.8, 0.03, -12.2, -1.3],
  cabbie: [OLD_TOWN, -10.7, 0.05, 2.5, 2.6],
  potter: [OLD_TOWN, -6.4 - 0.12 * Math.sin(0.5), -0.05, 5.6 - 0.12 * Math.cos(0.5), 0.5],
  florist: [OLD_TOWN, 5.2, 0.03, 6.05, Math.PI],
  presser: [OLD_TOWN, 3.6, 0.03, 11.5, Math.PI],
};

const LOOKS: Record<NpcId, Look> = {
  bhai: { skin: "#a9693f", hair: "#33222e", top: "#efe6d6", bottom: "#4a3f56", shoes: "#6b3f31", accent: "#c8453c", height: 1.08, moustache: true, gamcha: true, beaming: true },
  chacha: { skin: "#a9693f", hair: "#d9d3da", top: "#7f9fb0", bottom: "#f6e3c0", shoes: "#6b3f31", accent: "#3f2c3c", kurta: true, glasses: true, moustache: true },
  mali: { skin: "#8f5a38", hair: "#33222e", top: "#fbf6ea", bottom: "#3f3a55", shoes: "#33222e", accent: "#33222e", cap: "#c8453c", moustache: true },
  chhotu: { skin: "#a9693f", hair: "#2e2030", top: "#f2b632", bottom: "#4a3f56", shoes: "#fbf1de", accent: "#c8453c", height: 0.86, headphones: true },
  auntie: { skin: "#b87848", hair: "#33222e", top: "#f2b632", bottom: "#8e2f5b", shoes: "#6b3f31", accent: "#6b3f31", sari: true, bun: true, height: 0.96 },
  juice: { skin: "#8f5a38", hair: "#2e2030", top: "#7a3b6b", bottom: "#f6e3c0", shoes: "#6b3f31", accent: "#f2b632", kurta: true, glasses: true },
  cabbie: { skin: "#a9693f", hair: "#8a8296", top: "#c9ab7a", bottom: "#6b5a4a", shoes: "#3f2c3c", accent: "#3f2c3c", moustache: true, cap: "#f6e3c0" },
  potter: { skin: "#8f5a38", hair: "#4a3a44", top: "#c8453c", bottom: "#7a3b6b", shoes: "#6b3f31", accent: "#f2b632", kurta: true, bun: true, dupatta: true, height: 0.95 },
  florist: { skin: "#a9693f", hair: "#2e2030", top: "#e07a9a", bottom: "#2f6b68", shoes: "#6b3f31", accent: "#f2b632", sari: true, braid: true, height: 0.96 },
  presser: { skin: "#b87848", hair: "#33222e", top: "#5fa39a", bottom: "#8e2f3b", shoes: "#6b3f31", accent: "#f6e3c0", sari: true, bun: true, height: 0.97 },
  pinky: { skin: "#a9693f", hair: "#2e2030", top: "#d9573f", bottom: "#2f6b68", shoes: "#fbf1de", accent: "#f2b632", height: 0.74, bun: true, kurta: true },
};

/** Busy hands. They stop work to talk. */
const ACTS: Partial<Record<NpcId, Act>> = { bhai: "pour", potter: "pot", presser: "iron" };

export function createPeople(sites: Site[], material: THREE.Material) {
  const towards = new THREE.Vector3();
  const inverse = new THREE.Quaternion();

  const people = (Object.keys(PLACES) as NpcId[]).map((id, i) => {
    const [k, x, y, z, turn] = PLACES[id];
    const person = createPerson(material, LOOKS[id]);
    const chai = id === "bhai" ? createChai(material, person) : null;
    // The outer group stands on the ball; the inner body turns on the spot.
    const stand = new THREE.Group();
    stand.position.copy(toPlanet(k, x, z, y));
    stand.quaternion.copy(orient(k, x, z, turn));
    stand.add(person.object);
    sites[k].root.add(stand);
    if (id === "presser") person.hands[1].add(new Kit().box(0.13, 0.09, 0.24, "#4b3a55", { at: [0, -0.33, 0.02] }).tube(0.015, 0.015, 0.16, "#9a5f3c", { at: [0, -0.26, 0.02], rot: [Math.PI / 2, 0, 0] }).mesh(material));
    if (id !== "bhai") sites[k].block(x, z, 0.4, 0.4, 1.7 + y);
    return { id, position: stand.position, stand, person, chai, talking: 0, mood: null as Mood | null, turning: 0, phase: i * 2.3 };
  });

  return {
    /** Whoever is within reach, nearest first. */
    near(player: THREE.Vector3) {
      let best: (typeof people)[number] | null = null;
      let distance = 2.5;
      for (const p of people) {
        // Bhai can chat across his counter and the benches.
        const d = p.position.distanceTo(player) - (p.id === "bhai" ? 1.3 : 0);
        if (d < distance) {
          distance = d;
          best = p;
        }
      }
      return best;
    },
    all: people,
    get: (id: NpcId) => people.find((p) => p.id === id)!,
    update(player: THREE.Vector3, talkingTo: NpcId | null, time: number, dt: number) {
      for (const p of people) {
        if (p.position.distanceTo(player) > 45) continue;
        if (p.mood && (time > p.mood.until || p.id === talkingTo)) p.mood = null;
        const talking = p.id === talkingTo || (p.mood?.speaking ?? false);
        // In a quarrel they look at each other, not at you.
        const at = p.mood?.at ?? player, d = p.position.distanceTo(at), held = talking || p.mood !== null;
        p.talking += ((talking ? 1 : 0) - p.talking) * (1 - Math.exp(-dt * 6));
        const { rotation } = p.person.object, act = ACTS[p.id];
        // Eyes and head find the player first. The feet only follow in a conversation, or when it gets uncomfortable.
        let gaze: { yaw: number; pitch: number } | null = null;
        let wanted = 0;
        if (d < (held ? 9 : 4.2) && (!act || act === "pour" || held)) {
          towards.copy(at).sub(p.position).applyQuaternion(inverse.copy(p.stand.quaternion).invert());
          const to = Math.atan2(towards.x, towards.z);
          const off = Math.atan2(Math.sin(to - rotation.y), Math.cos(to - rotation.y));
          if (held || Math.abs(off) < 1.7) gaze = { yaw: off, pitch: 0 };
          if (act === "pour") wanted = THREE.MathUtils.clamp(to, -0.4, 0.4); // There is a counter in front of him.
          else if (act === "pot") wanted = 0;
          else wanted = held || Math.abs(off) > 0.75 || Math.abs(p.turning) > 0.2 ? to : rotation.y;
        }
        const left = Math.atan2(Math.sin(wanted - rotation.y), Math.cos(wanted - rotation.y));
        p.turning += (THREE.MathUtils.clamp(left * 3.2, -2.4, 2.4) - p.turning) * (1 - Math.exp(-dt * 8));
        if (Math.abs(left) < 0.004 && Math.abs(p.turning) < 0.02) p.turning = 0;
        rotation.y += p.turning * dt;
        const busy = act && (act === "pot" || act === "pour" || !talking) ? act : p.mood?.act;
        p.person.animate({ speed: 0, air: 0, squash: 0, talking: p.talking, turn: p.turning, gaze, act: busy }, time + p.phase, dt);
        p.chai?.update(time + p.phase);
      }
    },
  };
}
