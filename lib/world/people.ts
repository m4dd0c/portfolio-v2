import * as THREE from "three";
import type { NpcId } from "./dialogue";
import { Kit } from "./kit";
import { type Act, createPerson, type Look } from "./person";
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
  chacha: [MARKET, -8.9, 0.05, -3.1, 0.4],
  mali: [PARK, -0.9, 0.02, 12.3, 0.3],
  chhotu: [MARKET, 0, 0.07, -13.1, 0.2],
  auntie: at(-7.2, 4, 0.03),
  pinky: [PARK, 1, 0.72, -6.1, 0.4],
  juice: [TAPRI, 8.8, 0.15, -2.5, 0.2],
  cabbie: [OLD_TOWN, -10.7, 0.05, 2.5, 2.6],
  potter: [OLD_TOWN, -6.4 - 0.12 * Math.sin(0.5), -0.05, 5.6 - 0.12 * Math.cos(0.5), 0.5],
  florist: [OLD_TOWN, 5.2, 0.03, 6.05, Math.PI],
  presser: [OLD_TOWN, 3.6, 0.03, 11.5, Math.PI],
};

const LOOKS: Record<Exclude<NpcId, "bhai">, Look> = {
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
const ACTS: Partial<Record<NpcId, Act>> = { potter: "pot", presser: "iron" };

export function createPeople(sites: Site[], material: THREE.Material, chaiwala: THREE.Object3D) {
  const towards = new THREE.Vector3();
  const inverse = new THREE.Quaternion();

  const people = (Object.keys(PLACES) as NpcId[]).map((id) => {
    const [k, x, y, z, turn] = PLACES[id];
    const person = id === "bhai" ? null : createPerson(material, LOOKS[id]);
    const body = person?.object ?? chaiwala;
    // The outer group stands on the ball; the inner body turns on the spot.
    const stand = new THREE.Group();
    stand.position.copy(toPlanet(k, x, z, y));
    stand.quaternion.copy(orient(k, x, z, turn));
    stand.add(body);
    sites[k].root.add(stand);
    if (person && id === "presser") person.hands[1].add(new Kit().box(0.13, 0.09, 0.24, "#4b3a55", { at: [0, -0.33, 0.02] }).tube(0.015, 0.015, 0.16, "#9a5f3c", { at: [0, -0.26, 0.02], rot: [Math.PI / 2, 0, 0] }).mesh(material));
    if (person) sites[k].block(x, z, 0.4, 0.4, 1.7 + y);
    return { id, position: stand.position, stand, body, person, talking: 0 };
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
    get: (id: NpcId) => people.find((p) => p.id === id)!,
    update(player: THREE.Vector3, talkingTo: NpcId | null, time: number, dt: number) {
      for (const p of people) {
        const d = p.position.distanceTo(player);
        if (d > 45) continue;
        const ease = 1 - Math.exp(-dt * 6);
        p.talking += ((p.id === talkingTo ? 1 : 0) - p.talking) * ease;
        // Notice the player when they come close.
        let turn = 0;
        if (d < 4 && (!ACTS[p.id] || (p.id === talkingTo && ACTS[p.id] !== "pot"))) {
          towards.copy(player).sub(p.position).applyQuaternion(inverse.copy(p.stand.quaternion).invert());
          turn = Math.atan2(towards.x, towards.z);
          // Bhai has a counter in front of him and chai in the air.
          if (!p.person) turn = THREE.MathUtils.clamp(turn, -0.5, 0.5);
        }
        p.body.rotation.y += Math.atan2(Math.sin(turn - p.body.rotation.y), Math.cos(turn - p.body.rotation.y)) * ease * 0.7;
        if (p.person) p.person.animate({ speed: 0, air: 0, squash: 0, talking: p.talking, act: ACTS[p.id] === "pot" || p.id !== talkingTo ? ACTS[p.id] : undefined }, time, dt);
        else p.body.position.y = Math.abs(Math.sin(time * 5)) * 0.014 * p.talking;
      }
    },
  };
}
