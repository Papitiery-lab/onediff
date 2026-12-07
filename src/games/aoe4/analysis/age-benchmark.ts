import { tl, analysisLang, lz } from "@/i18n/analysis-lang";
// Compares a player's game to the players of their civilization at their rank, in the same mode,
// from aoe4world's age-up statistics (undocumented routes behind aoe4world.com/stats/analytics/ageups,
// open to us "within reason": aoe4world on Discord, Dec 2026).

import type { SummaryPlayer } from "@/games/aoe4/aoe4world/types";

export type RankGroup = "bronze" | "silver" | "gold" | "platinum" | "diamond" | "conqueror";

/** One civilization's average age-up times (seconds, null when nobody reached that age). */
export type CivAgeups = {
  civ: string;
  games: number;
  winRate: number | null;
  feudal: number | null;
  castle: number | null;
  imperial: number | null;
  /** The Feudal landmark these games share, when the row is for one landmark. */
  landmark?: number | null;
};

/** A landmark that ages up, from aoe4world's metadata (English names). */
export type AgeupLandmark = { pbgid: number; name: string; civs: string[]; newAge: number };

export type AgeupStats = { civs: CivAgeups[]; byLandmark: CivAgeups[]; landmarks: AgeupLandmark[] };

/** aoe4world's rank groups and their rating floors (its filter echoes gold = 700-999, diamond = 1200-1399). */
const GROUPS: { group: RankGroup; min: number }[] = [
  { group: "bronze", min: 0 },
  { group: "silver", min: 500 },
  { group: "gold", min: 700 },
  { group: "platinum", min: 1000 },
  { group: "diamond", min: 1200 },
  { group: "conqueror", min: 1400 },
];

export function rankGroup(rating: number | null | undefined): RankGroup | null {
  if (!rating || rating <= 0) return null;
  return GROUPS.findLast((g) => rating >= g.min)!.group;
}

export const RANK_GROUP_LABEL: Record<RankGroup, string> = lz(() => ({
  bronze: "Bronze",
  silver: tl("Argent", "Silver"),
  gold: tl("Or", "Gold"),
  platinum: tl("Platine", "Platinum"),
  diamond: tl("Diamant", "Diamond"),
  conqueror: tl("Conquérant", "Conqueror"),
}));

export const RANK_GROUP_LABEL_EN: Record<RankGroup, string> = {
  bronze: "Bronze",
  silver: "Silver",
  gold: "Gold",
  platinum: "Platinum",
  diamond: "Diamond",
  conqueror: "Conqueror",
};

export type AgeupKind = "rm_solo" | "rm_2v2" | "rm_3v3" | "rm_4v4";

/**
 * The statistics that match a game's mode: ranked 1v1 compares to 1v1, a ranked 3v3 to 3v3.
 * Quick matches have no statistics of their own: they use the ranked mode with the same team size.
 */
export function ageupKind(leaderboard: string | null | undefined, teamSize = 1): AgeupKind {
  const m = String(leaderboard ?? "").match(/(\d)v\1/);
  const size = m ? Number(m[1]) : teamSize;
  return size >= 2 && size <= 4 ? (`rm_${size}v${size}` as AgeupKind) : "rm_solo";
}

/** Under this many games, an average says little: no comparison. */
export const MIN_GAMES = 200;

export type AgeKey = "feudal" | "castle" | "imperial";
export type AgeComparison = { age: AgeKey; mine: number; average: number; diff: number };

/** The player's ages against the reference, for each age both reached. diff < 0: earlier than the average. */
export function compareAges(
  mine: { feudalAt: number | null; castleAt: number | null; imperialAt: number | null },
  ref: CivAgeups | undefined,
): AgeComparison[] {
  if (!ref || ref.games < MIN_GAMES) return [];
  const rows = [
    ["feudal", mine.feudalAt, ref.feudal],
    ["castle", mine.castleAt, ref.castle],
    ["imperial", mine.imperialAt, ref.imperial],
  ] as const;
  return rows
    .filter(([, m, a]) => m !== null && a !== null)
    .map(([age, m, a]) => ({ age, mine: m as number, average: Math.round(a as number), diff: Math.round((m as number) - (a as number)) }));
}

