import type { NpcId } from "./dialogue";

/** Things you can do that people talk about afterwards. */
export type DeedKind = "jumped" | "dived" | "followed" | "hopped" | "climbed" | "swam" | "pitch" | "cat" | "round" | "rude";
export type Deed = {
  kind: DeedKind;
  /** Where, the way a neighbour would say it: "the walkway" */
  where: string;
  /** The last time, by the clock on the wall */
  at: number;
  count: number;
  seen: NpcId[];
  /** Who has brought it up, and how many times it had happened by then */
  told: Partial<Record<NpcId, number>>;
};

const KEY = "tapri-memory-1";
/** Seconds for news to get round to everyone. */
const GOSSIP = 75;
/** Some people don't have to wait for it. */
const EARLY: Partial<Record<NpcId, number>> = { presser: 5, chhotu: 30, bhai: 40 };
/** The same mischief twice in this many seconds is one story. */
const SAME = 20;

/** What the mohalla knows about you. It is kept in the browser, so they still know tomorrow. */
export function createMemory() {
  let deeds: Deed[] = [];
  let met: Partial<Record<NpcId, number>> = {};
  try {
    const kept = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (Array.isArray(kept?.deeds) && kept.deeds.every((d: Deed) => typeof d.kind === "string" && Number.isFinite(d.at) && Array.isArray(d.seen) && d.told)) {
      deeds = kept.deeds;
      met = kept.met ?? {};
    }
  } catch {}
  const save = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify({ deeds, met }));
    } catch {}
  };

  const age = (deed: Deed) => (Date.now() - deed.at) / 1000;
  const knows = (id: NpcId, deed: Deed) => deed.seen.includes(id) || (deed.kind !== "rude" && age(deed) > (EARLY[id] ?? GOSSIP));

  return {
    did(kind: DeedKind, where: string, seen: NpcId[]) {
      let deed = deeds.find((d) => d.kind === kind && (kind !== "rude" || d.seen[0] === seen[0]));
      if (!deed) deeds.push((deed = { kind, where, at: 0, count: 0, seen: [], told: {} }));
      if (age(deed) > SAME) deed.count++;
      Object.assign(deed, { where, at: Date.now(), seen: [...new Set([...(kind === "rude" ? [] : deed.seen), ...seen])] });
      save();
    },
    /** The freshest story this person has not told you yet, or not since you did it again. */
    recall(id: NpcId) {
      const deed = deeds.filter((d) => knows(id, d) && (d.told[id] ?? 0) < d.count).sort((a, b) => b.at - a.at)[0];
      if (!deed) return null;
      const again = (deed.told[id] ?? 0) > 0;
      deed.told[id] = deed.count;
      save();
      return { deed, again, saw: deed.seen.includes(id) };
    },
    /** Something strangers might mutter about as you pass. */
    rumour(random = Math.random()) {
      const known = deeds.filter((d) => d.kind !== "rude" && age(d) > 25);
      return known[Math.floor(random * known.length)] ?? null;
    },
    met: (id: NpcId) => (met[id] ?? 0) > 0,
    meet(id: NpcId) {
      met[id] = (met[id] ?? 0) + 1;
      save();
    },
    forget() {
      deeds = [];
      met = {};
      try {
        localStorage.removeItem(KEY);
      } catch {}
    },
  };
}
export type Memory = ReturnType<typeof createMemory>;

/** The way people say it, and never a date. */
export function when(at: number, now = Date.now()) {
  const minutes = (now - at) / 60000;
  if (minutes < 4) return "just now";
  if (minutes < 60) return "a little while ago";
  const days = Math.round((new Date(now).setHours(0, 0, 0, 0) - new Date(at).setHours(0, 0, 0, 0)) / 86400000);
  return days < 1 ? "earlier today" : days < 2 ? "yesterday" : "the other day";
}
