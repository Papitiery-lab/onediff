// Modes, Elo brackets and tier list rules for the aoe4world stats pages.

import type { CivStat } from "./types";

export type StatsMode = { id: string; label: string; labelEn: string; ranked: boolean };

export const STATS_MODES: StatsMode[] = [
  { id: "rm_solo", label: "Classé 1v1", labelEn: "Ranked 1v1", ranked: true },
  { id: "rm_2v2", label: "Classé 2v2", labelEn: "Ranked 2v2", ranked: true },
  { id: "rm_3v3", label: "Classé 3v3", labelEn: "Ranked 3v3", ranked: true },
  { id: "rm_4v4", label: "Classé 4v4", labelEn: "Ranked 4v4", ranked: true },
  { id: "qm_1v1", label: "Rapide 1v1", labelEn: "Quick Match 1v1", ranked: false },
  { id: "qm_2v2", label: "Rapide 2v2", labelEn: "Quick Match 2v2", ranked: false },
  { id: "qm_3v3", label: "Rapide 3v3", labelEn: "Quick Match 3v3", ranked: false },
  { id: "qm_4v4", label: "Rapide 4v4", labelEn: "Quick Match 4v4", ranked: false },
];

export const LEADERBOARD_MODES = [
  { id: "rm_solo", label: "Classé 1v1", labelEn: "Ranked 1v1" },
  { id: "rm_team", label: "Classé équipe", labelEn: "Ranked team" },
  { id: "qm_1v1", label: "Rapide 1v1", labelEn: "Quick Match 1v1" },
  { id: "qm_2v2", label: "Rapide 2v2", labelEn: "Quick Match 2v2" },
  { id: "qm_3v3", label: "Rapide 3v3", labelEn: "Quick Match 3v3" },
  { id: "qm_4v4", label: "Rapide 4v4", labelEn: "Quick Match 4v4" },
];

/** Elo brackets the API accepts, ranked and quick-match ones differ. */
export const RANKED_BRACKETS = ["<499", "500-699", "700-999", "1000-1199", "1200-1399", ">1400", ">1700"];
export const QUICK_BRACKETS = ["<899", "900-999", "1000-1099", "1100-1199", "1200-1299", "1300-1399", ">1400", ">1600"];

/** Leagues of the ranked ladders, and the rating range aoe4world gives each one (rank_level=gold → 700-999). */
export const RANKS = ["bronze", "silver", "gold", "platinum", "diamond", "conqueror"] as const;
export type Rank = (typeof RANKS)[number];
export const RANK_RATING: Record<Rank, string> = {
  bronze: "<499",
  silver: "500-699",
  gold: "700-999",
  platinum: "1000-1199",
  diamond: "1200-1399",
  conqueror: ">1400",
};
const isRank = (v?: string): v is Rank => !!v && (RANKS as readonly string[]).includes(v);

/**
 * Level filter of a stats page. Ranked modes filter by league (`?rang=gold`, older `?elo=700-999`
 * links still work); quick match has no leagues and keeps its Elo brackets (`?elo=`).
 * `rating` is what the aoe4world stats endpoints take.
 */
export function levelFilter(mode: string, sp: { rang?: string; elo?: string }) {
  if (mode.startsWith("qm_")) {
    const value = sp.elo && QUICK_BRACKETS.includes(sp.elo) ? sp.elo : undefined;
    return { param: "elo" as const, value, rating: value, ranks: false as const, options: QUICK_BRACKETS };
  }
  const fromElo = (Object.keys(RANK_RATING) as Rank[]).find((r) => RANK_RATING[r] === sp.elo) ?? (sp.elo === ">1700" ? "conqueror" : undefined);
  const value: Rank | undefined = isRank(sp.rang) ? sp.rang : fromElo;
  return { param: "rang" as const, value, rating: value ? RANK_RATING[value] : undefined, ranks: true as const, options: [...RANKS] as string[] };
}

export const bracketsFor = (mode: string) => (mode.startsWith("qm_") ? QUICK_BRACKETS : RANKED_BRACKETS);
export const bracketLabel = (b: string, lang: "fr" | "en" = "fr") =>
  lang === "en"
    ? b.replace("<", "under ").replace(">", "over ").replace("-", "–")
    : b.replace("<", "moins de ").replace(">", "plus de ").replace("-", "–");

/** Mode filter label in the page language. */
export const modeOptionLabel = (m: { label: string; labelEn: string }, lang: "fr" | "en" = "fr") =>
  lang === "en" ? m.labelEn : m.label;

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
const LEVELS_EN: Record<string, string> = {
  bronze: "Bronze",
  silver: "Silver",
  gold: "Gold",
  platinum: "Platinum",
  diamond: "Diamond",
  conqueror: "Conqueror",
};
const ROMAN = ["", "I", "II", "III", "IV", "V"];

/** "conqueror_3" → "Conquérant III" (or "Conqueror III"). */
export function rankLevelLabel(level?: string | null, lang: "fr" | "en" = "fr"): string | null {
  if (!level) return null;
  const [name, n] = level.split("_");
  const base = (lang === "en" ? LEVELS_EN : LEVELS)[name] ?? name;
  return n ? `${base} ${ROMAN[Number(n)] ?? n}` : base;
}

/**
 * Rank point thresholds of the ranked ladders (official table, checked against the
 * aoe4world leaderboards in December 2026, season 15: same thresholds solo and team).
 */
export const RANK_TIERS: { level: string; min: number }[] = [
  { level: "bronze_1", min: 0 },
  { level: "bronze_2", min: 400 },
  { level: "bronze_3", min: 450 },
  { level: "silver_1", min: 500 },
  { level: "silver_2", min: 600 },
  { level: "silver_3", min: 650 },
  { level: "gold_1", min: 700 },
  { level: "gold_2", min: 800 },
  { level: "gold_3", min: 900 },
  { level: "platinum_1", min: 1000 },
  { level: "platinum_2", min: 1100 },
  { level: "platinum_3", min: 1150 },
  { level: "diamond_1", min: 1200 },
  { level: "diamond_2", min: 1300 },
  { level: "diamond_3", min: 1350 },
  { level: "conqueror_1", min: 1400 },
  { level: "conqueror_2", min: 1500 },
  { level: "conqueror_3", min: 1600 },
];

export type RankProgress = {
  level: string;
  next: { level: string; min: number } | null;
  /** Points still needed for the next division, 0 at the top. */
  missing: number;
  /** Share of the current division done, 0 to 1. */
  progress: number;
};

/** Where a rating stands between its division and the next one. */
export function rankProgress(rating: number): RankProgress {
  const i = RANK_TIERS.findLastIndex((t) => rating >= t.min);
  const cur = RANK_TIERS[Math.max(0, i)];
  const next = RANK_TIERS[i + 1] ?? null;
  if (!next) return { level: cur.level, next: null, missing: 0, progress: 1 };
  return {
    level: cur.level,
    next,
    missing: next.min - rating,
    progress: Math.min(1, Math.max(0, (rating - cur.min) / (next.min - cur.min))),
  };
}
