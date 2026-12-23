import { RANK_TIERS, RANKS, type Rank } from "@/games/aoe4/aoe4world/stats";

type Mode = { rating?: number | null; games_count?: number | null } | null | undefined;
type Account = { modes: Record<string, Mode> } | null;
export type TierChoice = { mode: "rm_solo"; rank: Rank };

export const DEFAULT_CHOICE: TierChoice = { mode: "rm_solo", rank: "platinum" };

const rankAt = (rating: number): Rank => ([...RANK_TIERS].reverse().find((x) => rating >= x.min)?.level.split("_")[0] as Rank | undefined) ?? "bronze";

/**
 * Which tier list the home page shows a signed-in player. Martin's rule (23/12): the figures always come from ranked 1v1;
 * only the league follows the player, from their solo rank, or from their team rank when they have no ranked solo game
 * (Conqueror in team and unranked in solo, he was shown "Diamond +"). Without any rank the 1v1 Elo places them; without
 * anything, Platinum and above.
 */
export function tierChoice(accounts: Account[]): TierChoice {
  const best = (key: string) => Math.max(0, ...accounts.map((p) => p?.modes[key]?.rating ?? 0));
  const rating = best("rm_solo") || best("rm_team") || best("rm_1v1_elo");
  return rating ? { mode: "rm_solo", rank: rankAt(rating) } : DEFAULT_CHOICE;
}

/** The league just below, to widen a list that has too few games; null at the bottom. */
export const widerRank = (rank: Rank): Rank | null => RANKS[RANKS.indexOf(rank) - 1] ?? null;
