/**
 * Dofus PvP: what magecraft adds to an item beyond its own lines. Two things, one of each at most per item:
 *  - a rune: a transcendence rune (always works, then the item is locked), or one line pushed over its perfect roll;
 *  - a dracorune: every line of one element becomes another element, or Power, or another resistance. Always the last step.
 * Rules and amounts are the game's own texts read from DofusDB (dracorunes: items 31564 to 31573, transcendence: item type 211), game 3.8.
 * Pure functions, and no import from the model but its types: the model uses this file.
 */
import type { Effect, Item, SlotId, Slot } from "./model";

/** What a mage profession can work on, checked against the game's own mage skills (DofusDB): not pets, mounts, Dofus or trophies. */
export const MAGEABLE = new Set<Slot>(["amulet", "ring", "belt", "boots", "hat", "cloak", "shield", "weapon"]);

export const ELEMENTS = ["str", "int", "cha", "agi"] as const;
export type El = (typeof ELEMENTS)[number];
export const RESISTS = ["neutral", "earth", "fire", "water", "air"] as const;
export type Res = (typeof RESISTS)[number];
/** Effect ids: [characteristic, damage] of an element, [percent, flat] of a resistance. */
const ATTACK: Record<El, [number, number]> = { str: [45, 48], int: [13, 61], cha: [22, 27], agi: [36, 47] };
const RESIST: Record<Res, [number, number]> = { neutral: [34, 33], earth: [63, 15], fire: [37, 14], water: [17, 82], air: [16, 60] };
const POWER = 32;
const DAMAGE = 30;

/** "str>agi" (ochre, crimson, turquoise, emerald: named after where it goes), "ebony", or "ivory:fire>water". */
export type Draco = `${El}>${El}` | "ebony" | `ivory:${Res}>${Res}`;
export type DracoKind = El | "ebony" | "ivory";
export const dracoKind = (d: Draco): DracoKind => (d === "ebony" ? d : d.startsWith("ivory:") ? "ivory" : (d.split(">")[1] as El));

/** Sets no dracorune works on: Nocturlabe, Volkorne, Boréale. */
export const DRACO_BARRED = new Set([277, 460, 210]);

const has = (f: Effect[], ids: readonly number[]) => f.some((e) => ids.includes(e[0]));
const good = (f: Effect[], ids: readonly number[]) => f.some((e) => ids.includes(e[0]) && e[2] > 0);
const EBONY_KEEPS = 0.7;

function parse(d: Draco): { from: readonly number[]; to: readonly number[] } | null {
  const [a, b] = d.replace("ivory:", "").split(">");
  if (a === b) return null;
  if (d.startsWith("ivory:")) return a in RESIST && b in RESIST ? { from: RESIST[a as Res], to: RESIST[b as Res] } : null;
  return a in ATTACK && b in ATTACK ? { from: ATTACK[a as El], to: ATTACK[b as El] } : null;
}

/** Can this dracorune be used on an item with these lines? It needs something to change, and never adds to a line already there. */
export function canDraco(item: Pick<Item, "k" | "s">, f: Effect[], d: Draco): boolean {
  if (!MAGEABLE.has(item.k) || (item.s != null && DRACO_BARRED.has(item.s))) return false;
  if (d === "ebony") return !has(f, [POWER, DAMAGE]) && ELEMENTS.some((e) => good(f, ATTACK[e]));
  const p = parse(d);
  return !!p && good(f, p.from) && !has(f, p.to);
}

/** The lines after a dracorune. Lines that take away (negative) stay as they are. */
export function applyDraco(f: Effect[], d: Draco): Effect[] {
  if (d === "ebony") {
    // The highest line only, not the sum: every other elemental line is lost.
    const out: Effect[] = [];
    for (const [col, to] of [[0, POWER], [1, DAMAGE]] as const) {
      const ids: number[] = ELEMENTS.map((e) => ATTACK[e][col]);
      const top = f.filter((e) => ids.includes(e[0]) && e[2] > 0).sort((a, b) => b[2] - a[2])[0];
      if (top) out.push([to, Math.floor(top[1] * EBONY_KEEPS), Math.floor(top[2] * EBONY_KEEPS)]);
    }
    const all: number[] = ELEMENTS.flatMap((e) => ATTACK[e]);
    return [...f.filter((e) => !(all.includes(e[0]) && e[2] > 0)), ...out];
  }
  const p = parse(d);
  if (!p) return f;
  return f.map((e) => (e[2] > 0 && p.from.includes(e[0]) ? [p.to[p.from.indexOf(e[0])], e[1], e[2]] : e) as Effect);
}

