import type { Craft } from "./craft";
import { cleanForged, cleanPlaces, isDraco, isHand, isRune, MAGEABLE, worked, type Forged, type Mage } from "./mage";
import { passiveStats, type Passives } from "./passives";
import { cleanMode, type PlayMode } from "./modes";

/**
 * Dofus PvP: the build model. Pure functions only (no React, no fetch), so the page, the share link and the tests use the same code.
 * Data comes from src/games/dofus/data (see scripts/dofus-snapshot.mjs).
 */
export type Slot = "amulet" | "ring" | "belt" | "boots" | "hat" | "cloak" | "shield" | "weapon" | "pet" | "mount" | "dofus" | "trophy" | "prysma";
/** One effect line of an item: [effect id, min, max]. */
export type Effect = [id: number, min: number, max: number];
export type Cond = [number, "<" | ">" | "=", number] | ["and" | "or", ...Cond[]];
export type Item = {
  i: number;
  n: string;
  e: string;
  k: Slot;
  t: number;
  l: number;
  /** Icon number on the dofusdude image server. */
  ic: number;
  f: Effect[];
  /** Set id. */
  s?: number;
  /** 1 when no source is known in the data (no craft, drop, quest or shop): kept in the encyclopedia, never proposed by La Forge. */
  u?: 1;
  /** Weapon: AP cost, range [min, max], critical chance, critical bonus, casts per turn. */
  /** Equip condition: [effectId, "<"|">"|"=", value] or ["and"|"or", ...conditions]. */
  q?: Cond;
  /** Also for a weapon: l = aims in a line, d = a diagonal cell counts as one step, z = zone letter and size when larger than one cell, s = how many times damage drops by 10% away from the aimed cell. */
  w?: { ap: number; r: [number, number]; c: number; cb: number; m: number; l?: 1; d?: 1; z?: string; s?: number };
};
export type ItemSet = { i: number; n: string; e: string; l: number; b: Record<string, Effect[]> };
export type ClassInfo = {
  i: number;
  s: string;
  n: string;
  e: string;
  d: [string, string];
  g: [string, string];
  img: string;
  cost: Record<CapKey, [number, number][]>;
};
export type CapKey = "vit" | "wis" | "str" | "int" | "cha" | "agi";
export const CAP_KEYS: CapKey[] = ["vit", "wis", "str", "int", "cha", "agi"];

/** The 17 places of a build. A Dofus, a trophy or a prysmaradite fits any of the six last ones. */
export const SLOT_IDS = ["amulet", "ring1", "ring2", "belt", "boots", "hat", "cloak", "shield", "weapon", "pet", "mount", "d1", "d2", "d3", "d4", "d5", "d6"] as const;
export type SlotId = (typeof SLOT_IDS)[number];
/** Dofus also exist in a version bound to the character, that the game data leaves without their stats or their effect: the real one stands for them. */
export const BOUND_TO: Record<number, number> = { 29134: 29136, 21186: 6980, 20833: 20987 };
export const slotKind = (id: SlotId): "amulet" | "ring" | "belt" | "boots" | "hat" | "cloak" | "shield" | "weapon" | "pet" | "mount" | "relic" => (id.startsWith("ring") ? "ring" : id.startsWith("d") ? "relic" : (id as "amulet"));
export const slotsFor = (k: Slot): SlotId[] => (k === "ring" ? ["ring1", "ring2"] : k === "dofus" || k === "trophy" || k === "prysma" ? ["d1", "d2", "d3", "d4", "d5", "d6"] : [k as SlotId]);
export const fitsSlot = (item: Pick<Item, "k">, slot: SlotId): boolean => slotsFor(item.k).includes(slot);

