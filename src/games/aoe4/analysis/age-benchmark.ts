// Compares a player's age-up times to the average of their civilization at their rank,
// from aoe4world's age-up statistics (ranked 1v1, current patches).

export type RankGroup = "bronze" | "silver" | "gold" | "platinum" | "diamond" | "conqueror";

/** One civilization's average age-up times (seconds, null when nobody reached that age). */
export type CivAgeups = { civ: string; games: number; feudal: number | null; castle: number | null; imperial: number | null };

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

export const RANK_GROUP_LABEL: Record<RankGroup, string> = {
  bronze: "Bronze",
  silver: "Argent",
  gold: "Or",
  platinum: "Platine",
  diamond: "Diamant",
  conqueror: "Conquérant",
};

/** Under this many games, an average says little: no comparison. */
export const MIN_GAMES = 200;

export type AgeComparison = { age: "feudal" | "castle" | "imperial"; label: string; mine: number; average: number; diff: number };

/** The player's ages against the reference, for each age both reached. diff < 0: earlier than the average. */
export function compareAges(
  mine: { feudalAt: number | null; castleAt: number | null; imperialAt: number | null },
  ref: CivAgeups | undefined,
): AgeComparison[] {
  if (!ref || ref.games < MIN_GAMES) return [];
  const rows = [
    ["feudal", "Féodal", mine.feudalAt, ref.feudal],
    ["castle", "Château", mine.castleAt, ref.castle],
    ["imperial", "Impérial", mine.imperialAt, ref.imperial],
  ] as const;
  return rows
    .filter(([, , m, a]) => m !== null && a !== null)
    .map(([age, label, m, a]) => ({ age, label, mine: m as number, average: Math.round(a as number), diff: Math.round((m as number) - (a as number)) }));
}
