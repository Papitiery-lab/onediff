import { bestStep, LEAGUE_TIERS, type LeagueTier } from "@/core/gamification/leagues";
import type { Player, SeasonStats } from "@/games/aoe4/aoe4world/types";

/**
 * League badges for AoE IV (Martin, 07/12/2026): one per ranked ladder, holding the best league ever reached
 * on any of the player's accounts, this season or in a past one. Reaching a new league (Platine → Diamant) or a
 * new division pays 1Coins once, like any badge tier; going back down takes nothing away.
 */
export const AOE4_LADDERS = ["rm_solo", "rm_team"] as const;
export type Aoe4Ladder = (typeof AOE4_LADDERS)[number];

/** Step of an aoe4world rank level: "platinum_2" → "platinum-2"; null when unranked. */
export function aoe4LeagueStep(level?: string | null): string | null {
  if (!level) return null;
  const [league, n] = level.split("_");
  if (!(LEAGUE_TIERS as readonly string[]).includes(league)) return null;
  return `${league as LeagueTier}-${Math.max(1, Number(n) || 1)}`;
}

/** Best step of a ladder over some accounts: the current rank and the final rank of every past season. */
export function ladderPeak(players: (Player | null)[], ladder: Aoe4Ladder): string | null {
  const steps: (string | null)[] = [];
  for (const p of players) {
    const m = p?.modes[ladder];
    steps.push(aoe4LeagueStep(m?.rank_level));
    for (const s of (m?.previous_seasons ?? []) as SeasonStats[]) steps.push(aoe4LeagueStep(s.rank_level));
  }
  return bestStep(steps);
}

/** Every ladder's best league, for the badge snapshot (only ladders ever ranked). */
export function leagueSteps(players: (Player | null)[]): Map<string, string> {
  const out = new Map<string, string>();
  for (const ladder of AOE4_LADDERS) {
    const step = ladderPeak(players, ladder);
    if (step) out.set(`league:${ladder}`, step);
  }
  return out;
}
