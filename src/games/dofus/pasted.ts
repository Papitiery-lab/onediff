import type { Catalog } from "./catalog-lite";
import { capitalAt, computeBuild, costOf, newBuild, parseItemList, pointsFor, type Build, type CapKey } from "./model";

/** The id of the gear pasted at the Poutch, as long as it is not saved. */
export const PASTED = "pasted";
const FIGHT: CapKey[] = ["str", "int", "cha", "agi"];

/**
 * A pasted list of names as a build ready to fight. A list says nothing of the characteristic points: they all go to the characteristic
 * the gear raises most (`main`), and the player is told so. `null` when no item is recognised.
 */
export function pastedBuild(text: string, cat: Catalog, cls: string, name: string): { build: Build | null; worn: number; unknown: string[]; main: CapKey } {
  const { slots, unknown } = parseItemList(text, cat.items);
  const worn = Object.keys(slots).length;
  const base: Build = { ...newBuild(PASTED), name, slots, source: "list" };
  const { stats } = computeBuild(base, cat.itemById, cat.setById);
  const main = FIGHT.reduce((a, b) => (stats[b] > stats[a] ? b : a));
  const cost = costOf(cat.classBySlug.get(cls), main);
  return { build: worn ? { ...base, points: { ...base.points, [main]: pointsFor(cost, capitalAt(base.level)) } } : null, worn, unknown, main };
}
