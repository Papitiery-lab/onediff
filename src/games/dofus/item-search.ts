/** Search of the build editor: which items fit a place, a level range, a type and the wanted stats. Pure, so the tests use the same code. */
import { STAT_BY_ID, STAT_GROUPS, fitsSlot, fold, type Item, type SlotId } from "./model";

/** What an item is chosen for first, then everything else, in the groups of the character sheet. */
export const PRIMARY = ["ap", "mp", "range", "vit", "str", "int", "cha", "agi", "wis"];
export const SECONDARY = STAT_GROUPS.map((g) => ({ id: g.id, keys: g.keys.filter((k) => !PRIMARY.includes(k) && Object.values(STAT_BY_ID).includes(k)) })).filter((g) => g.keys.length > 0);
export const LEVEL_BANDS: [number, number][] = [[1, 50], [51, 100], [101, 150], [151, 199], [200, 200]];

export type ItemFilters = { q: string; min: number; max: number; stats: string[]; type: number | null; sort: string };
export const noFilters = (level = 200): ItemFilters => ({ q: "", min: 1, max: level, stats: [], type: null, sort: "level" });

/** The best roll of a stat on an item, 0 when it does not give it. */
export const bestRoll = (it: Pick<Item, "f">, stat: string): number => it.f.reduce((n, e) => (STAT_BY_ID[e[0]] === stat ? n + Math.max(e[1], e[2]) : n), 0);

/** Items of a place (every place when null) that pass every filter. Each word typed must be in the name or the type ("cape rykke"). An item must GIVE each wanted stat: a malus does not count. */
export function searchItems(items: Item[], slot: SlotId | null, f: ItemFilters, typeName: (t: number) => string = () => ""): Item[] {
  const words = fold(f.q).split(" ").filter(Boolean);
  const named = (it: Item) => { const s = fold(`${it.n} ${it.e} ${typeName(it.t)}`); return words.every((w) => s.includes(w)); };
  const lo = Math.min(f.min, f.max);
  const hi = Math.max(f.min, f.max);
  const found = items.filter((it) =>
    (!slot || fitsSlot(it, slot)) && it.l >= lo && it.l <= hi && (f.type === null || it.t === f.type) &&
    f.stats.every((s) => bestRoll(it, s) > 0) && (words.length === 0 || named(it)));
  if (f.sort === "name") return found.sort((a, b) => a.n.localeCompare(b.n, "fr"));
  if (f.sort !== "level") return found.map((it) => ({ it, v: bestRoll(it, f.sort) })).sort((a, b) => b.v - a.v || b.it.l - a.it.l).map((x) => x.it);
  return found.sort((a, b) => b.l - a.l || a.n.localeCompare(b.n, "fr"));
}
