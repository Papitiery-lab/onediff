import { bestStep, type LeagueTier } from "@/core/gamification/leagues";
import type { RankEntry } from "@/games/lol/riot/client";

/**
 * League badges for League of Legends (Martin, 07/12/2026: "je passe de Gold à Platine, je gagne des points").
 * LoL has ten leagues, the badge engine six tiers: Iron and Bronze share Bronze, Emerald and Diamond share
 * Diamond, Master and above are Conqueror (levels I to III). The division count inside a shared tier keeps going
 * (Iron IV = 1 … Bronze I = 8), so every promotion pays, from Iron IV to Challenger.
 * Written from the Riot documentation, to check on real accounts once the production key is in.
 */
const TIERS: Record<string, { tier: LeagueTier; offset: number }> = {
  IRON: { tier: "bronze", offset: 0 },
  BRONZE: { tier: "bronze", offset: 4 },
  SILVER: { tier: "silver", offset: 0 },
  GOLD: { tier: "gold", offset: 0 },
  PLATINUM: { tier: "platinum", offset: 0 },
  EMERALD: { tier: "diamond", offset: 0 },
  DIAMOND: { tier: "diamond", offset: 4 },
};
const APEX: Record<string, number> = { MASTER: 1, GRANDMASTER: 2, CHALLENGER: 3 };
const DIVISION: Record<string, number> = { IV: 1, III: 2, II: 3, I: 4 };

export const LOL_LADDERS: Record<string, string> = { RANKED_SOLO_5x5: "solo", RANKED_FLEX_SR: "flex" };

/** Step of one rank entry ("gold-3" for Gold II), null for an unknown tier. */
export function lolLeagueStep(tier: string, division: string): string | null {
  const t = tier.toUpperCase();
  if (APEX[t]) return `conqueror-${APEX[t]}`;
  const base = TIERS[t];
  const d = DIVISION[division.toUpperCase()];
  return base && d ? `${base.tier}-${base.offset + d}` : null;
}

/** Best league of each ladder (solo, flex) over the rank entries of the player's accounts. */
export function lolLeagueSteps(entries: RankEntry[]): Map<string, string> {
  const out = new Map<string, string>();
  for (const [queue, ladder] of Object.entries(LOL_LADDERS)) {
    const step = bestStep(entries.filter((e) => e.queueType === queue).map((e) => lolLeagueStep(e.tier, e.rank)));
    if (step) out.set(`league:${ladder}`, step);
  }
  return out;
}
