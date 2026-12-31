import { avenue, meadow } from "./green";
import { buildHillSide } from "./hillside";
import { buildLane } from "./lane";
import { buildMaidan } from "./maidan";
import { buildBazaar, TALKIES } from "./market";
import { toon } from "./materials";
import { buildOldTown } from "./oldtown";
import { buildPark } from "./park";
import { OLD_TOWN, MARKET, HILL, HALF, PARK, TAPRI, SEASIDE, toFlat, toPlanet } from "./planet";
import { buildPowerLine } from "./power";
import { buildRoad, slabMaterial, tarmacMaterial } from "./road";
import { buildSeaside } from "./seaside";
import type { Site } from "./site";
import { buildTapri } from "./tapri";

/** Everything that stands still: roads first, then the districts, then planting in whatever space is left. */
export function buildWorld(sites: Site[]) {
  const pasted = { notices: 0, posters: 0 };
  for (const site of sites) site.pasted = pasted;
  const tarmac = tarmacMaterial(), kerb = toon(), slabs = slabMaterial();
  for (const [k, crossing] of [[TAPRI, 3], [MARKET, 0], [OLD_TOWN, 0], [HILL, 8]]) buildRoad(sites[k], tarmac, kerb, crossing);
  // Slab footpaths: in front of the shops and down the gully
  const SLAB = "#d8c0a6";
  for (const s of [-1, 1]) {
    sites[MARKET].ground(0, s * 3.75, HALF * 2 - 1.6, 1.1, SLAB, slabs, 0.018);
    sites[MARKET].ground(0, s * 9.1, 2.6, 14, SLAB, slabs);
  }
  sites[MARKET].ground(0, 17.45, 2.2, 2.8, SLAB, slabs);
  sites[OLD_TOWN].ground(0, -3.75, HALF * 2 - 1.6, 1.1, SLAB, slabs, 0.018);
  buildLane(sites[TAPRI], sites[PARK], slabs);
  sites[TAPRI].ground(0.6, -0.1, 9, 1.35, SLAB, slabs);
  sites[TAPRI].ground(3, 5.4, 2.6, 1.5, SLAB, slabs);

  const { lamp } = buildTapri(sites[TAPRI]);
  buildMaidan(sites[TAPRI]);
  buildBazaar(sites[MARKET]);
  // The tower stands across a border, so the tapri has to know about it too.
  const tower = toFlat(TAPRI, toPlanet(MARKET, TALKIES.x, TALKIES.z));
  sites[TAPRI].block(tower.x, tower.z, TALKIES.size, TALKIES.size, 10);
  const updates = [buildOldTown(sites[OLD_TOWN]), buildHillSide(sites[HILL]), buildSeaside(sites[SEASIDE]), buildPark(sites[PARK])];
  avenue(sites[TAPRI], [["gulmohar", -12.2, 0.0, 1.1], ["neem", 12.4, 0.1, 1.15], ["neem", -1.7, -10.4, 1.9], ["ashoka", -16.4, -3.4, 1.1], ["palm", -9.6, -11.8, 1.6]]);
avenue(sites[MARKET], [["ashoka", 2.05, 3.5, 0.9], ["neem", -18.1, -3.4, 1.1], ["gulmohar", 7.6, 10.6, 1.1], ["neem", -7.4, -10.6, 1.1]]);
  buildPowerLine(sites);
  meadow(sites[TAPRI], 71, 8, 14, 55);
  meadow(sites[MARKET], 17, 7, 12, 45);
  meadow(sites[OLD_TOWN], 43, 6, 11, 45);
  meadow(sites[HILL], 91, 15, 24, 100, ["pine", "deodar", "gulmohar", "pine", "neem"]);
  meadow(sites[SEASIDE], 29, 13, 20, 90, ["palm", "gulmohar", "neem", "palm"]);
  meadow(sites[PARK], 53, 11, 24, 100);
  return { lamp, updates };
}
