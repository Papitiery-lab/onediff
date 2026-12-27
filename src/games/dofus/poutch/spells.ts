import spellsData from "../data/spells.json";
import commonData from "../data/common-spells.json";
import { damageOf, type Buff, type Hit } from "../spell-damage";
import { itemIcon, type Effect, type Item } from "../model";
import type { RangeRule } from "./grid";

type Raw = { i: number; c: number; v?: number; n: string; e: string; d: [string, string]; img: string; ap: number; r: [number, number]; cr: number; pt: number; cd: number; line: boolean; los: boolean; lvl: number };

/** simulated: all its damage. partial: its direct hit, more under a condition. random: one line of several. bonus: no damage, a bonus we know. no: nothing we can state. */
export type SimStatus = "simulated" | "partial" | "random" | "bonus" | "no";
export type SimSpell = {
  id: number;
  name: [string, string];
  text: [string, string];
  img: string;
  level: number;
  ap: number;
  range: RangeRule;
  rangeBoost: boolean;
  critChance: number;
  perTurn: number | null;
  perTarget: number | null;
  /** Turns between two casts, and the first turn it can be cast. */
  cooldown: number;
  firstTurn: number;
  /** Highest-rank hits and critical hits, as read from the data. */
  hits: Hit[];
  crit: Hit[];
  buffs: Buff[];
  maxStack: number | null;
  /** Also gives bonuses whose value depends on something: we say it, without a number. */
  unsureBuffs: boolean;
  variantOf?: number;
  /** Swaps places with the target (known from the spell's text). */
  swap: boolean;
  common: boolean;
  status: SimStatus;
  /** The weapon of the build, used like a spell. `others` = its effects that are not counted. */
  weapon?: { others: Effect[] };
};

/** Spells known to swap places with an enemy target (the data does not carry the effect in a form we read). */
const SWAP = new Set(["11:Assaut"]);

const build = (s: Raw, common: boolean): SimSpell => {
  const d = damageOf(s.i);
  const top = d?.ranks.at(-1);
  const readable = d?.status === "ok" || d?.status === "partial" || d?.status === "random";
  const hits = readable ? (top?.hits ?? []) : [];
  const buffs = top?.buffs ?? [];
  const status: SimStatus = hits.length ? (d?.status === "ok" ? "simulated" : (d?.status as "partial" | "random")) : buffs.length ? "bonus" : "no";
  return {
    id: s.i,
    name: [s.n, s.e],
    text: s.d,
    img: s.img,
    level: s.lvl,
    ap: top?.ap ?? s.ap,
    range: { min: s.r[0], max: s.r[1], line: s.line, sight: s.los },
    rangeBoost: !!d?.rangeBoost,
    critChance: s.cr,
    perTurn: s.pt > 0 ? s.pt : null,
    perTarget: d?.perTarget ?? null,
    cooldown: s.cd,
    firstTurn: d?.firstTurn ?? 0,
    hits,
    crit: readable ? (top?.crit ?? []) : [],
    buffs,
    maxStack: d?.maxStack ?? null,
    unsureBuffs: !!d?.unsureBuffs,
    ...(s.v != null ? { variantOf: s.v } : {}),
    swap: SWAP.has(`${s.c}:${s.n}`),
    common,
    status,
  };
};

/** The spells a class can use in the Poutch: its own (variants included), then the spells every class can get. */
export function spellsOf(classId: number): SimSpell[] {
  const own = (spellsData as unknown as Raw[]).filter((s) => s.c === classId).map((s) => build(s, false));
  return [...own, ...(commonData as unknown as Raw[]).map((s) => build(s, true))];
}

/** Damage and steal lines written on weapons, by effect id. */
const WEAPON_HIT: Record<number, [Hit["kind"], Hit["el"]]> = {
  195: ["damage", "n"], 194: ["damage", "e"], 198: ["damage", "f"], 214: ["damage", "w"], 189: ["damage", "a"], 248: ["damage", "b"],
  223: ["steal", "n"], 221: ["steal", "e"], 193: ["steal", "f"], 203: ["steal", "w"], 224: ["steal", "a"], 257: ["steal", "b"],
};
/** What a weapon also does when it hits: heals, AP or MP taken, moves, a spell. Shown, not counted. */
const WEAPON_OTHER = new Set([261, 278, 179, 238, 233, 225, 255, 258, 163, 145]);

/** The weapon of a build as an attack of the Poutch: its own damage, cost, range, critical and zone. A critical hit adds the weapon's bonus to each line. */
export function weaponOf(it: Item | undefined): SimSpell | null {
  if (!it?.w) return null;
  const { ap, r, c, cb, m, l, d, z, s } = it.w;
  const zone = { shape: (z ?? "P").charCodeAt(0), p1: Number(z?.slice(1) || 0), p2: 0, ...(s ? { steps: s } : {}) };
  const hits: Hit[] = it.f.flatMap(([id, min, max]) => (WEAPON_HIT[id] ? [{ kind: WEAPON_HIT[id][0], el: WEAPON_HIT[id][1], min, max: Math.max(min, max), ...zone }] : []));
  return {
    id: -it.i, name: [it.n, it.e], text: ["", ""], img: itemIcon(it.ic), level: it.l, ap,
    range: { min: r[0], max: r[1], line: !!l, sight: true, diagonal: !!d }, rangeBoost: false,
    critChance: c, perTurn: m > 0 ? m : null, perTarget: null, cooldown: 0, firstTurn: 0,
    hits, crit: c > 0 ? hits.map((h) => ({ ...h, min: h.min + cb, max: h.max + cb })) : [],
    buffs: [], maxStack: null, unsureBuffs: false, swap: false, common: false,
    status: hits.length ? "simulated" : "no",
    weapon: { others: it.f.filter((e) => WEAPON_OTHER.has(e[0])) },
  };
}

export const isUsable = (s: SimSpell) => s.status !== "no";

/** What a player already did with a spell, to apply its cast limits. */
export type Cast = { spell: number; turn: number; onTarget: boolean };
export type Limit = "ap" | "turn" | "target" | "cooldown" | "early";

/** The cast limit that stops a spell now, or null. */
export function limitOf(s: SimSpell, now: { ap: number; turn: number; casts: Cast[]; onTarget: boolean }): Limit | null {
  const mine = now.casts.filter((c) => c.spell === s.id);
  const here = mine.filter((c) => c.turn === now.turn);
  if (now.turn <= s.firstTurn) return "early";
  if (s.perTurn !== null && here.length >= s.perTurn) return "turn";
  if (s.perTarget !== null && now.onTarget && here.filter((c) => c.onTarget).length >= s.perTarget) return "target";
  if (s.cooldown > 0 && mine.some((c) => now.turn - c.turn < s.cooldown)) return "cooldown";
  if (s.ap > now.ap) return "ap";
  return null;
}
