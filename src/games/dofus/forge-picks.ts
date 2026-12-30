/** La Forge: what the player keeps and what they leave out, before a search. When both name the same item, the last thing they did wins. Pure, so the tests use the same code. */
import { place, remove, type Draft, type Family } from "./forge";
import { applyForge, applyHand, canForge, canRune, dracosFor, applyRune, worked } from "./mage";
import { canExo, fold, SLOT_IDS, type Build, type Effect, type Item, type SlotId } from "./model";

/** The legendary pieces: every level 200 piece of gear with a passive of its own (data/passives.json; a test checks the list). */
export const LEGENDARY: ReadonlySet<number> = new Set([958, 20353, 20354, 20355, 20356, 20357, 20358, 20359, 20360, 20361, 20362, 20363, 20364, 20365, 20366, 22368, 22412, 22429, 22444, 32114, 32115, 32116, 32117, 32118, 32119, 32121, 32163]);
export const familyOf = (it: Pick<Item, "i" | "k">): Family | null => (it.k === "prysma" || it.k === "trophy" ? it.k : LEGENDARY.has(it.i) ? "legendary" : null);

/** What a search must not propose. A kept piece always stays, even from a family left out. */
export function bannedOf(d: Pick<Draft, "build" | "kept" | "banned" | "avoid" | "missing">, items: Item[]): Set<number> {
  const out = new Set([...d.banned, ...d.missing]);
  if (d.avoid.length) for (const it of items) { const f = familyOf(it); if (f && d.avoid.includes(f)) out.add(it.i); }
  for (const s of d.kept) out.delete(d.build.slots[s] as number);
  return out;
}
const slotOf = (b: Build, id: number) => SLOT_IDS.find((s) => b.slots[s] === id);
/** Leaves an item out for good: it comes off the build, kept or not. */
export function ban(d: Draft, id: number): Draft {
  const s = slotOf(d.build, id);
  return { ...(s ? remove(d, s) : d), banned: [...new Set([...d.banned, id])] };
}

export type DofusTile = { ids: number[]; it: Item };
/** The Dofus of the game, one tile each: the game has two versions of some of them. */
export function dofusTiles(items: Item[]): DofusTile[] {
  const by = new Map<string, DofusTile>();
  for (const it of items) {
    if (it.k !== "dofus" || it.u) continue;
    const tile = by.get(it.n);
    if (!tile) by.set(it.n, { ids: [it.i], it });
    else by.set(it.n, { ids: [...tile.ids, it.i], it: it.l > tile.it.l ? it : tile.it });
  }
  return [...by.values()].sort((a, b) => b.it.l - a.it.l || a.it.n.localeCompare(b.it.n, "fr"));
}
/** A Dofus the player does not own, or owns after all. One they wore comes off. */
export function toggleMissing(d: Draft, ids: number[]): Draft {
  if (ids.some((id) => d.missing.includes(id))) return { ...d, missing: d.missing.filter((x) => !ids.includes(x)) };
  const off = ids.reduce((a, id) => { const s = slotOf(a.build, id); return s ? remove(a, s) : a; }, d);
  return { ...off, missing: [...d.missing, ...ids] };
}

/** Takes one piece of a saved build with its magecraft. It goes to a free place, or over a piece only proposed; null when every place is kept. */
export function keepFrom(d: Draft, from: Build, at: SlotId, item: Item): Draft | null {
  const next = place(d, item);
  const to = next && slotOf(next.build, item.i);
  if (!next || !to) return null;
  const b = { ...next.build };
  for (const k of ["exo", "rune", "draco", "hand"] as const) if (from[k]?.[at] != null) Object.assign(b, { [k]: { ...b[k], [to]: from[k]![at] } });
  if (to === "weapon" && from.forged) b.forged = from.forged;
  return { ...next, build: b };
}

/** Items whose name holds every word typed, the best match first: the start of the name, then the highest level. */
export function byName(items: Item[], q: string, lang: "fr" | "en", max = 6): Item[] {
  const words = fold(q).split(" ").filter(Boolean);
  if (words.join("").length < 2) return [];
  const found = items.flatMap((it) => {
    if (it.u) return [];
    const mine = fold(lang === "en" ? it.e : it.n);
    const all = `${mine} ${fold(lang === "en" ? it.n : it.e)}`;
    return words.every((w) => all.includes(w)) ? [{ it, first: mine.split(" ").some((w) => w.startsWith(words[0])) }] : [];
  });
  return found.sort((a, b) => Number(b.first) - Number(a.first) || b.it.l - a.it.l || a.it.n.localeCompare(b.it.n, "fr")).slice(0, max).map((x) => x.it);
}

/** The lines of a worn piece once its runes, its dracorune, its potion and the values typed by hand are counted. A choice the piece cannot take is ignored. */
export function pieceLines(it: Item, s: SlotId, b: Build): Effect[] {
  const exo = !!b.exo?.[s] && canExo(it, b.exo[s]!);
  const rune = !exo && b.rune?.[s] && canRune(it, it.f, b.rune[s]!) ? b.rune[s]! : undefined;
  const draco = b.draco?.[s] && dracosFor(it, rune ? applyRune(it.f, rune) : it.f).includes(b.draco[s]!) ? b.draco[s]! : undefined;
  const made = worked(it, rune, draco, exo);
  const hand = b.hand?.[s];
  return applyForge(hand ? applyHand(it, made, hand) : made, s === "weapon" && canForge(it.f) ? b.forged : undefined);
}
