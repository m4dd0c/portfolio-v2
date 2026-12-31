import * as THREE from "three";
import { Kit } from "./kit";
import { floorAt, occupied, type Solid } from "./physics";
import { TERRACE } from "./oldtown";
import { heightAt } from "./water";
import type { Act } from "./motion";
import { createPerson, type Look } from "./person";
import { MARKET, HILL, PARK, TAPRI, orient, R, SEASIDE, standing, OLD_TOWN, toFlat, toPlanet } from "./planet";
import { alongWall } from "./promenade";
import { bendAt } from "./road";
import { STAGE } from "./seaside";
import type { Site } from "./site";

const SKINS = ["#a9693f", "#8f5a38", "#b87848", "#c98d5c"];
const base = { hair: "#2e2030", shoes: "#6b3f31" };
const LOOKS: Omit<Look, "skin">[] = [
  { ...base, top: "#7f9fb0", bottom: "#4a3f56", accent: "#3f2c3c", moustache: true },
  { ...base, top: "#e07a9a", bottom: "#2f6b68", accent: "#6b3f31", sari: true, bun: true, height: 0.95 },
  { ...base, top: "#f6e3c0", bottom: "#f6e3c0", accent: "#6b3f31", kurta: true, hair: "#d9d3da", glasses: true },
  { ...base, top: "#5f8f4e", bottom: "#3f5f94", accent: "#f2b632", shoes: "#fbf1de", backpack: true, height: 0.9 },
  { ...base, top: "#c8453c", bottom: "#33222e", accent: "#33222e", cap: "#3d78a8" },
  { ...base, top: "#f2b632", bottom: "#7a3b6b", accent: "#6b3f31", sari: true, bun: true, height: 0.96, glasses: true },
];

const teen = (top: string, bottom: string, more: Partial<Look> = {}): Omit<Look, "skin"> => ({ ...base, top, bottom, accent: "#fbf1de", shoes: "#fbf1de", height: 0.93, ...more });
const TEENS = [
  teen("#f2b632", "#3f5f94", { braid: true }), teen("#5fa39a", "#33222e", { cap: "#c8453c" }), teen("#c8453c", "#4a3f56", { headphones: true }),
  teen("#e07a9a", "#3f5f94", { bun: true }), teen("#fbf1de", "#6b5a4a", { backpack: true }), teen("#7a3b6b", "#4a3f56", { braid: true, glasses: true }),
];
/** The women of the old town. */
const WOMEN: Omit<Look, "skin">[] = [
  { ...base, top: "#f2b632", bottom: "#8e2f3b", accent: "#5fa39a", kurta: true, dupatta: true, braid: true, height: 0.95 },
  { ...base, top: "#5fa39a", bottom: "#7a3b6b", accent: "#6b3f31", sari: true, bun: true, height: 0.95 },
  { ...base, top: "#e8964a", bottom: "#3d78a8", accent: "#6b3f31", sari: true, braid: true, height: 0.97 },
  { ...base, top: "#7a3b6b", bottom: "#f6e3c0", accent: "#e07a9a", kurta: true, dupatta: true, bun: true, height: 0.94, glasses: true, hair: "#8a8296" },
];
const KIDS: Omit<Look, "skin">[] = [
  { ...base, top: "#f2b632", bottom: "#3f5f94", accent: "#c8453c", height: 0.7, braid: true },
  { ...base, top: "#c8453c", bottom: "#4a3f56", accent: "#fbf1de", height: 0.74, cap: "#3d78a8" },
  { ...base, top: "#5fa39a", bottom: "#6b5a4a", accent: "#f2b632", height: 0.66 },
  { ...base, top: "#e07a9a", bottom: "#2f6b68", accent: "#f2b632", height: 0.72, bun: true, kurta: true },
  { ...base, top: "#7fa85a", bottom: "#33222e", accent: "#f6e3c0", height: 0.68, backpack: true },
];