/** Statistics we add up, by effect id. Everything else on an item is shown but not summed. */
export const STAT_BY_ID: Record<number, string> = {
  9: "vit", 10: "wis", 45: "str", 13: "int", 22: "cha", 36: "agi",
  12: "ap", 8: "mp", 31: "range", 28: "summons", 24: "init", 25: "pp",
  59: "flee", 26: "lock", 29: "crit", 32: "power", 121: "heal", 30: "dmg", 38: "critDmg", 62: "pushDmg",
  46: "critRes", 70: "pushRes", 75: "apDodge", 39: "mpDodge", 64: "apLoss", 50: "mpLoss",
  49: "dmgNeutral", 48: "dmgEarth", 61: "dmgFire", 27: "dmgWater", 47: "dmgAir",
  34: "resNeutral", 63: "resEarth", 37: "resFire", 17: "resWater", 16: "resAir",
  33: "flatResNeutral", 15: "flatResEarth", 14: "flatResFire", 82: "flatResWater", 60: "flatResAir",
  108: "rangedRes", 65: "meleeRes", 71: "rangedDmg", 40: "meleeDmg", 41: "weaponDmg", 93: "spellDmg",
};
/** "finalDmg" is on no item line: only passives give it. */
export const STAT_KEYS = [...new Set(Object.values(STAT_BY_ID)), "finalDmg"];
export type StatKey = string;

/** What PvP players read first, in display order. */
export const STAT_GROUPS: { id: "main" | "mobility" | "defense" | "offense" | "characteristics"; keys: string[] }[] = [
  { id: "main", keys: ["ap", "mp", "range", "summons", "init", "vit"] },
  { id: "mobility", keys: ["flee", "lock", "apDodge", "mpDodge", "apLoss", "mpLoss"] },
  { id: "defense", keys: ["resNeutral", "resEarth", "resFire", "resWater", "resAir", "flatResNeutral", "flatResEarth", "flatResFire", "flatResWater", "flatResAir", "critRes", "pushRes", "meleeRes", "rangedRes"] },
  { id: "offense", keys: ["dmg", "dmgNeutral", "dmgEarth", "dmgFire", "dmgWater", "dmgAir", "power", "crit", "critDmg", "pushDmg", "heal", "meleeDmg", "rangedDmg", "weaponDmg", "spellDmg", "finalDmg"] },
  { id: "characteristics", keys: ["str", "int", "cha", "agi", "wis", "pp"] },
];
/** What a fight against players is decided on: always listed, even at 0. */
export const PVP_STATS = ["critRes", "pushRes", "apDodge", "mpDodge", "lock", "flee"];
/** Percent resistances stop counting past this value (usual cap; shown as a hint, the raw total stays visible). */
export const RES_CAP = 50;
export const PERCENT_KEYS = new Set(["resNeutral", "resEarth", "resFire", "resWater", "resAir", "crit", "meleeRes", "rangedRes", "meleeDmg", "rangedDmg", "weaponDmg", "spellDmg", "finalDmg"]);

export type Exo = "ap" | "mp" | "range";
export const EXO_KEYS: Exo[] = ["ap", "mp", "range"];
const EXO_EFFECT: Record<Exo, number> = { ap: 12, mp: 8, range: 31 };
/** An exotic bonus is one the item does not have by itself. */
export const canExo = (item: Pick<Item, "k" | "f"> | undefined, exo: Exo): boolean => !!item && MAGEABLE.has(item.k) && !item.f.some((e) => e[0] === EXO_EFFECT[exo]);
/** Puts an exo on a place, or takes it off. The game counts one AP, one MP and one range per character: a bonus leaves its previous place. */
export function withExo(exo: Build["exo"], slot: SlotId, value: Exo | null): Build["exo"] {
  const next = Object.fromEntries(Object.entries(exo ?? {}).filter(([s, v]) => s !== slot && v !== value)) as NonNullable<Build["exo"]>;
  if (value) next[slot] = value;
  return next;
}
/** Spell choices read from outside: plain ids, each once. Those of another class have no effect. */
export const cleanSpells = (v: unknown): number[] | undefined =>
  Array.isArray(v) ? [...new Set(v.filter((x): x is number => Number.isInteger(x) && x > 0 && x < 1_000_000))].slice(0, 40) : undefined;