/** The strongest transcendence rune of each line: effect id → amount. AP, MP, range and summons are left out: they are played as exos. */
export const TRANSCEND: Record<number, number> = {
  45: 20, 13: 20, 22: 20, 36: 20, 9: 100, 24: 200, 32: 12, 70: 12, 46: 12, 62: 8, 38: 8,
  48: 6, 61: 6, 27: 6, 47: 6, 49: 6, 59: 8, 26: 8, 75: 6, 39: 6, 64: 4, 50: 4, 29: 2, 121: 10,
  63: 2, 37: 2, 17: 2, 16: 2, 34: 2, 108: 1, 65: 1, 93: 1, 41: 1, 71: 1, 40: 1,
};
/** Runes in percent of damage or resistance: an option of their own. Critical chance is not one of them. */
export const PERCENT_RUNES = new Set([63, 37, 17, 16, 34, 108, 65, 93, 41, 71, 40]);

/** How heavy one point of a line is (players' figures, not published by Ankama): only used for the theoretical limit of a line. */
const WEIGHT: Record<number, number> = {
  45: 1, 13: 1, 22: 1, 36: 1, 9: 0.2, 24: 0.1, 32: 2, 10: 3, 25: 3, 59: 4, 26: 4, 75: 7, 39: 7, 64: 7, 50: 7, 29: 10, 121: 10, 30: 20,
  38: 5, 62: 5, 48: 5, 61: 5, 27: 5, 47: 5, 49: 5, 70: 2, 46: 2, 33: 2, 15: 2, 14: 2, 82: 2, 60: 2,
  63: 6, 37: 6, 17: 6, 16: 6, 34: 6, 108: 15, 65: 15, 93: 15, 41: 15, 71: 15, 40: 15,
};
/** AP, MP, range and summons on the same scale: they are never pushed over their roll, so they have no limit to compute. */
const HEAVY: Record<number, number> = { 12: 100, 8: 90, 31: 51, 28: 30 };
/** The same scale by effect id, for whoever needs to compare one point of two different stats. */
export const pointWeight = (id: number): number => WEIGHT[id] ?? HEAVY[id] ?? 1;
const LINE_LIMIT = 101;
/** Where a line stops once pushed over its perfect roll, on paper. */
export const overLimit = (id: number): number => (WEIGHT[id] ? Math.floor(LINE_LIMIT / WEIGHT[id] + 1e-9) : 0);

/** "t9": transcendence rune of effect 9. "o9": the line of effect 9 pushed to its theoretical limit. */
export type Rune = `t${number}` | `o${number}`;
export const runeId = (r: Rune) => Number(r.slice(1));

export function canRune(item: Pick<Item, "k">, f: Effect[], r: Rune): boolean {
  if (!MAGEABLE.has(item.k)) return false;
  const id = runeId(r);
  if (r[0] === "t") return TRANSCEND[id] != null;
  const line = f.find((e) => e[0] === id);
  return !!line && line[2] > 0 && overLimit(id) > line[2];
}
export function applyRune(f: Effect[], r: Rune): Effect[] {
  const id = runeId(r);
  if (r[0] === "o") return f.map((e) => (e[0] === id ? [id, overLimit(id), overLimit(id)] : e) as Effect);
  const n = TRANSCEND[id] ?? 0;
  return f.some((e) => e[0] === id) ? f.map((e) => (e[0] === id ? [id, e[1] + n, e[2] + n] : e) as Effect) : [...f, [id, n, n]];
}

/** Every dracorune an item with these lines can take. */
export function dracosFor(item: Pick<Item, "k" | "s">, f: Effect[]): Draco[] {
  const all: Draco[] = [
    ...ELEMENTS.flatMap((to) => ELEMENTS.filter((x) => x !== to).map((from): Draco => `${from}>${to}`)), "ebony",
    ...RESISTS.flatMap((to) => RESISTS.filter((x) => x !== to).map((from): Draco => `ivory:${from}>${to}`)),
  ];
  return all.filter((d) => canDraco(item, f, d));
}

