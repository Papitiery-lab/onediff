import { setAnalysisLang } from "@/i18n/analysis-lang";
import type { GameSummary } from "@/games/aoe4/aoe4world/types";
import { computeFacts } from "@/games/aoe4/analysis/aoe4";
import { impactPoints } from "@/games/aoe4/analysis/mvp";
import { townCenterIdle } from "@/games/aoe4/analysis/missed";
import { HABIT_MIN_GAMES, HABIT_WINDOW, type HabitDef } from "@/core/gamification/habits";
import { expectedVillagers, townCenterEvents, villagerSlots, villagerWork, VILLAGER_TARGET } from "@/games/aoe4/analysis/villagers";

/**
 * Game habits for AoE IV (Martin, 07/12/2026: "j'améliore mes capacités à ne pas avoir de trous dans ma file
 * de prod, mon agression en début de partie, le fait de perdre des villageois, mes build orders").
 * Every habit is read from the aoe4world summary of each game, then averaged over the last games: a badge
 * with tiers (Bronze → Conquérant) when the average reaches the thresholds, and a curve on the Progression page.
 */

export type HabitKey = "production" | "pace" | "safe" | "pressure" | "start";

/** The measures of one analysed game; null when the summary cannot say (too short, no town center data…). */
export type HabitGame = {
  gameId: number;
  account: number;
  /** ISO start time. */
  at: string;
  won: boolean | null;
  /** Share (0 to 100) of the first minutes with a town center not training a villager. */
  idle: number | null;
  /** Villagers trained by 10:00 against what the town centers could have trained, in percent (capped at 100). */
  pace: number | null;
  /** Villagers lost over the whole game. */
  lost: number | null;
  /** Enemy villagers killed or kept from coming out. */
  pressure: number | null;
  /** Feudal Age click, in seconds. */
  feudal: number | null;
};

const PACE_AT = 10 * 60;

/** Measures of one player in one game. */
export function habitGame(summary: GameSummary, profileId: number, meta: { gameId: number; account: number; at: string }): HabitGame | null {
  setAnalysisLang("fr"); // stored and keyed texts stay French; the pages translate them
  const me = summary.players.find((p) => Number(p.profileId) === profileId);
  if (!me) return null;
  const facts = computeFacts(me);
  const idle = townCenterIdle(me, summary.duration);
  let pace: number | null = null;
  if (summary.duration >= PACE_AT + 30) {
    const expected = Math.min(VILLAGER_TARGET, expectedVillagers(me, PACE_AT, townCenterEvents(me)));
    if (expected >= 5) pace = Math.min(100, Math.round((100 * villagerWork(me, PACE_AT, villagerSlots(me))) / expected));
  }
  const impact = impactPoints(summary).find((x) => x.profileId === profileId);
  return {
    ...meta,
    won: me.result === "win" ? true : me.result === "loss" ? false : null,
    idle: idle ? Math.round((100 * idle.idle) / idle.window) : null,
    pace,
    lost: impact ? impact.villagersLost : null,
    pressure: impact ? impact.villagersKilled + impact.villagersDenied : null,
    feudal: facts.feudalAt,
  };
}

/**
 * Thresholds are provisional: set on 52 real games of two accounts (median idle 9 %, pace 94 %, 6 villagers lost,
 * 11 villagers killed or denied, Feudal at 4:26). They move once more players are measured.
 */
export const HABITS: HabitDef<HabitGame, HabitKey>[] = [
  { key: "production", lowerIsBetter: true, tiers: [30, 22, 16, 11, 7, 3], value: (g) => g.idle },
  { key: "pace", lowerIsBetter: false, tiers: [70, 78, 85, 90, 95, 98], value: (g) => g.pace },
  { key: "safe", lowerIsBetter: true, tiers: [20, 14, 9, 6, 3, 1], value: (g) => g.lost },
  { key: "pressure", lowerIsBetter: false, tiers: [2, 5, 9, 15, 24, 38], value: (g) => g.pressure },
  { key: "start", lowerIsBetter: true, tiers: [360, 320, 290, 270, 250, 230], value: (g) => g.feudal },
];

export { HABIT_MIN_GAMES, HABIT_WINDOW };