/** Exos read from outside (share link, public build): known places and values only, each bonus once. */
export function cleanExo(v: unknown): Build["exo"] {
  if (!v || typeof v !== "object") return undefined;
  let exo: Build["exo"];
  for (const s of SLOT_IDS) {
    const x = (v as Record<string, unknown>)[s];
    if (EXO_KEYS.includes(x as Exo) && !Object.values(exo ?? {}).includes(x as Exo)) exo = { ...exo, [s]: x as Exo };
  }
  return exo;
}

export type Roll = "max" | "avg" | "min";
export type Points = Record<CapKey, number>;
export type Build = {
  id: string;
  at: string;
  name: string;
  cls: string;
  level: number;
  roll: Roll;
  slots: Partial<Record<SlotId, number>>;
  points: Points;
  /** Exotic bonuses added by magecraft: +1 AP, MP or range on a place. */
  exo?: Partial<Record<SlotId, Exo>>;
  /** Transcendence runes or lines pushed over, by place. */
  rune?: Mage["rune"];
  /** Dracorunes, by place. */
  draco?: Mage["draco"];
  /** Lines typed by the player on their own item, by place. */
  hand?: Mage["hand"];
  /** The element an elemental potion gave to the weapon's neutral damage. */
  forged?: Forged;
  /** Passive effects counted in the totals: how many stacks, by item id. Only for items worn. */
  passives?: Passives;
  /** How it is played (elements when corrected by hand, style). No effect on the numbers. */
  mode?: PlayMode;
  /** The spell variants chosen for its class, by spell id. Every other choice is the first spell of its pair. Absent: they follow the elements of the build. */
  spells?: number[];
  /** Its best spells, shown first in the bar of a fight. No effect on the numbers. */
  deck?: number[];
  scrolls: boolean;
  note: string;
  /** The craft workshop of this build: resources and items already owned. No effect on the numbers. */
  craft?: Craft;
  /** The character drawn on the sheet: "f" for the female one. No effect on the numbers. */
  sex?: "m" | "f";
  /** Where it was started from: a share link, a pasted list, or 1DIFF's own editor. */
  source?: "editor" | "link" | "list" | "copy";
};
export const emptyPoints = (): Points => ({ vit: 0, wis: 0, str: 0, int: 0, cha: 0, agi: 0 });
export const newBuild = (id: string, now = new Date().toISOString()): Build => ({ id, at: now, name: "", cls: "", level: 200, roll: "max", slots: {}, points: emptyPoints(), scrolls: true, note: "", source: "editor" });

/** Capital points a character has at a level (5 per level after the first, as in the game: an estimate shown as such). */
/** Price of a characteristic point, the same for every class today: used while no class is chosen (Strength past 100 costs 2, 3, then 4). */
const STANDARD_COST: Record<CapKey, [number, number][]> = {
  vit: [[0, 1]], wis: [[0, 3]],
  str: [[0, 1], [100, 2], [200, 3], [300, 4]], int: [[0, 1], [100, 2], [200, 3], [300, 4]], cha: [[0, 1], [100, 2], [200, 3], [300, 4]], agi: [[0, 1], [100, 2], [200, 3], [300, 4]],
};
export const costOf = (cls: ClassInfo | undefined, k: CapKey): [number, number][] => cls?.cost[k] ?? STANDARD_COST[k];
export const capitalAt = (level: number) => Math.max(0, (level - 1) * 5);
/** Capital points spent to put `n` points in a characteristic, given the class' price steps ([[from, price], …]). */
export function capitalCost(steps: [number, number][] | undefined, n: number): number {
  if (!steps?.length) return n;
  let cost = 0;
  for (let p = 0; p < n; p++) {
    let price = steps[0][1];
    for (const [from, c] of steps) if (p >= from) price = c;
    cost += price;
  }
  return cost;
}

/** The most points that fit in a budget, at the same price steps. */
export function pointsFor(steps: [number, number][], budget: number, cap = 999): number {
  let n = 0;
  while (n < cap && capitalCost(steps, n + 1) <= budget) n++;
  return n;
}