/** Someone in one place: district, x, z, facing, and optionally who they are, what they do and how high up. */
type Spot = { at: [number, number, number, number]; look?: Omit<Look, "skin">; act?: Act; y?: number };
const spots = (list: [number, number, number, number][]): Spot[] => list.map((at) => ({ at }));
/** On the promenade: `inland` metres from the beach, turned `turn` away from facing the sea. */
const bay = (x: number, inland: number, turn: number, look?: Omit<Look, "skin">): Spot => {
  const p = alongWall(x, inland);
  return { at: [SEASIDE, p.x, p.z, p.turn + turn], look };
};
/** Sitting on the sea wall, side by side, watching the sun go down. */
const onWall = (x: number, looks: Omit<Look, "skin">[], turn = 0.25): Spot[] =>
  looks.map((look, i) => {
    const gap = 0.52;
    const lean = looks.length > 1 ? (i - (looks.length - 1) / 2) * -2 * turn : 0;
    return { ...bay(x + (i - (looks.length - 1) / 2) * gap, 0.72, lean, look), act: "sit", y: 0.06 };
  });

const STANDING: Spot[] = [
  ...spots([
    // A cricket match: keeper, batter, bowler, and fielders who are mostly talking
    [TAPRI, -4.3, 12.9, 1.57], [TAPRI, -1.9, 11.6, 1.3], [TAPRI, 7.4, 12.0, -1.57], [TAPRI, 4.6, 9.2, -0.9],
    [TAPRI, 2.2, 15.9, 3], [TAPRI, 10.2, 11.0, -1.4], [TAPRI, 9.4, 11.9, -1.9], [TAPRI, -6.3, 8.2, 0.6],
    // The market, and the circle at the end of its gully
    [MARKET, 12.6, 3.2, 2.6], [MARKET, -13.2, 3.4, 0.9], [MARKET, -1.35, -11.6, 2.2], [MARKET, 1.3, -11.5, -2.3], [MARKET, 0.9, -10.8, -2.7],
    [PARK, 6.4, -3.6, 3], [PARK, 7.2, 8.4, -2.3], [PARK, 6.3, 7.7, 0.9], [PARK, -4.6, 5.6, 1.2], [PARK, -3.7, 5.8, -1.8],
  ]),
  // The old town at work: vases, watering, washing, and catching up on the terrace
  { at: [OLD_TOWN, -4.2, 9.7, 2.9], look: WOMEN[0], act: "hold" },
  { at: [OLD_TOWN, -5.6, 10.4, 2.6], look: WOMEN[2] },
  { at: [OLD_TOWN, 6, 8.75, Math.PI], look: WOMEN[2], act: "water" },
  { at: [OLD_TOWN, 8.4, 8, 0.1], look: WOMEN[0], act: "water" },
  { at: [OLD_TOWN, 5.6, -8.4, 0.2], look: WOMEN[3], act: "water", y: TERRACE },
  { at: [OLD_TOWN, -4.4, -8.6, 0.9], look: WOMEN[1], y: TERRACE },
  { at: [OLD_TOWN, -3.6, -8.1, -2.2], look: WOMEN[3], y: TERRACE },
  { at: [OLD_TOWN, 1.9, 11.2, 1.3], look: WOMEN[1], act: "hold" },
  { at: [OLD_TOWN, -1.8, 3.4, 0.6], look: WOMEN[1] }, { at: [OLD_TOWN, -1.1, 4.1, -2.4], look: WOMEN[0] },
  { at: [OLD_TOWN, 7.6, 3.4, 2.6] },
  // Marine drive in the evening: couples and friends along the wall, groups on the promenade
  ...onWall(-12, [TEENS[0], TEENS[1]]),
  ...onWall(-9.6, [LOOKS[2], LOOKS[3]]),
  ...onWall(-5, [TEENS[2], TEENS[3], TEENS[4]], 0.12),
  ...onWall(-2.4, [TEENS[5], LOOKS[4]]),
  ...onWall(2.6, [TEENS[3], TEENS[1]]),
  ...onWall(5, [TEENS[4]]),
  ...onWall(9.8, [TEENS[0], TEENS[5], TEENS[2]], 0.12),
  ...onWall(12.4, [LOOKS[3], TEENS[3]]),
  bay(-2.2, 2.7, 1.4, TEENS[2]), bay(-1.3, 2.5, -1.5, TEENS[0]), bay(-1.7, 3.3, 3.1, TEENS[4]),
  bay(6.2, 2.5, 1.5, LOOKS[1]), bay(7, 2.6, -1.6, LOOKS[0]),
  bay(-8.4, 2.8, 0.9, LOOKS[5]), bay(-7.9, 2.2, -2.2, LOOKS[2]),
  bay(11.4, 2.6, 1.8, TEENS[1]), bay(12.1, 2.3, -1.2, TEENS[5]),
  // Someone on the stage, and the people who came to listen
  { at: [SEASIDE, -14.75, -5.6, Math.PI / 2], look: TEENS[2], y: STAGE.height },
  { at: [SEASIDE, -11.4, -4.7, -1.75], look: TEENS[1], act: "cheer" }, { at: [SEASIDE, -10.9, -5.9, -1.5], look: TEENS[3] }, { at: [SEASIDE, -11.5, -6.8, -1.3], look: KIDS[0], act: "cheer" },
  // Queueing for bhel
  { at: [SEASIDE, 15, -4.4, 1.5], look: LOOKS[1] }, { at: [SEASIDE, 14.7, -8, 1.4], look: KIDS[2] },
  // Kids cheering the others on
  { at: [HILL, -4.2, 9.4, -1.5], look: KIDS[3], act: "cheer" }, { at: [HILL, -4.6, 7.4, -1.1], look: KIDS[4], act: "cheer" },
  { at: [HILL, 5.6, 9.3, -1.5], look: KIDS[2] }, { at: [HILL, 4.9, 9.9, 2.2], look: KIDS[0] },
];

