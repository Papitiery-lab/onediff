// Modes, Elo brackets and tier list rules for the aoe4world stats pages.

import type { CivStat } from "./types";

export type StatsMode = { id: string; label: string; ranked: boolean };

export const STATS_MODES: StatsMode[] = [
  { id: "rm_solo", label: "Classé 1v1", ranked: true },
  { id: "rm_2v2", label: "Classé 2v2", ranked: true },
  { id: "rm_3v3", label: "Classé 3v3", ranked: true },
  { id: "rm_4v4", label: "Classé 4v4", ranked: true },
  { id: "qm_1v1", label: "Rapide 1v1", ranked: false },
  { id: "qm_2v2", label: "Rapide 2v2", ranked: false },
  { id: "qm_3v3", label: "Rapide 3v3", ranked: false },
  { id: "qm_4v4", label: "Rapide 4v4", ranked: false },
];

export const LEADERBOARD_MODES = [
  { id: "rm_solo", label: "Classé 1v1" },
  { id: "rm_team", label: "Classé équipe" },
  { id: "qm_1v1", label: "Rapide 1v1" },
  { id: "qm_2v2", label: "Rapide 2v2" },
  { id: "qm_3v3", label: "Rapide 3v3" },
  { id: "qm_4v4", label: "Rapide 4v4" },
];

/** Elo brackets the API accepts, ranked and quick-match ones differ. */
export const RANKED_BRACKETS = ["<499", "500-699", "700-999", "1000-1199", "1200-1399", ">1400", ">1700"];
export const QUICK_BRACKETS = ["<899", "900-999", "1000-1099", "1100-1199", "1200-1299", "1300-1399", ">1400", ">1600"];

export const bracketsFor = (mode: string) => (mode.startsWith("qm_") ? QUICK_BRACKETS : RANKED_BRACKETS);
export const bracketLabel = (b: string) => b.replace("<", "moins de ").replace(">", "plus de ").replace("-", "–");

export type Tier = "S" | "A" | "B" | "C" | "D";
export const TIERS: Tier[] = ["S", "A", "B", "C", "D"];

/** Below this many games a win rate is too noisy to rank. */
export const MIN_GAMES = 200;

/**
 * Tier from the win rate. Thresholds are in points around 50 %: a civ at
 * 53 % or more wins clearly more than it loses; under 47 % it clearly struggles.
 */
export function tierOf(winRate: number): Tier {
  if (winRate >= 53) return "S";
  if (winRate >= 51) return "A";
  if (winRate >= 49) return "B";
  if (winRate >= 47) return "C";
  return "D";
}

export function tierList(stats: CivStat[], minGames = MIN_GAMES) {
  const ranked = stats.filter((s) => s.games_count >= minGames).sort((a, b) => b.win_rate - a.win_rate);
  const tiers = new Map<Tier, CivStat[]>(TIERS.map((t) => [t, []]));
  for (const s of ranked) tiers.get(tierOf(s.win_rate))!.push(s);
  return {
    tiers: TIERS.map((t) => ({ tier: t, civs: tiers.get(t)! })),
    tooFew: stats.filter((s) => s.games_count < minGames),
  };
}

const LEVELS: Record<string, string> = {
  bronze: "Bronze",
  silver: "Argent",
  gold: "Or",
  platinum: "Platine",
  diamond: "Diamant",
  conqueror: "Conquérant",
};
const ROMAN = ["", "I", "II", "III", "IV", "V"];

/** "conqueror_3" → "Conquérant III". */
export function rankLevelLabel(level?: string | null): string | null {
  if (!level) return null;
  const [name, n] = level.split("_");
  const base = LEVELS[name] ?? name;
  return n ? `${base} ${ROMAN[Number(n)] ?? n}` : base;
}