/** The landmark the player built to reach Feudal (the first one, for civilizations that build both). */
export function feudalLandmark(player: SummaryPlayer, landmarks: AgeupLandmark[]): AgeupLandmark | null {
  const feudal = new Map(landmarks.filter((l) => l.newAge === 2).map((l) => [l.pbgid, l]));
  let best: { at: number; l: AgeupLandmark } | null = null;
  for (const b of player.buildOrder) {
    const l = feudal.get(Number((b as { pbgid?: number }).pbgid));
    if (!l) continue;
    const at = Math.min(...[...b.constructed, ...b.finished].filter((t) => t > 0), Infinity);
    if (at < (best?.at ?? Infinity)) best = { at, l };
  }
  return best?.l ?? null;
}

/**
 * The reference row: players of the same civilization who went up with the same landmark,
 * when there are enough of them, else the whole civilization.
 */
export function referenceRow(stats: AgeupStats, civ: string, landmark: AgeupLandmark | null): CivAgeups | undefined {
  const same = landmark ? stats.byLandmark.find((r) => r.civ === civ && r.landmark === landmark.pbgid) : undefined;
  if (same && same.games >= MIN_GAMES) return same;
  return stats.civs.find((r) => r.civ === civ);
}

/** Wins and losses of the players who reached an age around a time (aoe4world groups them by 5 s). */
export type TimingBucket = { age: "age2" | "age3" | "age4"; at: number; wins: number; losses: number };

export type TimingBand = { from: number; to: number; games: number; winRate: number };
export type TimingReading = { age: AgeKey; mine: number; band: TimingBand | null; best: TimingBand; overall: number };

const AGE_LABEL: Record<AgeKey, TimingBucket["age"]> = { feudal: "age2", castle: "age3", imperial: "age4" };
/** Width of a band: 30 s for Feudal, a minute for Castle and Imperial, where times spread more. */
const BAND: Record<AgeKey, number> = { feudal: 30, castle: 60, imperial: 60 };
/** A band needs this many games for its win rate to mean something. */
export const MIN_BAND_GAMES = 150;

/**
 * Win rate by age-up time, in bands, for the player's time and for the best band.
 * The best band is the one with the highest win rate among bands with enough games;
 * null when the data is too thin.
 */
export function timingReading(buckets: TimingBucket[], age: AgeKey, mine: number | null): TimingReading | null {
  if (mine === null) return null;
  const width = BAND[age];
  const bands = new Map<number, { wins: number; losses: number }>();
  for (const b of buckets) {
    if (b.age !== AGE_LABEL[age]) continue;
    const from = Math.floor(b.at / width) * width;
    const x = bands.get(from) ?? { wins: 0, losses: 0 };
    x.wins += b.wins;
    x.losses += b.losses;
    bands.set(from, x);
  }
  const all = [...bands.entries()].map(([from, x]) => ({ from, to: from + width, games: x.wins + x.losses, winRate: (x.wins / Math.max(1, x.wins + x.losses)) * 100 }));
  const solid = all.filter((b) => b.games >= MIN_BAND_GAMES);
  if (solid.length < 3) return null;
  const totalGames = all.reduce((s, b) => s + b.games, 0);
  const overall = all.reduce((s, b) => s + (b.winRate * b.games) / 100, 0) / totalGames * 100;
  const best = solid.reduce((a, b) => (b.winRate > a.winRate ? b : a));
  const band = solid.find((b) => mine >= b.from && mine < b.to) ?? null;
  return { age, mine, band, best: { ...best, winRate: Math.round(best.winRate) }, overall: Math.round(overall) };
}

export type CivMatchup = { opponent: string; games: number; winRate: number };

/** Under this many games, a matchup win rate says little. */
export const MIN_MATCHUP_GAMES = 80;

/** The win rate of the player's civilization against each opposing civilization, at their rank. */
export function matchupReadings(rows: CivMatchup[], opponents: string[]): CivMatchup[] {
  const seen = new Set<string>();
  return opponents
    .filter((c) => !seen.has(c) && seen.add(c))
    .map((c) => rows.find((r) => r.opponent === c))
    .filter((r): r is CivMatchup => Boolean(r && r.games >= MIN_MATCHUP_GAMES))
    .map((r) => ({ ...r, winRate: Math.round(r.winRate) }));
}
