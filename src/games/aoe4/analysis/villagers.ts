import type { SummaryPlayer } from "@/games/aoe4/aoe4world/types";
import { itemKey } from "./game";

/**
 * Villager production over time, for the villager strip of the game analysis.
 *
 * A town center trains one villager about every 20 s. The missing villagers are the
 * largest shortfall against one town center that never stops, at any moment of the
 * game (the same reading as "~46 villagers lost at 18:37"): a second town center can
 * make up for it, slow or interrupted production adds to it. Each stretch without a
 * new villager longer than STOP_SECONDS is drawn as a stop. Production is followed up
 * to the last villager trained, or the 100th: after that the player chose to stop
 * (full eco, population), which is not a mistake.
 */

export const VILLAGER_SECONDS = 20;
export const STOP_SECONDS = 35;
/** Past this many villagers, stopping production is a choice. */
export const VILLAGER_TARGET = 100;
/** About this many cells on the strip, whatever the game length. */
const TARGET_CELLS = 60;

export type VillagerStop = { from: number; to: number };
export type CellState = "on" | "off" | "after";

export type VillagerTimeline = {
  /** Villagers trained during the game (starting ones left out). */
  trained: number;
  /** Time of the last villager trained, 0 when none. */
  horizon: number;
  stops: VillagerStop[];
  longest: VillagerStop | null;
  /** Largest shortfall against one town center that never stops, and when it happened. */
  missing: number;
  missingAt: number | null;
  cellSeconds: number;
  cells: CellState[];
};

export function villagerTimes(p: SummaryPlayer): number[] {
  return p.buildOrder
    .filter((b) => b.type === "Unit" && /^(mounted_)?villager$/.test(itemKey(b.icon)))
    .flatMap((b) => b.finished)
    .filter((t) => t > 0)
    .sort((a, b) => a - b);
}

export function villagerTimeline(p: SummaryPlayer, duration: number): VillagerTimeline {
  const times = villagerTimes(p);
  const horizon = times.at(-1) ?? 0;
  const counted = times.slice(0, VILLAGER_TARGET);
  const stops: VillagerStop[] = [];
  let prev = 0;
  let missing = 0;
  let missingAt: number | null = null;
  counted.forEach((t, i) => {
    if (t - prev > STOP_SECONDS) stops.push({ from: prev, to: t });
    // Just before this villager: i trained so far, floor(t / 20) expected.
    const short = Math.floor(t / VILLAGER_SECONDS) - i;
    if (short > missing) {
      missing = short;
      missingAt = t;
    }
    prev = t;
  });
  // One villager behind is noise (first villager, a queue started a few seconds late).
  if (missing < 2) {
    missing = 0;
    missingAt = null;
  }
  const longest = stops.reduce<VillagerStop | null>((a, s) => (!a || s.to - s.from > a.to - a.from ? s : a), null);

  const length = Math.max(duration, horizon, 1);
  const cellSeconds = Math.max(VILLAGER_SECONDS, Math.ceil(length / TARGET_CELLS));
  const cells: CellState[] = Array.from({ length: Math.ceil(length / cellSeconds) }, (_, i) => {
    const mid = (i + 0.5) * cellSeconds;
    if (mid > horizon) return "after";
    return stops.some((s) => mid >= s.from && mid < s.to) ? "off" : "on";
  });

  return {
    trained: times.length,
    horizon,
    stops,
    longest,
    missing,
    missingAt,
    cellSeconds,
    cells,
  };
}
