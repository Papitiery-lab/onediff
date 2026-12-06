import type { SummaryPlayer } from "@/games/aoe4/aoe4world/types";
import { itemKey } from "./game";

/**
 * Villager production over time, for the villager strip of the game analysis.
 *
 * A town center trains one villager about every 20 s. The missing villagers are the
 * largest shortfall against the player's own town centers never stopping, at any
 * moment of the game (the same reading as "~46 villagers lost at 18:37"): a second
 * town center raises what is expected from the moment it is up, and a lost one lowers
 * it. Each stretch without a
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
  /** Largest shortfall against the player's town centers never stopping, and when it happened. */
  missing: number;
  missingAt: number | null;
  cellSeconds: number;
  cells: CellState[];
};

const TOWN_CENTER = /^town_cent(er|re)(_capitol)?$|^capital_town_center$/;

/** Town centers standing over time: +1 when one is finished, −1 when one falls. The capital stands from 0. */
export function townCenterEvents(p: SummaryPlayer): { at: number; delta: 1 | -1 }[] {
  // The capital stands from the start (some summaries date it a few seconds in, or list it twice).
  const out: { at: number; delta: 1 | -1 }[] = [{ at: 0, delta: 1 }];
  for (const b of p.buildOrder) {
    if (b.type !== "Building" || !TOWN_CENTER.test(itemKey(b.icon))) continue;
    const capital = /capitol|capital/.test(itemKey(b.icon));
    if (!capital) for (const t of b.constructed.length ? b.constructed : b.finished) out.push({ at: Math.max(0, t), delta: 1 });
    for (const t of b.destroyed) out.push({ at: t, delta: -1 });
  }
  return out.sort((a, b) => a.at - b.at || b.delta - a.delta);
}

/** Town centers standing at time t. */
export function townCentersAt(p: SummaryPlayer, t: number, events = townCenterEvents(p)): number {
  return Math.max(0, events.filter((e) => e.at <= t).reduce((n, e) => n + e.delta, 0));
}

/** Most town centers standing at once, and when the second one came up. */
export function townCenterSummary(p: SummaryPlayer, until = Infinity): { max: number; secondAt: number | null } {
  let n = 0;
  let max = 0;
  let secondAt: number | null = null;
  for (const e of townCenterEvents(p)) {
    if (e.at > until) break;
    n += e.delta;
    if (n > max) max = n;
    if (n >= 2 && secondAt === null) secondAt = e.at;
  }
  return { max: Math.max(1, max), secondAt };
}

/** Villagers the player's town centers could have trained by time t, never stopping (one per 20 s each). */
export function expectedVillagers(p: SummaryPlayer, t: number, events = townCenterEvents(p)): number {
  let total = 0;
  let n = 0;
  let last = 0;
  for (const e of events) {
    if (e.at > t) break;
    total += (Math.max(0, n) * (e.at - last)) / VILLAGER_SECONDS;
    n += e.delta;
    last = e.at;
  }
  return total + (Math.max(0, n) * (t - last)) / VILLAGER_SECONDS;
}

/**
 * Town-center time a villager takes, in standard villagers (20 s): the Jin mounted villager takes
 * 35 s, so a Jin town center that never stops trains fewer of them (data.aoe4world, 06/12: the
 * "Production 0" of a Jin player who never stopped came from counting them at 20 s).
 */
const TRAIN_WEIGHT: Record<string, number> = { mounted_villager: 35 / VILLAGER_SECONDS, gilded_villager: 23 / VILLAGER_SECONDS };

/** Civilizations whose plain villager is slower (Vikings: 22 s). */
const CIV_WEIGHT: Record<string, number> = { vikings: 22 / VILLAGER_SECONDS };

/** Villagers trained, each with its town-center time in standard villagers, oldest first. */
export function villagerSlots(p: SummaryPlayer): { at: number; weight: number }[] {
  return p.buildOrder
    .filter((b) => b.type === "Unit" && /^(mounted_|gilded_)?villager$/.test(itemKey(b.icon)))
    .flatMap((b) => b.finished.filter((t) => t > 0).map((at) => ({ at, weight: TRAIN_WEIGHT[itemKey(b.icon)] ?? CIV_WEIGHT[p.civilization] ?? 1 })))
    .sort((a, b) => a.at - b.at);
}

/** Town-center work done by time t, in standard villagers. */
export function villagerWork(p: SummaryPlayer, t: number, slots = villagerSlots(p)): number {
  return slots.filter((s) => s.at <= t).reduce((n, s) => n + s.weight, 0);
}

export function villagerTimes(p: SummaryPlayer): number[] {
  return p.buildOrder
    .filter((b) => b.type === "Unit" && /^(mounted_|gilded_)?villager$/.test(itemKey(b.icon)))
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
  const events = townCenterEvents(p);
  const slots = villagerSlots(p);
  let work = 0;
  counted.forEach((t, i) => {
    const weight = slots[i]?.weight ?? 1;
    // A slower villager (35 s) leaves a longer gap without being a stop.
    if (t - prev > Math.max(STOP_SECONDS, weight * VILLAGER_SECONDS + 15)) stops.push({ from: prev, to: t });
    // Just before this villager: the town-center work done so far, against what the town centers standing could do.
    const short = Math.floor(Math.min(VILLAGER_TARGET, expectedVillagers(p, t, events)) - work);
    work += weight;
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
