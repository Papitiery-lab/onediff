import type { SummaryPlayer } from "@/games/aoe4/aoe4world/types";
import { itemKey } from "./game";
import { isVillagerKey } from "./unit-kinds";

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
 * How long a town center takes to train each villager, by civilization, age and bonus (Martin,
 * 06/12: "les spécificités des civilisations"). Patch 17.1, from data.aoe4world and the official
 * notes, checked against real games (French 17-18 s in the Dark Age, Golden Horde pairs every 37 s,
 * Vikings 22 s, Chinese 15 s after the Song dynasty):
 * - Jin mounted villager 35 s, Order of the Dragon gilded villager 23 s;
 * - Golden Horde: 2 villagers every 37 s; Vikings: 22 s, 20 s once the Falkr saga is done;
 * - French: town centers +15 % / +15 % / +20 % / +25 % faster in ages I to IV;
 * - Chinese and Zhu Xi's Legacy: +33 % once the Song dynasty is reached.
 * Short or local boosts (Pax Ottomana, Malian festival, Golden Age tier 3, Palace of Swabia,
 * cisterns, Governor of Multan, Mongol double production) only make production faster than
 * expected: they are left out, which can only hide missing villagers, never invent them.
 */
const UNIT_SECONDS: Record<string, number> = { mounted_villager: 35, gilded_villager: 23 };
export const FRENCH_SPEED = [1.15, 1.15, 1.2, 1.25];
export const SONG_SPEED = 1.33;

export type VillagerTimeNote = "french" | "song" | "falkr" | "pairs" | null;

/**
 * Seconds for one villager from a town center in ages I to IV, by civilization (aoe4world slug),
 * the same rules as villagerTrainSeconds, for the encyclopedia (Martin, 14/12: the French villager
 * read 19 s there, the raw data.aoe4world value, while the game trains one every 17-18 s).
 */
export function villagerSecondsByAge(civ: string): { ages: number[]; note: VillagerTimeNote } {
  if (civ === "french") return { ages: FRENCH_SPEED.map((x) => Math.round((10 * VILLAGER_SECONDS) / x) / 10), note: "french" };
  if (civ === "vikings") return { ages: [22, 22, 22, 22], note: "falkr" };
  if (civ === "golden_horde") return { ages: [18.5, 18.5, 18.5, 18.5], note: "pairs" };
  if (civ === "chinese" || civ === "zhu_xis_legacy") return { ages: [20, 20, 20, 20], note: "song" };
  return { ages: [20, 20, 20, 20], note: null };
}

/** When an item of the build order (a dynasty, a saga, a landmark) first appears, or null. */
const firstAt = (p: SummaryPlayer, test: RegExp) =>
  p.buildOrder
    .filter((b) => test.test(itemKey(b.icon)))
    .flatMap((b) => [...b.finished, ...b.constructed])
    .reduce<number | null>((m, t) => (m === null || t < m ? t : m), null);

/** The age (0 = Dark) at time t, from the age-ups the summary records. */
function ageIndexAt(p: SummaryPlayer, t: number): number {
  const at = (key: "feudalAge" | "castleAge" | "imperialAge", n: number) =>
    p.actions?.[key]?.[0] ?? p.analysis?.landmarks?.find((l) => l.newAge === n)?.gameTime ?? null;
  return [at("feudalAge", 2), at("castleAge", 3), at("imperialAge", 4)].filter((x) => typeof x === "number" && x <= t).length;
}

/** Seconds of town-center time for one villager of this kind, trained at time t. */
export function villagerTrainSeconds(p: SummaryPlayer, key: string, t: number, marks = civMarks(p)): number {
  const civ = p.civilization;
  let seconds = UNIT_SECONDS[key] ?? (civ === "golden_horde" ? 37 / 2 : civ === "vikings" ? (marks.falkr !== null && t >= marks.falkr ? 20 : 22) : VILLAGER_SECONDS);
  if (civ === "french") seconds /= FRENCH_SPEED[ageIndexAt(p, t)] ?? 1;
  if ((civ === "chinese" || civ === "zhu_xis_legacy") && marks.song !== null && t >= marks.song) seconds /= SONG_SPEED;
  return seconds;
}

function civMarks(p: SummaryPlayer) {
  return { song: firstAt(p, /^song$|song_dynasty/), falkr: firstAt(p, /falkr/) };
}

/** Villagers trained, each with its town-center time in standard villagers (20 s), oldest first. */
export function villagerSlots(p: SummaryPlayer): { at: number; weight: number }[] {
  const marks = civMarks(p);
  return p.buildOrder
    .filter((b) => b.type === "Unit" && isVillagerKey(itemKey(b.icon)))
    .flatMap((b) => b.finished.filter((t) => t > 0).map((at) => ({ at, weight: villagerTrainSeconds(p, itemKey(b.icon), at, marks) / VILLAGER_SECONDS })))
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
    // A slower villager (35 s, or a Golden Horde pair every 37 s) leaves a longer gap without being a stop.
    const batch = p.civilization === "golden_horde" ? 2 : 1;
    if (t - prev > Math.max(STOP_SECONDS, batch * weight * VILLAGER_SECONDS + 15)) stops.push({ from: prev, to: t });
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
