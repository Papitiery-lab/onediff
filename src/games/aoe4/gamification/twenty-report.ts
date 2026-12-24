import type { AccountGame } from "@/games/aoe4/aoe4world/accounts";
import type { GameFacts } from "@/games/aoe4/analysis/aoe4";
import type { FactsById } from "@/games/aoe4/coach/coach";

/**
 * « Tes 20 dernières parties » (Martin, 18/12, idea from Age Up Coach's progress report): what your wins have that
 * your losses don't, and where you win (civilization × game length). Pure: read from what Ma progression already loads.
 */
export const REPORT_GAMES = 20;

export type LengthBucket = "short" | "mid" | "long";
/** Under 20:00, 20:00 to 35:00, over 35:00. */
export function lengthBucket(seconds: number): LengthBucket {
  return seconds < 20 * 60 ? "short" : seconds <= 35 * 60 ? "mid" : "long";
}

export type Record2 = { wins: number; losses: number };
export type CivRow = { civ: string; total: Record2; byLength: Record<LengthBucket, Record2> };

export type MetricKey = "feudal" | "bank" | "vLost" | "pressure" | "idle" | "spent";
export type WinningHabit = { key: MetricKey; wins: number; losses: number; unit: "time" | "count" | "%" };

export type TwentyReport = {
  games: number;
  wins: number;
  losses: number;
  /** Mean 1DIFF rating of the 10 newest games and of the 10 before (null without enough). */
  rating: { recent: number | null; before: number | null };
  habits: WinningHabit[];
  civs: CivRow[];
};

type Metric = { key: MetricKey; unit: WinningHabit["unit"]; better: "lower" | "higher"; read: (f: GameFacts) => number | null | undefined };
const METRICS: Metric[] = [
  { key: "feudal", unit: "time", better: "lower", read: (f) => f.feudalAt },
  { key: "bank", unit: "count", better: "lower", read: (f) => (f.averageBank === null ? null : Math.round(f.averageBank)) },
  { key: "vLost", unit: "count", better: "lower", read: (f) => f.extra?.vLost },
  { key: "pressure", unit: "count", better: "higher", read: (f) => f.extra?.pressure },
  { key: "idle", unit: "%", better: "lower", read: (f) => f.extra?.idle },
  { key: "spent", unit: "%", better: "higher", read: (f) => f.extra?.spent },
];

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const mean = (xs: number[]) => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null);
const empty = (): Record2 => ({ wins: 0, losses: 0 });

/** At least this many wins and losses with the measure before comparing them. */
const MIN_SIDE = 3;
/** The medians must differ by at least 10 % of the larger one. */
const MIN_GAP = 0.1;

export function twentyReport(games: AccountGame[], facts: FactsById): TwentyReport {
  const list = games.slice(0, REPORT_GAMES).filter((g) => g.me?.result === "win" || g.me?.result === "loss");
  const won = (g: AccountGame) => g.me?.result === "win";

  const habits: (WinningHabit & { gap: number })[] = [];
  for (const m of METRICS) {
    const side = (w: boolean) =>
      list
        .filter((g) => won(g) === w)
        .map((g) => facts.get(g.game.game_id))
        .map((f) => (f ? m.read(f) : null))
        .filter((v): v is number => typeof v === "number" && Number.isFinite(v));
    const ws = side(true);
    const ls = side(false);
    if (ws.length < MIN_SIDE || ls.length < MIN_SIDE) continue;
    const mw = median(ws);
    const ml = median(ls);
    const better = m.better === "lower" ? mw < ml : mw > ml;
    const gap = Math.abs(mw - ml) / Math.max(Math.abs(mw), Math.abs(ml), 1);
    if (better && gap >= MIN_GAP) habits.push({ key: m.key, unit: m.unit, wins: Math.round(mw), losses: Math.round(ml), gap });
  }
  habits.sort((a, b) => b.gap - a.gap);

  const rows = new Map<string, CivRow>();
  for (const g of list) {
    const civ = g.me?.civilization;
    if (!civ) continue;
    const row = rows.get(civ) ?? { civ, total: empty(), byLength: { short: empty(), mid: empty(), long: empty() } };
    const key = won(g) ? "wins" : "losses";
    row.total[key]++;
    row.byLength[lengthBucket(g.game.duration)][key]++;
    rows.set(civ, row);
  }

  const ratings = list.map((g) => facts.get(g.game.game_id)?.extra?.rating ?? null);
  const rated = (xs: (number | null)[]) => xs.filter((x): x is number => x !== null);
  const recent = rated(ratings.slice(0, 10));
  const before = rated(ratings.slice(10));
  return {
    games: list.length,
    wins: list.filter(won).length,
    losses: list.filter((g) => !won(g)).length,
    rating: { recent: recent.length >= 3 ? mean(recent) : null, before: before.length >= 3 ? mean(before) : null },
    habits: habits.slice(0, 3).map(({ gap: _gap, ...h }) => h),
    civs: [...rows.values()].sort((a, b) => b.total.wins + b.total.losses - (a.total.wins + a.total.losses)).slice(0, 5),
  };
}
