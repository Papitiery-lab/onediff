import { speciesByName, speciesLoose } from "./dex";
import type { Meta } from "./stats/smogon";

/**
 * Pokémon that go well together, for "build around…": for each Pokémon, the ones most often on the same team, with
 * how often (percent of its teams). From the ladder's "Teammates" tables, completed by the reference teams when the
 * statistics are missing. Also the most played Pokémon, to suggest a start.
 */
export type Partners = { mates: Record<string, [string, number][]>; top: string[] };

export function buildPartners(meta: Meta | null, teams: string[][]): Partners {
  const mates: Record<string, [string, number][]> = {};
  for (const m of meta?.mons ?? []) {
    const id = speciesByName(m.name)?.id;
    if (!id) continue;
    mates[id] = m.teammates
      .map(([n, pct]) => [speciesByName(n)?.id ?? "", pct] as [string, number])
      .filter(([x, pct]) => x && x !== id && pct > 0)
      .slice(0, 12);
  }
  // Reference teams: how often each pair is seen, for the Pokémon the statistics leave out.
  const seen = new Map<string, number>();
  const pairs = new Map<string, Map<string, number>>();
  for (const team of teams) {
    const ids = [...new Set(team.map((n) => speciesLoose(n)?.id).filter((x): x is string => !!x))];
    for (const a of ids) {
      seen.set(a, (seen.get(a) ?? 0) + 1);
      const row = pairs.get(a) ?? new Map<string, number>();
      for (const b of ids) if (b !== a) row.set(b, (row.get(b) ?? 0) + 1);
      pairs.set(a, row);
    }
  }
  for (const [a, row] of pairs) {
    if (mates[a]?.length) continue;
    const n = seen.get(a) ?? 1;
    mates[a] = [...row].map(([b, c]) => [b, Math.round((1000 * c) / n) / 10] as [string, number]).sort((x, y) => y[1] - x[1]).slice(0, 12);
  }
  const top = meta?.mons.length
    ? meta.mons.slice(0, 12).map((m) => speciesByName(m.name)?.id).filter((x): x is string => !!x)
    : [...seen].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([id]) => id);
  return { mates, top };
}

/** The best additions to a team: the Pokémon its members are most often seen with, not already in it. */
export function suggestFor(team: string[], p: Partners, n = 8): { id: string; score: number; with: string[] }[] {
  if (!team.length) return p.top.slice(0, n).map((id) => ({ id, score: 0, with: [] }));
  const score = new Map<string, { score: number; with: string[] }>();
  for (const member of team) {
    for (const [id, pct] of p.mates[member] ?? []) {
      if (team.includes(id)) continue;
      const cur = score.get(id) ?? { score: 0, with: [] };
      score.set(id, { score: cur.score + pct, with: [...cur.with, member] });
    }
  }
  return [...score].map(([id, v]) => ({ id, ...v })).sort((a, b) => b.score - a.score).slice(0, n);
}
