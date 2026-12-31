import { buildBazaar } from "./districts";
import { buildCoast } from "./coast";
import { avenue, meadow } from "./green";
import { buildHillSide } from "./hillside";
import { buildLane } from "./lane";
import { buildMaidan } from "./maidan";
import { toon } from "./materials";
import { buildOldTown } from "./oldtown";
import { buildPark } from "./park";
import { OLD_TOWN, MARKET, HILL, HALF, PARK, TAPRI, SEASIDE } from "./planet";
import { buildPowerLine } from "./power";
import { buildRoad, slabMaterial, tarmacMaterial } from "./road";
import { buildSeaside } from "./seaside";
import type { Site } from "./site";
import { buildTapri } from "./tapri";
import { isNatural } from "./water";

/** Everything that stands still: roads first, then the districts, then planting in whatever space is left. */
export function buildWorld(sites: Site[]) {
  const tarmac = tarmacMaterial(), kerb = toon(), slabs = slabMaterial();
  for (const [k, crossing] of [[TAPRI, 3], [MARKET, 0], [OLD_TOWN, 0], [HILL, 8]]) buildRoad(sites[k], tarmac, kerb, crossing);
  // Slab footpaths: in front of the shops and down the gully
  const SLAB = "#d8c0a6";
  for (const s of [-1, 1]) {
    sites[MARKET].ground(0, s * 3.75, HALF * 2 - 1.6, 1.1, SLAB, slabs, 0.018);
    sites[MARKET].ground(0, s * 9.1, 2.6, 14, SLAB, slabs);
  }
  sites[OLD_TOWN].ground(0, -3.75, HALF * 2 - 1.6, 1.1, SLAB, slabs, 0.018);
  buildLane(sites[TAPRI], sites[PARK], slabs);
  sites[TAPRI].ground(0.6, -0.1, 9, 1.35, SLAB, slabs);
  sites[TAPRI].ground(3, 5.4, 2.6, 1.5, SLAB, slabs);

  const { lamp } = buildTapri(sites[TAPRI]);
  buildMaidan(sites[TAPRI]);
  buildBazaar(sites[MARKET]);
  const updates = [buildOldTown(sites[OLD_TOWN]), buildHillSide(sites[HILL]), buildSeaside(sites[SEASIDE]), buildPark(sites[PARK])];
  avenue(sites[TAPRI], [["gulmohar", -12.2, 0.0, 1.1], ["neem", 12.4, 0.1, 1.15], ["neem", -1.7, -10.4, 1.9], ["ashoka", -16.4, -3.4, 1.1], ["palm", -9.6, -11.8, 1.6], ["gulmohar", 13.2, 5.2, 1.0]]);
  avenue(sites[MARKET], [["neem", -7.35, -3.0, 1.15], ["gulmohar", 12.6, 3.2, 1.15], ["neem", 7.35, -3.0, 1.2], ["gulmohar", -7.6, 3.1, 1.1], ["ashoka", 2.5, 3.1, 0.95], ["ashoka", -2.4, -3.0, 0.95], ["neem", -16.6, -3.0, 1.1], ["neem", 16.4, 3.0, 1.15]]);
  buildPowerLine(sites);
  meadow(sites[TAPRI], 71, 8, 16, 85);
  meadow(sites[MARKET], 17, 7, 14, 75);
  meadow(sites[OLD_TOWN], 43, 6, 13, 70);
  meadow(sites[HILL], 91, 15, 28, 150, ["pine", "deodar", "gulmohar", "pine", "neem"]);
  meadow(sites[SEASIDE], 29, 8, 16, 85, ["palm", "gulmohar", "palm", "neem"]);
  meadow(sites[PARK], 53, 11, 27, 150);
  const stone = toon();
  for (const site of sites) {
    if (isNatural(site.index)) continue;
    const edge = buildCoast(site.index, stone);
    if (!edge) continue;
    site.root.add(edge);
    site.still.push(edge);
  }
  return { lamp, updates };
}