/**
 * An elemental potion on a weapon: its neutral damage strikes in another element, and keeps `rate` % of its base.
 * Rates and wording read from the game's data (DofusDB, items 1333 to 1348, effect 700). "Life steal is not modified by this potion": only plain damage changes.
 */
export const POTIONS = [100, 68, 10] as const;
export type Forged = { to: El; rate: (typeof POTIONS)[number] };
const NEUTRAL_HIT = 195;
const HIT: Record<El, number> = { str: 194, int: 198, cha: 214, agi: 189 };
export const canForge = (f: Effect[]) => f.some((e) => e[0] === NEUTRAL_HIT);
export const applyForge = (f: Effect[], x?: Forged): Effect[] => (x ? f.map((e) => (e[0] === NEUTRAL_HIT ? [HIT[x.to], Math.floor((e[1] * x.rate) / 100), Math.floor((e[2] * x.rate) / 100)] : e) as Effect) : f);
/** Read from outside: a known element and a known potion only. */
export function cleanForged(v: unknown): Forged | undefined {
  const x = v as Partial<Forged> | null | undefined;
  return x && typeof x === "object" && ELEMENTS.includes(x.to as El) && POTIONS.includes(x.rate as 100) ? { to: x.to as El, rate: x.rate as Forged["rate"] } : undefined;
}

/** Lines typed by the player, as they read them on their own item: [effect id, value]. The other lines stay as La Forge counts them. */
export type Hand = [id: number, n: number][];
const known = (id: unknown): id is number => typeof id === "number" && (WEIGHT[id] ?? HEAVY[id]) != null;
export const isHand = (v: unknown): v is Hand =>
  Array.isArray(v) && v.length > 0 && v.length <= 30 && v.every((x) => Array.isArray(x) && x.length === 2 && known(x[0]) && Number.isInteger(x[1]) && Math.abs(x[1]) <= 3000) && new Set(v.map((x) => x[0])).size === v.length;
/** Between which values a line can be typed; null when the item cannot have it. `f`: its lines once worked on. AP, MP, range and summons are added as exos, never here. */
export function handRange(item: Pick<Item, "k" | "f">, f: Effect[], id: number): [lo: number, hi: number] | null {
  const own = [...item.f, ...f].filter((e) => e[0] === id);
  const [lo, hi] = [Math.min(0, ...own.map((e) => e[1])), Math.max(0, ...own.map((e) => e[2]))];
  if (!MAGEABLE.has(item.k)) return own.length ? [Math.min(...own.map((e) => e[1])), Math.max(...own.map((e) => e[2]))] : null;
  if (!WEIGHT[id]) return own.length ? [lo, hi] : null;
  // A dracorune moves a whole line: it can be as high as the item's own lines of the same kind.
  const alike = Math.max(0, ...item.f.filter((e) => WEIGHT[e[0]] === WEIGHT[id]).map((e) => e[2]));
  return [lo, Math.max(hi, overLimit(id), alike) + (TRANSCEND[id] ?? 0)];
}
/** Puts the typed values on the lines. A value out of reach stops at the limit, a line the item cannot have is ignored. */
export function applyHand(item: Pick<Item, "k" | "f">, f: Effect[], hand: Hand): Effect[] {
  const typed = new Map(hand.flatMap(([id, n]) => { const r = handRange(item, f, id); return r ? [[id, Math.min(r[1], Math.max(r[0], n))] as const] : []; }));
  if (!typed.size) return f;
  const line = (id: number): Effect => [id, typed.get(id)!, typed.get(id)!];
  return [...f.map((e) => (typed.has(e[0]) ? line(e[0]) : e)), ...[...typed.keys()].filter((id) => !f.some((e) => e[0] === id)).map(line)];
}

export type Mage = { rune?: Partial<Record<SlotId, Rune>>; draco?: Partial<Record<SlotId, Draco>>; hand?: Partial<Record<SlotId, Hand>> };

