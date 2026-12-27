import raw from "./data/spell-damage.json";

/** b = the caster's best element, z = the worst one. */
export type HitElement = "w" | "e" | "a" | "f" | "n" | "b" | "z";
/** One damage line. `shape` is the zone's letter code (80 = "P", one cell). */
export type Hit = { kind: "damage" | "steal"; el: HitElement; min: number; max: number; shape: number; p1: number; p2: number; /** 10% less per cell away from the aimed one, at most this many times (known for weapons). */ steps?: number };
/** A bonus on the caster for `duration` turns (-1 = whole fight). */
export type Buff = { stat: "ap" | "mp" | "dmg" | "range" | "power" | "str" | "agi" | "cha" | "int"; min: number; max: number; duration: number };
export type RankDamage = { rank: number; ap: number; hits: Hit[]; crit: Hit[]; buffs: Buff[] };
/**
 * ok: every damage line read. partial: the numbers are right, but the spell can deal more under a condition.
 * random: one of the lines, at random (never their sum). undecoded: damage we cannot state. none: no damage.
 */
export type DamageStatus = "ok" | "partial" | "random" | "undecoded" | "none";
export type SpellDamage = {
  status: DamageStatus;
  ranks: RankDamage[];
  rangeBoost: boolean;
  freeCell: boolean;
  perTarget: number | null;
  maxStack: number | null;
  firstTurn: number;
  /** Has bonuses that depend on something, so their value is not given. */
  unsureBuffs: boolean;
};

type Row = ["d" | "s", HitElement, number, number, number, number, number];
type BuffRow = [Buff["stat"], number, number, number];
type Entry = { s: "ok" | "p" | "r" | "x" | "u"; bu?: 1; rb?: 1; fc?: 1; pg?: number; ms?: number; ic?: number; r: [number, number, Row[], Row[], BuffRow[]][] };
const STATUS = { ok: "ok", p: "partial", r: "random", x: "undecoded", u: "none" } as const;
const DATA = raw as unknown as Record<string, Entry>;
const hit = (r: Row): Hit => ({ kind: r[0] === "s" ? "steal" : "damage", el: r[1], min: r[2], max: r[3], shape: r[4], p1: r[5], p2: r[6] });

export function damageOf(spellId: number): SpellDamage | null {
  const d = DATA[String(spellId)];
  if (!d) return null;
  return {
    status: STATUS[d.s],
    rangeBoost: !!d.rb,
    freeCell: !!d.fc,
    perTarget: d.pg ?? null,
    maxStack: d.ms ?? null,
    firstTurn: d.ic ?? 0,
    unsureBuffs: !!d.bu,
    ranks: d.r.map(([rank, ap, h, c, b]) => ({ rank, ap, hits: h.map(hit), crit: c.map(hit), buffs: b.map(([stat, min, max, duration]) => ({ stat, min, max, duration })) })),
  };
}

export const range = (h: Hit) => (h.min === h.max ? `${h.min}` : `${h.min}–${h.max}`);