/** Lanes on the ring road: distance from its centre line, start angle, direction. */
const WALKING: [number, number, number][] = [
  [1.2, 0.7, 1], [-0.7, 1.9, -1], [1.2, 2.9, 1], [-0.7, 4.0, -1], [1.2, 5.2, 1],
];

/** What has just come over somebody: a gesture, turning to face you (or whoever is `at`), or both. */
export type Mood = { act?: Act; until: number; speaking: boolean; at?: THREE.Vector3 };
export type Neighbour = {
  person: ReturnType<typeof createPerson>;
  stand: THREE.Object3D;
  kind: "standing" | "sitting" | "kid" | "walker";
  mood: Mood | null;
  act?: Act;
  /** Seconds you have been standing in their face. */
  crowded: number;
  /** Has just stepped away from you, and not said anything about it yet. */
  flinched: boolean;
  /** Walkers only: how fast they are going, and until when they are trying to get away from you. */
  speed: number;
  hurry: number;
};

const AXIS = new THREE.Vector3(0, 0, 1);

export function createCrowd(sites: Site[], planet: THREE.Object3D, material: THREE.Material) {
  const look = (i: number): Look => ({ ...LOOKS[i % LOOKS.length], skin: SKINS[(i * 3 + 1) % SKINS.length] });

  const can = () => new Kit().tube(0.11, 0.13, 0.22, "#5fa39a", { at: [0, -0.42, 0.02], rot: [1.25, 0, 0] }).line([[0, -0.42, 0.1], [0, -0.52, 0.24], [0, -0.66, 0.3]], 0.02, "#5fa39a").tube(0.05, 0.03, 0.05, "#5fa39a", { at: [0, -0.68, 0.31], rot: [0.5, 0, 0] }).mesh(material);
  const vase = () => new Kit().turned([[0.07, 0], [0.13, 0.1], [0.14, 0.24], [0.06, 0.36], [0.09, 0.42]], "#c97a4c", { at: [0, 0.98, 0.3] }).leaf(0.09, "#e07a9a", { at: [0.03, 1.46, 0.3] }).leaf(0.08, "#f2b632", { at: [-0.05, 1.43, 0.33] }).leaf(0.07, "#5f8f4e", { at: [0, 1.4, 0.26] }).mesh(material);

  const idle = STANDING.map(({ at: [k, x, z, turn], look: own, act, y = 0.02 }, i) => {
    const person = createPerson(material, own ? { ...own, skin: SKINS[(i * 3 + 1) % SKINS.length] } : look(i));
    const held = act === "water" ? can() : act === "hold" ? vase() : null;
    if (held && act === "water") person.hands[1].add(held);
    else if (held) person.object.add(held);
    const stand = new THREE.Group();
    stand.position.copy(toPlanet(k, x, z, y));
    stand.quaternion.copy(orient(k, x, z, turn));
    stand.add(person.object);
    planet.add(stand);
    sites[k].block(x, z, 0.36, 0.36, 1.7 + y);
    const { solids } = sites[k], body = solids[solids.length - 1];
    /** Where they belong, and how far they have shuffled from it. */
    const home = { k, x, z, y, turn, body, solids, dx: 0, dz: 0, toX: 0, toZ: 0, alone: 0 };
    const kind: Neighbour["kind"] = act === "sit" ? "sitting" : own && KIDS.includes(own) ? "kid" : "standing";
    return { person, stand, act, phase: i * 1.7, kind, home, mood: null as Mood | null, speed: 0, hurry: 0, crowded: 0, flinched: false };
  });

  const walkers = WALKING.map(([lane, angle, way], i) => {
    const person = createPerson(material, look(i + 2));
    const stand = new THREE.Group();
    stand.add(person.object);
    planet.add(stand);
    return { person, stand, lane, angle, way, pace: 1.0 + (i % 3) * 0.18, speed: 0, kind: "walker" as const, mood: null as Mood | null, hurry: 0, crowded: 0, flinched: false };
  });
  // A game of tag, round and round the meadow. The last one is "it".
  const tag = KIDS.slice(0, 4).map((kid, i) => {
    const person = createPerson(material, { ...kid, skin: SKINS[i % SKINS.length] });
    const stand = new THREE.Group();
    stand.add(person.object);
    planet.add(stand);
    return { person, stand, angle: -i * 0.62 - (i === 3 ? 0.35 : 0), speed: 0 };
  });
  const loop = (angle: number, out: THREE.Vector3) => {
    const r = 2.5 + 0.45 * Math.sin(angle * 3) + 0.25 * Math.sin(angle * 2.3 + 1);
    return toPlanet(HILL, -7.6 + Math.sin(angle) * r * 1.15, 8.8 + Math.cos(angle) * r * 0.9, 0.02, out);
  };
  const head = new THREE.Vector3();
  /** Close enough to matter, but not so close to the camera that they fill the screen. */
  let fromAbove = false;
  const seen = (at: THREE.Vector3, player: THREE.Vector3, eye: THREE.Vector3) =>
    (fromAbove || at.distanceTo(player) < 26) && head.copy(at).setLength(at.length() + 1.4).distanceTo(eye) > 1.5;
  /** A point on the ring road, which is a wavy slice around the z axis. */
  const along = (angle: number, lane: number, out: THREE.Vector3) => {
    toPlanet(TAPRI, 0, 2.6 + lane + bendAt(angle), 0, out).applyAxisAngle(AXIS, -angle);
    return out.setLength(R + 0.03 + heightAt(out));
  };
  const ahead = new THREE.Vector3();
  const inverse = new THREE.Quaternion(), towards = new THREE.Vector3();
  let glances = 0;
  /** People look up when you come right past them, if they can do it without turning round. */
  const noticed = (stand: THREE.Object3D, player: THREE.Vector3) => {
    if (glances > 4 || stand.position.distanceTo(player) > 2.6) return null;
    towards.copy(player).sub(stand.position).applyQuaternion(inverse.copy(stand.quaternion).invert());
    const yaw = Math.atan2(towards.x, towards.z);
    if (Math.abs(yaw) > 1.2) return null;
    glances++;
    return { yaw, pitch: 0 };
  };
  const facing = new THREE.Vector3();
  /** Which way something is, from where a body stands. */
  const bearing = (stand: THREE.Object3D, at: THREE.Vector3) => {
    towards.copy(at).sub(stand.position).applyQuaternion(inverse.copy(stand.quaternion).invert());
    return Math.atan2(towards.x, towards.z);
  };
  /** Nobody likes to be stood on. They take a step back, and go home when you do. Returns the way they are walking. */
  const shuffle = (who: (typeof idle)[number], player: THREE.Vector3, dt: number) => {
    const { home, stand } = who;
    if (who.kind === "sitting" || (who.act && who.act !== "cheer")) return undefined;
    const d = stand.position.distanceTo(player), x = home.x + home.dx, z = home.z + home.dz;
    who.crowded = d < 0.85 ? who.crowded + dt : 0;
    const walking = Math.hypot(home.toX - home.dx, home.toZ - home.dz) > 0.02;
    if (who.crowded > 0.8 && !walking) {
      const you = toFlat(home.k, player), from = Math.atan2(x - you.x, z - you.z), others: Solid[] = home.solids.filter((s) => s !== home.body);
      // Not off the edge of a stage or a terrace, and not up a hill
      const level = (px: number, pz: number) => floorAt(px, home.y, pz, others, 0, heightAt(toPlanet(home.k, px, pz, 0, facing)));
      for (const swing of [0, 0.7, -0.7, 1.4, -1.4]) {
        const dx = home.dx + Math.sin(from + swing) * 0.8, dz = home.dz + Math.cos(from + swing) * 0.8;
        const nx = home.x + dx, nz = home.z + dz;
        if (Math.hypot(dx, dz) > 1.9 || Math.abs(level(nx, nz) - level(x, z)) > 0.06) continue;
        // Clear all the way there, not only at the end
        if ([0.4, 0.7, 1].some((t) => occupied(x + (nx - x) * t, home.y + 0.5, z + (nz - z) * t, others, 0.24))) continue;
        [home.toX, home.toZ] = [dx, dz];
        who.flinched = true;
        break;
      }
      who.crowded = -1.5;
    }
    home.alone = d > 2.8 ? home.alone + dt : 0;
    if (home.alone > 3) home.toX = home.toZ = 0;
    const gx = home.toX - home.dx, gz = home.toZ - home.dz, left = Math.hypot(gx, gz);
    who.speed += ((left > 0.02 ? Math.min(1.15, 0.25 + left * 2.2) : 0) - who.speed) * (1 - Math.exp(-dt * 9));
    if (left <= 0.02) return undefined;
    const go = Math.min(left, who.speed * dt);
    home.dx += (gx / left) * go;
    home.dz += (gz / left) * go;
    home.body.x = home.x + home.dx;
    home.body.z = home.z + home.dz;
    toPlanet(home.k, home.body.x, home.body.z, home.y, stand.position);
    stand.quaternion.copy(orient(home.k, home.body.x, home.body.z, home.turn));
    return Math.atan2(gx, gz) - home.turn;
  };
  /** Turns the body to face you while a mood lasts, and back again after. */
  const turnTo = (who: Neighbour, player: THREE.Vector3, time: number, dt: number, going?: number) => {
    if (who.mood && time > who.mood.until) who.mood = null;
    const { rotation } = who.person.object;
    let wanted = 0;
    if (who.mood && who.kind !== "sitting") {
      wanted = bearing(who.stand, who.mood.at ?? player);
    }
    if (going !== undefined) wanted = going;
    const left = Math.atan2(Math.sin(wanted - rotation.y), Math.cos(wanted - rotation.y));
    rotation.y += left * (1 - Math.exp(-dt * 5));
    return who.mood;
  };

  return {
    /** Everyone who might have something to say about you. The children playing tag are too busy. */
    neighbours: [...idle, ...walkers] as Neighbour[],
    /** `eye` is the camera, in planet space. */
    /** `above`: seen from the drone, so nobody is out of sight just for being far from the player. */
    update(player: THREE.Vector3, eye: THREE.Vector3, time: number, dt: number, above = false) {
      fromAbove = above;
      glances = 0;
      for (const someone of idle) {
        const { person, stand, phase, act } = someone, going = shuffle(someone, player, dt), mood = turnTo(someone, player, time, dt, going);
        // Neighbours in the middle of a chat keep their eyes on each other.
        const aside = mood?.at && someone.kind === "sitting" ? { yaw: THREE.MathUtils.clamp(bearing(stand, mood.at), -1.1, 1.1), pitch: 0 } : null;
        stand.visible = seen(stand.position, player, eye);
        if (stand.visible) person.animate({ speed: someone.speed, air: 0, squash: 0, talking: mood?.speaking ? 1 : mood ? 0 : Math.max(0, Math.sin(time * 0.5 + phase)) * 0.7, act: act === "sit" || act === "hold" ? act : mood?.act ?? act, gaze: aside ? aside : mood && !(someone.kind === "sitting") ? { yaw: 0, pitch: 0 } : act && act !== "sit" ? null : noticed(stand, player) }, time + phase, dt);
      }
      const giveWay = tag.some((k) => k.stand.position.distanceTo(player) < 1.1);
      for (const [i, k] of tag.entries()) {
        // Everyone speeds up and slows down together, or they would run into each other.
        const pace = giveWay ? 0 : 2.6 + Math.sin(time * 0.6) * 0.7 + Math.sin(time * 1.1 + i * 1.6) * 0.12;
        k.speed += (pace - k.speed) * (1 - Math.exp(-dt * 6));
        k.angle += (k.speed * dt) / 2.6;
        loop(k.angle, k.stand.position);
        standing(k.stand.position, loop(k.angle + 0.08, facing).sub(k.stand.position), k.stand.quaternion);
        k.stand.visible = seen(k.stand.position, player, eye);
        if (k.stand.visible) k.person.animate({ speed: k.speed, air: 0, squash: 0, talking: 0, act: giveWay ? "cheer" : undefined }, time + i, dt);
      }
      for (const w of walkers) {
        facing.crossVectors(AXIS, w.stand.position).multiplyScalar(-w.way).normalize();
        ahead.copy(player).sub(w.stand.position);
        // Politely stop rather than walk through the player.
        const blocked = ahead.length() < 1.3 && ahead.dot(facing) > 0;
        const mood = turnTo(w, player, time, dt);
        w.speed += ((blocked || mood ? 0 : time < w.hurry ? 2.5 : w.pace) - w.speed) * (1 - Math.exp(-dt * 6));
        w.angle += (w.speed * w.way * dt) / R;
        along(w.angle, w.lane, w.stand.position);
        along(w.angle + w.way * 0.02, w.lane, facing).sub(w.stand.position);
        standing(w.stand.position, facing, w.stand.quaternion);
        w.stand.visible = seen(w.stand.position, player, eye);
        if (w.stand.visible) w.person.animate({ speed: w.speed, air: 0, squash: 0, talking: mood?.speaking ? 1 : 0, act: mood?.act, gaze: mood ? { yaw: 0, pitch: 0 } : noticed(w.stand, player) }, time + w.lane + w.pace * 9, dt);
      }
    },
  };
}
