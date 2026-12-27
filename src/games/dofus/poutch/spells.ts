import spellsData from "../data/spells.json";
import commonData from "../data/common-spells.json";
import { damageOf, type Buff, type Hit, type SpellDamage } from "../spell-damage";
import type { RangeRule } from "./grid";

type Raw = { i: number; c: number; v?: number; n: string; e: string; img: string; ap: number; r: [number, number]; pt: number; cd: number; line: boolean; los: boolean; lvl: number };

export type SimStatus = "simulated" | "partial" | "buff" | "no";
export type SimSpell = {
  id: number;
  name: [string, string];
  img: string;
  ap: number;
  range: RangeRule;
  perTurn: number | null;
  rangeBoost: boolean;
  /** Top-rank hits and critical hits, as read from the data. */
  hits: Hit[];
  crit: Hit[];
  buffs: Buff[];
  variantOf?: number;
  /** Swaps places with the target (known from the spell's text, not read from the data). */
  swap: boolean;
  common: boolean;
  status: SimStatus;
};

/** Spells known to swap places with their target (the data does not carry the effect in a form we read). */
const SWAP = new Set(["11:Assaut"]);

const build = (s: Raw, common: boolean): SimSpell => {
  const d: SpellDamage | null = damageOf(s.i);
  const top = d?.ranks.at(-1);
  const hits = top?.hits ?? [];
  const buffs = (top?.buffs ?? []).filter((b) => b.mask === "C" && b.duration !== 0);
  const instant = (top?.buffs ?? []).filter((b) => b.mask === "C" && b.duration === 0);
  const status: SimStatus = hits.length && d?.status !== "undecoded" ? (d?.status === "partial" ? "partial" : "simulated") : buffs.length || instant.length ? "buff" : "no";
  return {
    id: s.i,
    name: [s.n, s.e],
    img: s.img,
    ap: top?.ap ?? s.ap,
    range: { min: s.r[0], max: s.r[1], line: s.line, sight: s.los },
    perTurn: s.pt > 0 ? s.pt : null,
    rangeBoost: !!d?.rangeBoost,
    hits,
    crit: top?.crit ?? [],
    buffs: [...buffs, ...instant],
    ...(s.v != null ? { variantOf: s.v } : {}),
    swap: SWAP.has(`${s.c}:${s.n}`),
    common,
    status,
  };
};

/** The spells a class can use in the Poutch: its own (variants included), then the spells every class can get. */
export function spellsOf(classId: number): SimSpell[] {
  const own = (spellsData as unknown as Raw[]).filter((s) => s.c === classId).map((s) => build(s, false));
  const common = (commonData as unknown as Raw[]).map((s) => build(s, true));
  return [...own, ...common];
}

export const isUsable = (s: SimSpell) => s.status !== "no";
