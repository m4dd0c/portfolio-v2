import { BEDS, type BedName } from "./sound-beds";

/** Works out the loops away from the page, where it would hold up the picture for half a second. */
const scope = self as unknown as { postMessage: (message: unknown, transfer: Transferable[]) => void };
for (const name of Object.keys(BEDS) as BedName[]) {
  const sides = BEDS[name]();
  scope.postMessage({ name, sides }, sides.map((side) => side.buffer));
}
