import * as THREE from "three";
import type { Mood, Neighbour } from "./crowd";
import { CHATS, type Exchange, FEUDS, PASSING, PRIVATE } from "./banter";
import type { NpcId } from "./dialogue";
import { LOITER, pick, REMARKS, whisper } from "./gossip";
import type { DeedKind, Memory } from "./memory";
import type { createPeople } from "./people";
import { districtAt, HILL, MARKET, OLD_TOWN, PARK, R, SEASIDE, TAPRI, toFlat } from "./planet";
import type { createPlayer } from "./player";

/** Who is saying what, over their head. */
export type Remark = { text: string; head: THREE.Object3D };
type Voice = { head: THREE.Object3D; position: THREE.Vector3; react: (mood: Mood) => void };

/** A drop this many metres is worth talking about. */
const FALL = 2.2, DIVE = 1.4;
/** This far above someone's feet, you are standing on something of theirs. */
const PERCH = 0.24;
/** Seconds of being followed before each stage of patience runs out. */
const PATIENCE = [8, 15, 23];

/** The mohalla's eyes. It watches what you get up to, lets people react, and tells the memory. */
export function createNotice(memory: Memory, player: ReturnType<typeof createPlayer>, neighbours: Neighbour[], people: ReturnType<typeof createPeople>) {
  const voices = new Map<object, Voice>();
  const voice = (who: Neighbour | (typeof people.all)[number]): Voice => {
    let v = voices.get(who);
    if (!v) {
      v = "id" in who
        ? { head: who.person.head, position: who.position, react: (mood) => void (who.mood = mood) }
        : { head: who.person.head, position: who.stand.position, react: (mood) => void (who.mood = mood) };
      voices.set(who, v);
    }
    return v;
  };
  const walkers = neighbours.filter((n) => n.kind === "walker").map((who) => ({ who, tail: 0, stage: 0, fed: false, blocked: 0, asked: 0 }));
  const away = (p: THREE.Vector3) => p.distanceTo(player.position);

  let now = 0, quietUntil = 4, whisperAfter = 20;
  let remark: (Remark & { until: number; weight: number; speaker: Voice }) | null = null;
  /** The bigger the `weight`, the less it cares who else is talking. */
  const say = (speaker: Voice, text: string, weight = 1, act?: Mood["act"], at?: THREE.Vector3) => {
    if (remark ? remark.weight >= weight : now < quietUntil && weight < 3) return false;
    const until = now + 1.7 + text.length * 0.055;
    remark = { text, head: speaker.head, until, weight, speaker };
    // Something bigger came up, so whatever they were chatting about is over.
    if (weight > 1) scene = null;
    speaker.react({ act, until, speaking: true, at });
    return true;
  };

  // --- Neighbours talking to each other
  /** Two people standing about, close enough to be talking */
  const loose = neighbours.filter((n) => n.kind !== "walker" && (!n.act || n.act === "sit"));
  const pairs = loose.flatMap((a, i) => loose.slice(i + 1).filter((b) => a.kind === b.kind && a.stand.position.distanceTo(b.stand.position) < 1.7).map((b) => ({ a, b })));
  type Scene = { cast: [Voice, Voice]; lines: Exchange; line: number; next: number; /** What they are, for remembering when they last spoke */ private: boolean };
  let scene: Scene | null = null, banterAfter = 7, nosy = 0;
  const begin = (a: Voice, b: Voice, lines: Exchange, quiet: boolean) => {
    scene = { cast: [a, b], lines, line: 0, next: now, private: quiet };
    nosy = 0;
  };
  const findScene = () => {
    for (const feud of FEUDS) {
      const [a, b] = feud.between.map(people.get);
      if (Math.min(away(a.position), away(b.position)) < 8 && rested(feud, 65)) return begin(voice(a), voice(b), pick(feud.exchanges), false);
    }
    for (const [i, { who: a }] of walkers.entries()) for (const { who: b } of walkers.slice(i + 1)) {
      if (a.mood || b.mood || a.hurry > now || b.hurry > now || !a.stand.visible || a.stand.position.distanceTo(b.stand.position) > 2.4) continue;
      if (away(a.stand.position) < 10 && rested(a, 50) && rested(b, 50)) return begin(voice(a), voice(b), pick(PASSING), false);
    }
    const close = pairs.filter(({ a, b }) => a.stand.visible && b.stand.visible && !a.mood && !b.mood && away(a.stand.position) < 6.5 && Math.min(away(a.stand.position), away(b.stand.position)) > 1.7);
    for (const pair of close) if (rested(pair, 80)) return Math.random() < 0.5 ? begin(voice(pair.a), voice(pair.b), pick(CHATS), true) : begin(voice(pair.b), voice(pair.a), pick(CHATS), true);
  };
  const playScene = (dt: number) => {
    if (!scene) {
      if (!remark && now > banterAfter) findScene();
      return;
    }
    const { cast, lines, line } = scene, near = Math.min(...cast.map((v) => away(v.position)));
    nosy = scene.private && near < 1.5 ? nosy + dt : 0;
    if (nosy > 1) {
      const listener = cast.find((v) => away(v.position) === near)!, other = cast.find((v) => v !== listener)!;
      if (say(listener, pick(PRIVATE), 2)) other.react({ until: now + 2.5, speaking: false });
      banterAfter = now + 22;
    } else if (near > 14 || (line === lines.length && !remark)) {
      scene = null;
      banterAfter = now + 8 + Math.random() * 9;
    } else if (!remark && now >= scene.next) {
      const speaker = cast[line % 2], other = cast[(line + 1) % 2], cross = lines[line].startsWith(">");
      quietUntil = now;
      if (!say(speaker, lines[line].replace(/^> /, ""), 1, cross ? "scold" : undefined, other.position)) return;
      other.react({ until: remark!.until + 0.7, speaking: false, at: speaker.position });
      scene.line++;
      scene.next = remark!.until + 0.35;
    }
  };
  const nearest = (within: number, fits: (n: Neighbour) => boolean = () => true) => {
    let best: Neighbour | null = null, distance = within;
    for (const n of neighbours) {
      const d = away(n.stand.position);
      if (d < distance && n.stand.visible && fits(n)) [best, distance] = [n, d];
    }
    return best;
  };
  const witnesses = (within = 15) => people.all.filter((p) => away(p.position) < within).map((p) => p.id);
  const did = (kind: DeedKind, where = "", seen: NpcId[] = witnesses()) => memory.did(kind, where, seen);

  /** What a neighbour would call the thing you just left. */
  const placeOf = (k: number, x: number, y: number, z: number, wet: boolean) => {
    if (k === HILL) return wet ? "the waterfall" : "the rocks";
    if (k === MARKET) return Math.abs(x + 1.62) < 1.6 && Math.abs(z) < 5.5 ? "the walkway" : y > 2 ? "the roof" : "the steps";
    if (k === PARK) return Math.hypot(x, z + 8) < 4 ? "the banyan" : "the rocks";
    if (k === SEASIDE) return "the stage";
    if (k === OLD_TOWN) return y > 3 ? "the roof" : "the terrace";
    return "the roof";
  };

  const said = new Map<object, number>();
  const rested = (who: object, seconds: number) => {
    if (now - (said.get(who) ?? -1e3) < seconds) return false;
    said.set(who, now);
    return true;
  };
  const start = new THREE.Vector3().copy(player.position), last = new THREE.Vector3().copy(player.position);
  let airborne = false, peak = 0, sinceMoved = 9;
  let hops: number[] = [];
  let swimming = 0, onPitch = 0, perched = 0, loitering = 0, pushing = 0, withCat = 0, turned = 0, facing = 0;

  return {
    get remark(): Remark | null {
      return remark;
    },
    /** `free`: on the street, with nobody talking to you. `trying`: a direction is being held. */
    update(free: boolean, trying: boolean, catAlong: boolean, time: number, dt: number) {
      now = time;
      if (remark && (now > remark.until || away(remark.speaker.position) > 17)) {
        remark = null;
        quietUntil = now + 2.5;
      }
      if (!free) {
        remark = scene = null;
        last.copy(player.position);
        loitering = 0;
        airborne = false;
        return;
      }
      const p = player.position, k = districtAt(p), flat = toFlat(k, p);
      sinceMoved = player.speed > 0.5 ? 0 : sinceMoved + dt;

      // --- Falling, diving, hopping
      if (!player.grounded) {
        if (!airborne) {
          airborne = true;
          start.copy(last);
          peak = 0;
          hops = [...hops.filter((t) => now - t < 7), now];
          // The third hop gets looks. Nobody knows what to say yet.
          if (hops.length === 3) for (const n of neighbours) if (!n.mood && n.kind !== "sitting" && away(n.stand.position) < 5.5) n.mood = { act: "puzzled", until: now + 2.2 + Math.random(), speaking: false };
        }
        peak = Math.max(peak, p.length());
      } else if (airborne) {
        airborne = false;
        const depth = R - p.length(), wet = depth > 0.25, drop = peak - Math.max(p.length(), R - 0.5);
        if (drop > (wet ? DIVE : FALL)) {
          const from = districtAt(start), was = toFlat(from, start);
          did(wet ? "dived" : "jumped", placeOf(from, was.x, was.y, was.z, wet));
          hops = [];
          const close = nearest(12);
          if (close) {
            const kid = close.kind === "kid";
            say(voice(close), pick(wet ? REMARKS.dived : kid ? REMARKS.jumpedKid : REMARKS.jumped), 4, wet || kid ? "cheer" : "aghast");
            // Everyone else who saw it holds their head too.
            for (const n of neighbours) if (n !== close && !n.mood && away(n.stand.position) < 9) n.mood = { act: n.kind === "kid" ? "cheer" : "aghast", until: now + 1.4 + Math.random() * 1.4, speaking: false };
          }
        }
      }
      if (hops.length >= 5) {
        const close = nearest(6);
        if (close && say(voice(close), pick(REMARKS.hopped), 2, "puzzled")) {
          did("hopped");
          hops = [];
        }
      }

      // --- Following people
      for (const w of walkers) {
        const d = away(w.who.stand.position);
        const known = w.fed && w.stage === 0;
        if (d < 4.4 && w.who.speed > 0.4 && sinceMoved < 3) w.tail += dt;
        else if (d > 6.5) w.tail = Math.max(0, w.tail - dt * 0.8);
        if (w.tail < 2) w.stage = 0;
        if (known && d < 3 && w.tail > 1.5 && rested(w.who, 25)) {
          if (say(voice(w.who), pick(REMARKS.again), 2)) {
            w.stage = 1;
            w.tail = PATIENCE[0];
          }
        } else if (w.tail > PATIENCE[w.stage] && d < 5.5) {
          const angry = w.stage === 2;
          if (say(voice(w.who), pick(REMARKS.followed[w.stage]), angry ? 3 : 2, angry ? "scold" : undefined)) {
            if (angry) {
              did("followed", "", witnesses(12));
              w.fed = true;
              w.who.hurry = now + 11;
              w.tail = PATIENCE[1];
            } else w.stage++;
          }
        }
        // Standing in the way
        const inFront = w.who.speed < 0.15 && !w.who.mood && d < 1.5;
        w.blocked = inFront ? w.blocked + dt : d > 3 ? 0 : w.blocked;
        if (d > 3) w.asked = 0;
        if (inFront && w.asked < 2 && w.blocked > [3, 9][w.asked] && say(voice(w.who), pick(REMARKS.blocked[w.asked]), 2, w.asked ? "scold" : undefined)) w.asked++;
      }

      // --- Running into someone
      const touching = trying ? nearest(0.68) : null;
      pushing = touching ? pushing + dt : 0;
      if (touching && pushing > (touching.kind === "walker" ? 0.12 : 0.35) && rested(touching, 12)) {
        // Annoyed, and out of your way
        touching.crowded = 9;
        say(voice(touching), pick(REMARKS.bumped), 3, touching.kind === "kid" ? undefined : "scold");
      }
      for (const n of neighbours) if (n.flinched && (say(voice(n), pick(REMARKS.close), 2) || away(n.stand.position) > 2.5)) n.flinched = false;

      // --- Places where you shouldn't be
      swimming = player.swim > 0.5 ? swimming + dt : 0;
      if (swimming > 5 && swimming - dt <= 5) {
        did("swam", "", witnesses(22));
        const close = nearest(16);
        if (close) say(voice(close), pick(REMARKS.swam), 3);
      }
      onPitch = k === TAPRI && flat.x > -1.2 && flat.x < 6.4 && Math.abs(flat.z - 12) < 1.3 && player.speed < 1 ? onPitch + dt : 0;
      if (onPitch > 4) {
        const close = nearest(9);
        if (close && say(voice(close), pick(REMARKS.pitch), 2, "scold")) {
          did("pitch");
          onPitch = -8;
        }
      }
      const beside = people.near(p);
      const above = beside && player.grounded ? p.length() - beside.position.length() : 0;
      perched = above > PERCH && above < 1.7 ? perched + dt : 0;
      if (beside && perched > 0.9 && rested(LOITER, 14) && say(voice(beside), pick(REMARKS.climbed), 3)) did("climbed", "", [beside.id]);

      // --- Standing about in front of someone's stall
      facing = beside && away(beside.position) < 0.8 && player.speed < 0.3 ? facing + dt : 0;
      if (beside && facing > 5 && rested(REMARKS.closeShop, 60)) say(voice(beside), pick(REMARKS.closeShop), 2);
      loitering = beside && player.speed < 0.2 && above < PERCH ? loitering + dt : 0;
      if (beside && loitering > 18 && rested(beside, 80)) say(voice(beside), LOITER[beside.id], 1);

      // --- Better reasons to be known
      withCat = catAlong && player.speed > 1 ? withCat + dt : withCat;
      if (withCat > 12) {
        did("cat", "", []);
        withCat = -1e9;
      }
      if (Math.abs(p.z) < R * 0.75) {
        const from = Math.atan2(last.x, last.y), to = Math.atan2(p.x, p.y);
        turned += Math.atan2(Math.sin(to - from), Math.cos(to - from));
        if (Math.abs(turned) > Math.PI * 2) {
          did("round");
          turned = 0;
        }
      }

      // --- And a word between neighbours once you have a name
      if (now > whisperAfter && !remark && !scene) {
        const close = nearest(3.2, (n) => n.kind !== "walker" && n.kind !== "kid"), deed = close && memory.rumour();
        if (close && deed && say(voice(close), whisper(deed), 1)) whisperAfter = now + 40;
      }
      playScene(dt);
      last.copy(p);
    },
  };
}
