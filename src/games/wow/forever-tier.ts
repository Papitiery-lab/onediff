import type { ForeverRank } from "@/games/wow/forever-logs";

export type TierRow = { cls: string; spec: string; median: number; n: number; pct: number; tier: "S" | "A" | "B" | "C" };
export type SpecParses = { cls: string; spec: string; ranks: ForeverRank[] | null };
export const MIN_PARSES = 5;

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/**
 * Tier list of one boss from the best parses of each spec: the median of its top parses, as a share of the best spec's median
 * (S from 95 %, A from 85 %, B from 70 %, C below). Specs with fewer than MIN_PARSES parses are left out, not guessed. It ranks what the
 * best players of each spec achieve, so it favours specs that are played a lot at the top. Pure.
 */
export function tierList(specs: SpecParses[]): TierRow[] {
  const rows = specs.flatMap((s) => (s.ranks && s.ranks.length >= MIN_PARSES ? [{ cls: s.cls, spec: s.spec, median: median(s.ranks.map((r) => r.amount)), n: s.ranks.length }] : []));
  if (rows.length === 0) return [];
  const best = Math.max(...rows.map((r) => r.median));
  return rows
    .map((r) => {
      const pct = best > 0 ? r.median / best : 0;
      return { ...r, pct, tier: (pct >= 0.95 ? "S" : pct >= 0.85 ? "A" : pct >= 0.7 ? "B" : "C") as TierRow["tier"] };
    })
    .sort((a, b) => b.median - a.median);
}
