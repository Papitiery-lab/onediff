import spellsData from "../data/spells.json";
import commonData from "../data/common-spells.json";
import { damageOf, type Buff, type Hit } from "../spell-damage";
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