const pick = (e: Effect, roll: Roll) => (roll === "max" ? e[2] : roll === "min" ? e[1] : Math.round((e[1] + e[2]) / 2));

export type Computed = {
  stats: Record<string, number>;
  /** Pieces worn per set id, and the set bonus line each one added. */
  sets: { id: number; count: number }[];
  capital: { used: number; total: number };
  warnings: ("duplicate" | "level" | "capital" | "petMount" | "condition" | "prysma")[];
  /** AP, MP and range from gear alone: what the game's caps apply to. Passives come on top, in the fight. */
  gear: Record<Exo, number>;
  /** Items whose equip condition is not met by the build. */
  blocked: number[];
};

export const CAPS = { ap: 12, mp: 6, range: 9 } as const;

/** In an equip condition: how many set bonuses are worn. Two pieces of a set are one bonus, three are two, and the sets add up. */
export const SET_BONUSES = 72;
export const bonusesOf = (counts: Iterable<number>) => { let n = 0; for (const c of counts) n += Math.max(0, c - 1); return n; };
/** The characteristics an equip condition can name, by effect id. */
export const COND_CAPS: readonly (readonly [number, CapKey])[] = [[45, "str"], [13, "int"], [36, "agi"], [22, "cha"], [9, "vit"], [10, "wis"]];

/** Does a condition hold for these values (effect id → value)? What the item itself brings (`own`) does not help it reach a minimum. Unknown ids are not blocking. */
export function holds(c: Cond, v: Record<number, number>, own: Record<number, number> = {}): boolean {
  if (c[0] === "and") return (c.slice(1) as Cond[]).every((x) => holds(x, v, own));
  if (c[0] === "or") return (c.slice(1) as Cond[]).some((x) => holds(x, v, own));
  const [id, op, val] = c as [number, "<" | ">" | "=", number];
  const have = op === ">" && v[id] != null ? v[id] - Math.max(0, own[id] ?? 0) : v[id];
  if (have == null) return true;
  return op === "<" ? have < val : op === ">" ? have > val : have === val;
}

/** What agility and wisdom add on their own: one point every 10 (raceko.wifeo.com/formules-en-combat-de-dofus.php). */
export const STAT_FROM: Readonly<Record<string, "agi" | "wis">> = { lock: "agi", flee: "agi", apDodge: "wis", mpDodge: "wis", apLoss: "wis", mpLoss: "wis" };
export const pointsFrom = (n: number) => Math.floor(n / 10);