/** An item's lines once worked on: the rune first, the dracorune last. A choice the item cannot take (it was swapped since) is ignored. An exo leaves no room for a rune. What the player typed comes on top of all. */
export function worked(item: Item, rune?: Rune, draco?: Draco, exo?: boolean, hand?: Hand): Effect[] {
  let f = item.f;
  if (rune && !exo && canRune(item, f, rune)) f = applyRune(f, rune);
  if (draco && canDraco(item, f, draco)) f = applyDraco(f, draco);
  return hand ? applyHand(item, f, hand) : f;
}

export const isDraco = (v: unknown): v is Draco => v === "ebony" || (typeof v === "string" && /^(ivory:)?[a-z]+>[a-z]+$/.test(v) && parse(v as Draco) !== null);
export const isRune = (v: unknown): v is Rune => typeof v === "string" && /^[to]\d{1,3}$/.test(v) && (v[0] === "t" ? TRANSCEND[Number(v.slice(1))] != null : overLimit(Number(v.slice(1))) > 0);
/** Choices read from outside (share link, saved build): known places and values only. */
export function cleanPlaces<T>(v: unknown, slots: readonly SlotId[], ok: (x: unknown) => x is T): Partial<Record<SlotId, T>> | undefined {
  if (!v || typeof v !== "object") return undefined;
  const list = slots.flatMap((s) => { const x = (v as Record<string, unknown>)[s]; return ok(x) ? [[s, x] as const] : []; });
  return list.length ? (Object.fromEntries(list) as Partial<Record<SlotId, T>>) : undefined;
}

/** What La Forge may use. */
export type MageOptions = {
  transcend: boolean;
  over: boolean;
  /** Transcendence runes in percent of damage or resistance. */
  percent: boolean;
  exo: { ap: boolean; mp: boolean; range: boolean; ring: boolean; max: number };
  dracoAttack: boolean;
  dracoIvory: boolean;
  dracoMax: number;
};
export const NO_MAGE: MageOptions = { transcend: false, over: false, percent: false, exo: { ap: false, mp: false, range: false, ring: true, max: 0 }, dracoAttack: false, dracoIvory: false, dracoMax: 0 };
export const FULL_MAGE: MageOptions = { transcend: true, over: false, percent: false, exo: { ap: true, mp: true, range: true, ring: true, max: 3 }, dracoAttack: true, dracoIvory: true, dracoMax: 9 };

export type Variant = { rune?: Rune; draco?: Draco; f: Effect[] };
/** Everything the options allow on an item, for a player who only cares about `wanted` effect ids. The first one is the item as it is. */
export function variants(item: Item, o: MageOptions, wanted: ReadonlySet<number>): Variant[] {
  const out: Variant[] = [{ f: item.f }];
  if (!MAGEABLE.has(item.k)) return out;
  const dracos: Draco[] = [];
  if (o.dracoMax > 0 && o.dracoAttack) {
    for (const to of ELEMENTS) if (ATTACK[to].some((i) => wanted.has(i))) for (const from of ELEMENTS) if (from !== to) dracos.push(`${from}>${to}`);
    if (wanted.has(POWER) || wanted.has(DAMAGE)) dracos.push("ebony");
  }
  if (o.dracoMax > 0 && o.dracoIvory) for (const to of RESISTS) if (RESIST[to].some((i) => wanted.has(i))) for (const from of RESISTS) if (from !== to) dracos.push(`ivory:${from}>${to}`);
  // A rune put on Strength before an emerald dracorune ends up as Agility: the lines a dracorune can move count too.
  const useful = new Set(wanted);
  for (const d of dracos) {
    if (d === "ebony") continue;
    for (const i of parse(d)?.from ?? []) if (has(item.f, [i])) useful.add(i);
  }
  const runes: (Rune | undefined)[] = [undefined];
  for (const id of useful) {
    if (o.transcend && TRANSCEND[id] != null && (o.percent || !PERCENT_RUNES.has(id))) runes.push(`t${id}`);
    if (o.over && canRune(item, item.f, `o${id}`)) runes.push(`o${id}`);
  }
  for (const rune of runes) {
    const f = rune ? applyRune(item.f, rune) : item.f;
    if (rune) out.push({ rune, f });
    for (const draco of dracos) if (canDraco(item, f, draco)) out.push({ rune, draco, f: applyDraco(f, draco) });
  }
  return out;
}
