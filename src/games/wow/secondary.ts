type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => (v && typeof v === "object" && !Array.isArray(v) ? (v as Obj) : {});
const pos = (v: unknown): number | undefined => (typeof v === "number" && Number.isFinite(v) && v > 0 ? v : undefined);

export const SECONDARY = ["crit", "haste", "mastery", "versatility"] as const;
export type SecondaryKey = (typeof SECONDARY)[number];
export type SecondaryStat = { key: SecondaryKey; /** Points on the gear. */ rating: number; /** What the game shows, in %. */ pct: number };
export type SecondaryAvg = SecondaryStat & { /** Share of the players for whom it is the highest one. */ first: number };

/** The points of a rated stat. Blizzard replaced `rating` with `rating_normalized` (https://us.forums.blizzard.com/en/blizzard/t/54409); the old one is a fallback. Pure. */
export const ratingOf = (v: unknown): number | undefined => pos(obj(v).rating_normalized) ?? pos(obj(v).rating);

/** The four secondary stats of a character (Blizzard "statistics" JSON). Null when one can't be read: a partial order would mislead. Pure. */
export function toSecondary(raw: unknown): SecondaryStat[] | null {
  const s = obj(raw);
  const crit = ratingOf(s.spell_crit) ? s.spell_crit : s.melee_crit;
  const rated = (key: SecondaryKey, v: unknown) => ({ key, rating: ratingOf(v), pct: pos(obj(v).value) ?? 0 });
  const all = [rated("crit", crit), rated("haste", s.melee_haste), rated("mastery", s.mastery), { key: "versatility" as const, rating: typeof s.versatility === "number" ? s.versatility : undefined, pct: pos(s.versatility_damage_done_bonus) ?? 0 }];
  // A stat can really be at zero points; it is unreadable only when its block is missing.
  const known = [obj(crit).value, obj(s.melee_haste).value, obj(s.mastery).value, s.versatility].every((x) => typeof x === "number");
  if (!known || !all.some((x) => x.rating)) return null;
  return all.map((x) => ({ ...x, rating: x.rating ?? 0 }));
}

/** The average of the players' secondary stats, the most stacked first. Empty under three players. Pure. */
export function averageSecondary(players: SecondaryStat[][]): SecondaryAvg[] {
  const n = players.length;
  if (n < 3) return [];
  const get = (p: SecondaryStat[], key: SecondaryKey) => p.find((x) => x.key === key) ?? { key, rating: 0, pct: 0 };
  return SECONDARY.map((key) => ({
    key,
    rating: Math.round(players.reduce((a, p) => a + get(p, key).rating, 0) / n),
    pct: Math.round((players.reduce((a, p) => a + get(p, key).pct, 0) / n) * 10) / 10,
    first: players.filter((p) => p.every((x) => x.key === key || x.rating < get(p, key).rating)).length / n,
  })).sort((a, b) => b.rating - a.rating);
}