/** Adds up a build: base values, invested points, scrolls, items (at the chosen roll) and set bonuses. */
export function computeBuild(build: Build, byId: Map<number, Item>, setsById: Map<number, ItemSet>, cls?: ClassInfo): Computed {
  const stats: Record<string, number> = Object.fromEntries(STAT_KEYS.map((k) => [k, 0]));
  stats.ap = build.level >= 100 ? 7 : 6;
  stats.mp = 3;
  stats.summons = 1;
  stats.pp = 100;
  const warnings = new Set<Computed["warnings"][number]>();
  const add = (list: Effect[], roll: Roll) => {
    for (const e of list) {
      const key = STAT_BY_ID[e[0]];
      if (key) stats[key] += pick(e, roll);
    }
  };
  let used = 0;
  for (const k of Object.keys(build.points) as CapKey[]) {
    const n = Math.max(0, Math.floor(build.points[k] || 0));
    used += capitalCost(costOf(cls, k), n);
    stats[{ vit: "vit", wis: "wis", str: "str", int: "int", cha: "cha", agi: "agi" }[k]] += n + (build.scrolls ? 100 : 0);
  }
  const seen = new Set<number>();
  const perSet = new Map<number, number>();
  for (const id of SLOT_IDS) {
    const itemId = build.slots[id];
    const item = itemId == null ? undefined : byId.get(itemId);
    if (!item) continue;
    if (seen.has(item.i)) warnings.add("duplicate");
    seen.add(item.i);
    if (item.l > build.level) warnings.add("level");
    add(worked(item, build.rune?.[id], build.draco?.[id], build.exo?.[id] != null && canExo(item, build.exo[id] as Exo), build.hand?.[id]), build.roll);
    if (item.s) perSet.set(item.s, (perSet.get(item.s) ?? 0) + 1);
  }
  const sets: Computed["sets"] = [];
  for (const [id, count] of perSet) {
    sets.push({ id, count });
    const bonus = setsById.get(id)?.b[String(count)];
    if (bonus) add(bonus, "max");
  }
  if (build.slots.pet != null && build.slots.mount != null) warnings.add("petMount");
  // The game takes a single prysmaradite.
  if (SLOT_IDS.filter((s) => byId.get(build.slots[s] ?? -1)?.k === "prysma").length > 1) warnings.add("prysma");
  // At most one exotic AP, MP and range count per character, whatever the number of items carrying one.
  for (const k of EXO_KEYS) if (SLOT_IDS.some((s) => build.exo?.[s] === k && canExo(byId.get(build.slots[s] ?? -1), k))) stats[k] += 1;
  // Game rule (Ankama devblog, restrictions PA/PM/PO): at most 12 AP, 6 MP and 9 range per character from gear.
  stats.ap = Math.min(stats.ap, CAPS.ap);
  stats.mp = Math.min(stats.mp, CAPS.mp);
  stats.range = Math.min(stats.range, CAPS.range);
  const blocked: number[] = [];
  const base: Record<number, number> = { 12: stats.ap, 8: stats.mp, [SET_BONUSES]: bonusesOf(perSet.values()) };
  for (const [id, k] of COND_CAPS) base[id] = stats[k];
  for (const id of SLOT_IDS) {
    const item = build.slots[id] == null ? undefined : byId.get(build.slots[id] as number);
    if (!item?.q) continue;
    const own: Record<number, number> = {};
    for (const e of worked(item, build.rune?.[id], build.draco?.[id], false, build.hand?.[id])) own[e[0]] = (own[e[0]] ?? 0) + pick(e, build.roll);
    if (!holds(item.q, base, own)) blocked.push(item.i);
  }
  if (blocked.length) warnings.add("condition");
  const gear = { ap: stats.ap, mp: stats.mp, range: stats.range };
  if (build.passives) for (const id of seen) for (const [k, n] of passiveStats(id, build.passives[id])) stats[k] += n;
  for (const [k, from] of Object.entries(STAT_FROM)) stats[k] += pointsFrom(stats[from]);
  const total = capitalAt(build.level);
  if (used > total) warnings.add("capital");
  return { stats, sets: sets.sort((a, b) => b.count - a.count), capital: { used, total }, warnings: [...warnings], gear, blocked };
}

/** Lowercase, no accents, letters and digits only: how names are compared. */
export const fold = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/**
 * Reads a pasted list (one item name per line or separated by commas, French or English; bullets, counts and levels ignored) and puts each item in its
 * place. Returns the build slots and the lines that matched no item.
 */
export function parseItemList(text: string, items: Item[]): { slots: Partial<Record<SlotId, number>>; unknown: string[] } {
  const index = new Map<string, Item>();
  for (const it of items) {
    // On a name shared by several items, the higher level (the PvP one) wins.
    for (const n of [fold(it.n), fold(it.e)]) {
      const old = index.get(n);
      if (!old || it.l > old.l) index.set(n, it);
    }
  }
  const slots: Partial<Record<SlotId, number>> = {};
  const unknown: string[] = [];
  const clean = (raw: string) => fold(raw.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, "").replace(/\s*x\s*\d+\s*$/i, "").replace(/[\s,(·-]*\b(?:niv|niveau|lvl|level)\b\.?\s*\d+\s*\)?\s*$/i, ""));
  // Several names on one line, unless the line is itself the name of an item.
  const lines = text.split(/\r?\n|;|\t/).flatMap((l) => (l.includes(",") && !index.has(clean(l)) ? l.split(",") : [l]));
  for (const raw of lines) {
    const line = clean(raw);
    if (!line) continue;
    const item = index.get(line);
    const free = item && slotsFor(item.k).find((s) => slots[s] == null);
    if (free) slots[free] = item.i;
    else unknown.push(raw.trim());
  }
  return { slots, unknown };
}

