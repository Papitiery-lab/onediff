import { RANK_TIERS, RANKS, type Rank } from "@/games/aoe4/aoe4world/stats";

type Mode = { rating?: number | null; games_count?: number | null } | null | undefined;
type Account = { modes: Record<string, Mode> } | null;
export type TierChoice = { mode: "rm_solo" | "rm_2v2" | "rm_3v3" | "rm_4v4"; rank: Rank };

export const DEFAULT_CHOICE: TierChoice = { mode: "rm_solo", rank: "platinum" };

const rankAt = (rating: number): Rank => ([...RANK_TIERS].reverse().find((x) => rating >= x.min)?.level.split("_")[0] as Rank | undefined) ?? "bronze";

/**
 * Which tier list the home page shows a signed-in player (Martin, 23/12: Conqueror in team and unranked in solo, he was
 * shown "1v1, Diamond +"). The mode where the player is RANKED this season comes first: solo, else team (the team size
 * they play most). Without any rank, the 1v1 Elo places them; without anything, Platinum and above in 1v1.
 */
export function tierChoice(accounts: Account[]): TierChoice {
  const best = (key: string) => Math.max(0, ...accounts.map((p) => p?.modes[key]?.rating ?? 0));
  const solo = best("rm_solo");
  if (solo) return { mode: "rm_solo", rank: rankAt(solo) };
  const team = best("rm_team");
  if (team) {
    const games = (key: string) => accounts.reduce((n, p) => n + (p?.modes[key]?.games_count ?? 0), 0);
    const sizes = (["rm_2v2", "rm_3v3", "rm_4v4"] as const).map((m) => ({ m, n: games(`${m}_elo`) }));
    const most = sizes.reduce((a, b) => (b.n > a.n ? b : a));
    return { mode: most.m, rank: rankAt(team) };
  }
  const elo = best("rm_1v1_elo");
  return elo ? { mode: "rm_solo", rank: rankAt(elo) } : DEFAULT_CHOICE;
}

/** The league just below, to widen a list that has too few games; null at the bottom. */
export const widerRank = (rank: Rank): Rank | null => RANKS[RANKS.indexOf(rank) - 1] ?? null;
