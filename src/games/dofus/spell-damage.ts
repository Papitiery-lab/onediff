import raw from "./data/spell-damage.json";

/** Base damage of one spell, per rank, read from the game data. `status`: ok = read, partial = also scales on something we do not compute, undecoded = only such effects, none = no damage. */
export type Hit = { kind: "damage" | "steal"; el: "w" | "e" | "a" | "f" | "n"; min: number; max: number; shape: number; p1: number; p2: number; mask: string; duration: number };
export type RankDamage = { rank: number; ap: number; hits: Hit[]; crit: Hit[] };
export type SpellDamage = { status: "ok" | "partial" | "undecoded" | "none"; ranks: RankDamage[] };

type Row = [string, string, number, number, number, number, number, string, number];
const STATUS = { ok: "ok", p: "partial", x: "undecoded", u: "none" } as const;
const hit = (r: Row): Hit => ({ kind: r[0] === "s" ? "steal" : "damage", el: r[1] as Hit["el"], min: r[2], max: r[3], shape: r[4], p1: r[5], p2: r[6], mask: r[7], duration: r[8] });

export function damageOf(spellId: number): SpellDamage | null {
  const d = (raw as unknown as Record<string, { s: keyof typeof STATUS; r: [number, number, Row[], Row[]][] }>)[String(spellId)];
  if (!d) return null;
  return { status: STATUS[d.s], ranks: d.r.map(([rank, ap, h, c]) => ({ rank, ap, hits: h.map(hit), crit: c.map(hit) })) };
}

export const range = (h: Hit) => (h.min === h.max ? `${h.min}` : `${h.min}–${h.max}`);