type Packed = { n: string; c: string; l: number; r: Roll; s: number[]; p: number[]; sc: 0 | 1; o: string; x?: Build["exo"]; m?: PlayMode; u?: Build["rune"]; d?: Build["draco"]; h?: Build["hand"]; w?: Forged; v?: number[]; k?: number[] };
const POINT_ORDER: CapKey[] = ["vit", "wis", "str", "int", "cha", "agi"];

/** A build as a short text for a share link (URL-safe). Nothing about the player is in it. */
export function encodeBuild(b: Build): string {
  const packed: Packed = { n: b.name, c: b.cls, l: b.level, r: b.roll, s: SLOT_IDS.map((s) => b.slots[s] ?? 0), p: POINT_ORDER.map((k) => b.points[k]), sc: b.scrolls ? 1 : 0, o: b.note, ...(b.exo && Object.keys(b.exo).length ? { x: b.exo } : {}), ...(b.mode ? { m: b.mode } : {}), ...(b.rune && Object.keys(b.rune).length ? { u: b.rune } : {}), ...(b.draco && Object.keys(b.draco).length ? { d: b.draco } : {}), ...(b.hand && Object.keys(b.hand).length ? { h: b.hand } : {}), ...(b.forged ? { w: b.forged } : {}), ...(b.spells ? { v: b.spells } : {}), ...(b.deck?.length ? { k: b.deck } : {}) };
  const bytes = new TextEncoder().encode(JSON.stringify(packed));
  let bin = "";
  for (const x of bytes) bin += String.fromCharCode(x);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
export function decodeBuild(code: string, id: string, now = new Date().toISOString()): Build | null {
  try {
    const bin = atob(code.replace(/-/g, "+").replace(/_/g, "/"));
    const p = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)))) as Packed;
    if (!Array.isArray(p.s) || p.s.length !== SLOT_IDS.length || !Array.isArray(p.p) || p.p.length !== 6) return null;
    const num = (x: unknown, max: number) => (typeof x === "number" && Number.isFinite(x) ? Math.min(max, Math.max(0, Math.floor(x))) : 0);
    const exo = cleanExo(p.x);
    const mode = cleanMode(p.m);
    const rune = cleanPlaces(p.u, SLOT_IDS, isRune);
    const draco = cleanPlaces(p.d, SLOT_IDS, isDraco);
    const hand = cleanPlaces(p.h, SLOT_IDS, isHand);
    const forged = cleanForged(p.w);
    const spells = cleanSpells(p.v);
    const deck = cleanSpells(p.k);
    return {
      ...(deck?.length ? { deck } : {}),
      ...(spells ? { spells } : {}),
      ...(rune ? { rune } : {}),
      ...(draco ? { draco } : {}),
      ...(hand ? { hand } : {}),
      ...(forged ? { forged } : {}),
      ...(mode ? { mode } : {}),
      ...(exo ? { exo } : {}),
      id, at: now, name: String(p.n ?? "").slice(0, 60), cls: String(p.c ?? "").slice(0, 24), level: Math.min(200, Math.max(1, num(p.l, 200) || 200)),
      roll: p.r === "min" || p.r === "avg" ? p.r : "max",
      slots: Object.fromEntries(SLOT_IDS.flatMap((s, i) => (num(p.s[i], 1_000_000) ? [[s, num(p.s[i], 1_000_000)]] : []))),
      points: Object.fromEntries(POINT_ORDER.map((k, i) => [k, num(p.p[i], 1000)])) as Points,
      scrolls: p.sc === 1, note: String(p.o ?? "").slice(0, 400), source: "link",
    };
  } catch {
    return null;
  }
}

/** Icon of an item on the dofusdude image server (hotlinked, never copied to 1DIFF). */
export const itemIcon = (ic: number) => `https://api.dofusdu.de/dofus3/v1/img/item/${ic}-64.png`;
