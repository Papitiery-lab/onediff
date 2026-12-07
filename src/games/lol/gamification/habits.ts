import type { HabitDef } from "@/core/gamification/habits";
import type { MatchLine } from "@/games/lol/riot/match";

/**
 * League of Legends habits (Martin, 07/12/2026: "mourir moins, améliorer mon KDA, ma participation aux kills,
 * mon score de vision"), read from the ranked and normal matches of the player. Thresholds are first guesses
 * to adjust on real accounts once the production Riot key is in.
 */
export type LolHabitKey = "deaths" | "kda" | "participation" | "vision";

/** One match as the habits need it (remakes left out before). */
export type LolHabitGame = { at: string; deaths: number; kda: number; participation: number; visionPerMin: number };

export function lolHabitGame(m: MatchLine): LolHabitGame | null {
  if (m.remake || m.minutes < 4) return null;
  return {
    at: new Date(m.date).toISOString(),
    deaths: m.deaths,
    kda: m.kda,
    participation: Math.round(m.killShare * 100),
    visionPerMin: Math.round((m.vision / m.minutes) * 100) / 100,
  };
}

export const LOL_HABITS: HabitDef<LolHabitGame, LolHabitKey>[] = [
  { key: "deaths", lowerIsBetter: true, tiers: [8, 7, 6, 5, 4, 3], value: (g) => g.deaths },
  { key: "kda", lowerIsBetter: false, tiers: [1.8, 2.3, 3, 3.8, 4.6, 5.5], value: (g) => g.kda },
  { key: "participation", lowerIsBetter: false, tiers: [45, 52, 58, 64, 70, 76], value: (g) => g.participation },
  { key: "vision", lowerIsBetter: false, tiers: [0.5, 0.7, 0.9, 1.2, 1.5, 1.9], value: (g) => g.visionPerMin },
];
