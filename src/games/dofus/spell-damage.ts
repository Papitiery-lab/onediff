import raw from "./data/spell-damage.json";

/** Base damage of one spell, per rank, read from the game data. `status`: ok = read, partial = also scales on something we do not compute, undecoded = only such effects, none = no damage. */
/** el "b" = the caster's best element. */
export type Hit = { kind: "damage" | "steal"; el: "w" | "e" | "a" | "f" | "n" | "b"; min: number; max: number; shape: number; p1: number; p2: number; mask: string; duration: number };
/** A bonus the spell gives (value from min to max) for `duration` turns (-1 = whole fight, 0 = instant); mask "C" = on the caster. */
export type Buff = { stat: "ap" | "mp" | "dmg" | "range" | "power" | "str" | "agi" | "cha" | "int"; min: number; max: number; duration: number; mask: string };
export type RankDamage = { rank: number; ap: number; hits: Hit[]; crit: Hit[]; buffs: Buff[] };
export type SpellDamage = { status: "ok" | "partial" | "undecoded" | "none"; ranks: RankDamage[]; rangeBoost: boolean; diagonal: boolean; freeCell: boolean };

type Row = [string, string, number, number, number, number, number, string, number];
type BuffRow = [Buff["stat"], number, number, number, string];
const STATUS = { ok: "ok", p: "partial", x: "undecoded", u: "none" } as const;
const hit = (r: Row): Hit => ({ kind: r[0] === "s" ? "steal" : "damage", el: r[1] as Hit["el"], min: r[2], max: r[3], shape: r[4], p1: r[5], p2: r[6], mask: r[7], duration: r[8] });

export function damageOf(spellId: number): SpellDamage | null {
  const d = (raw as unknown as Record<string, { s: keyof typeof STATUS; rb?: 1; dg?: 1; fc?: 1; r: [number, number, Row[], Row[], BuffRow[]][] }>)[String(spellId)];
  if (!d) return null;
  return { status: STATUS[d.s], rangeBoost: !!d.rb, diagonal: !!d.dg, freeCell: !!d.fc, ranks: d.r.map(([rank, ap, h, c, b]) => ({ rank, ap, hits: h.map(hit), crit: c.map(hit), buffs: (b ?? []).map(([stat, min, max, duration, mask]) => ({ stat, min, max, duration, mask })) })) };
}

export const range = (h: Hit) => (h.min === h.max ? `${h.min}` : `${h.min}–${h.max}`);
