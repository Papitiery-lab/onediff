import { tl, lz } from "@/i18n/analysis-lang";
import type { GameSummary, SummaryPlayer } from "@/games/aoe4/aoe4world/types";
import { computeFacts, type GameFacts } from "./aoe4";
import civAgeMarks from "@/games/aoe4/data/civ-age-marks.json";
import type { Phase } from "./compositions";
import { villagerTimeline } from "./villagers";
import { countedVillagerDeaths } from "./villager-losses";
import { impactPoints } from "./mvp";

/**
 * The 1DIFF rating: one mark out of 100 for each player of a game, from six axes
 * also out of 100. Pure and network-free, so the game page and the match history
 * share it.
 *
 * Until we collect averages by Elo and civilization, a player is measured against
 * the other players of the same lobby (matchmaking puts them at about the same Elo)
 * or against fixed provisional targets. 50 means "as good as the lobby".
 */

export type AxisKey = "economy" | "production" | "army" | "raids" | "counters" | "objectives";
export type Axis = { key: AxisKey; label: string; value: number | null };
export type Rating = { profileId: number; name: string; score: number; axes: Axis[]; short: boolean };

/** Under 6 minutes nobody has had time to build an economy or an army: the game is not rated. */
export const SHORT_GAME_SECONDS = 6 * 60;

const LABELS: Record<AxisKey, string> = lz(() => ({
  economy: tl("Éco / pression", "Eco / pressure"),
  production: tl("Production", "Production"),
  army: tl("Armée", "Army"),
  raids: tl("Raids", "Raids"),
  counters: tl("Contres", "Counters"),
  objectives: tl("Objectifs", "Objectives"),
}));

const clamp = (x: number) => Math.round(Math.max(0, Math.min(100, x)));
/** 50 at the lobby average, 100 at 1.5 times it or more, 0 at half or less. */
const vsLobby = (x: number, avg: number) => (avg > 0 ? clamp(50 + 100 * (x / avg - 1)) : 50);
/** 100 at or under `good`, 0 at or over `bad`. */
const under = (x: number, good: number, bad: number) => clamp((100 * (bad - x)) / (bad - good));
/** Share of a duel won: 100 * a / (a + b), 50 when nothing happened. */
const share = (a: number, b: number) => (a + b > 0 ? clamp((100 * a) / (a + b)) : 50);

/** Axes shown on the card but left out of the mark. */
export const UNSCORED: ReadonlySet<AxisKey> = new Set(["counters"]);

const villagersLost = (p: SummaryPlayer) =>
  countedVillagerDeaths(p).length;

/**
 * What pulled the rating up and down: the two best axes at 55 or more, the two worst at 45 or less.
 * 50 is the lobby's average, so a 50 on every axis explains nothing and both lists stay empty.
 */
export function ratingWhy(axes: Axis[]): { up: Axis[]; down: Axis[] } {
  const known = axes.filter((a): a is Axis & { value: number } => a.value !== null && !UNSCORED.has(a.key));
  return {
    up: known.filter((a) => a.value >= 55).sort((a, b) => b.value - a.value).slice(0, 2),
    down: known.filter((a) => a.value <= 45).sort((a, b) => a.value - b.value).slice(0, 2),
  };
}

/**
 * 50 is the lobby's average, so the colors are read around it: green from 60 (clearly above
 * the lobby), red under 40. With 65/45 most games won showed amber (audit of 17/12).
 */
export const ratingTone = (score: number) => (score >= 60 ? "good" : score >= 40 ? "mid" : "low");

/**
 * @param counters optional army compositions by phase (compositions.ts): the "Contres" axis
 *   is left empty, and out of the mark, without them.
 */
/** Median age-up times by civilization (seconds), and the marks used when a civ is missing. */
const CIV_AGES = (civAgeMarks as { civs: Record<string, Partial<Record<AgeName, number | null>>> }).civs;
type AgeName = "feudal" | "castle" | "imperial";
export const DEFAULT_AGE_MARKS: Record<AgeName, number> = { feudal: 285, castle: 790, imperial: 1430 };
/** Seconds ahead of the civilization's median for the full 100, and after it for 0 (50 at 45 s after). */
export const AGE_AHEAD = 90;
export const AGE_LATE = 180;

/**
 * "Objectives" axis: each age is measured against the median time of the player's civilization
 * (100 at AGE_AHEAD seconds earlier, 50 at 45 s after). An age under 50, or never reached, is left out:
 * a long Feudal plan or a late Castle is a choice, never a fault (Martin, 14/12). Null when no
 * age is ahead, and the rating only counts the axis when it raises the mark.
 */
export function ageObjectives(civ: string, f: Pick<GameFacts, "feudalAt" | "castleAt" | "imperialAt">): number | null {
  const marks = CIV_AGES[civ] ?? {};
  const vals: number[] = [];
  for (const [age, at] of [["feudal", f.feudalAt], ["castle", f.castleAt], ["imperial", f.imperialAt]] as const) {
    const mark = marks[age] ?? DEFAULT_AGE_MARKS[age];
    if (at === null || at <= 0) continue;
    const v = under(at, mark - AGE_AHEAD, mark + AGE_LATE);
    if (v >= 50) vals.push(v);
  }
  return vals.length ? clamp(vals.reduce((a, b) => a + b, 0) / vals.length) : null;
}

/** Under this much early pressure an attack did too little damage to stand in for the economy (same floor as the Aggressor title). */
export const MIN_PRESSURE = 8;
/** Early pressure against the lobby's average, like the economy; 0 under MIN_PRESSURE. */
export const pressureScore = (x: number, avg: number) => (x >= MIN_PRESSURE ? vsLobby(x, avg) : 0);

export function oneDiffRatings(summary: GameSummary, counters: Phase[] = []): Rating[] {
  const minutes = Math.max(1, summary.duration / 60);
  const ps = summary.players.map((p) => ({ p, f: computeFacts(p), v: villagerTimeline(p, summary.duration) }));
  const income = (p: SummaryPlayer) => (p.totalResourcesGathered?.total ?? 0) / minutes;
  const avgIncome = ps.reduce((s, x) => s + income(x.p), 0) / ps.length;
  // Early pressure (MVP's measure: damage done before 14:00, villagers kept from coming out).
  const pressure = new Map(impactPoints(summary).map((x) => [x.profileId, x.pressure]));
  const avgPressure = [...pressure.values()].reduce((a, b) => a + b, 0) / Math.max(1, pressure.size);

  return ps.map(({ p, f, v }) => {
    const team = Number(p.team);
    const mates = ps.filter((x) => Number(x.p.team) === team);
    const foes = ps.filter((x) => Number(x.p.team) !== team);
    const teamKills = mates.reduce((s, x) => s + x.f.kills, 0);
    // Enemy villagers lost, credited by share of the team's kills (the summary does not say who killed what).
    const raided = foes.reduce((s, x) => s + villagersLost(x.p), 0) * (teamKills ? f.kills / teamKills : 1 / mates.length);


    const mine = counters
      .flatMap((ph) => ph.sides.flatMap((s) => s.players))
      .filter((x) => x.name === p.name && x.score !== null)
      .map((x) => x.score as number);
    // Composition index: ×1 is even (50), ×2 or more is 100.
    const counter = mine.length ? clamp(50 * (mine.reduce((a, b) => a + b, 0) / mine.length)) : null;

    const values: Record<AxisKey, number | null> = {
      // Eco or pressure (Martin, 17/12): pausing the economy to attack is a plan, not a fault.
      // The better of the two counts, and pressure only when the attack did damage (MIN_PRESSURE).
      economy: Math.max(vsLobby(income(p), avgIncome), pressureScore(pressure.get(Number(p.profileId)) ?? 0, avgPressure)),
      production: v.trained === 0 ? 0 : under(v.missing, 0, 25),
      army: share(f.kills, f.losses),
      raids: share(Math.round(raided), villagersLost(p)),
      counters: counter,
      objectives: ageObjectives(p.civilization, f),
    };
    const axes = (Object.keys(LABELS) as AxisKey[]).map((key) => ({ key, label: LABELS[key], value: values[key] }));
    // Ages only ever raise the mark (Martin, 14/12): the axis joins the average when above it.
    // Counters stay on show but out of the mark: on 300 games their gap between wins and losses
    // is 1 point (47 for raids, 23 for economy), so they only pulled every mark toward 50 (17/12).
    const base = axes.filter((a) => a.key !== "objectives" && !UNSCORED.has(a.key)).map((a) => a.value).filter((x): x is number => x !== null);
    const baseMean = base.length ? base.reduce((a, b) => a + b, 0) / base.length : 0;
    const known = values.objectives !== null && values.objectives > baseMean ? [...base, values.objectives] : base;
    return {
      profileId: Number(p.profileId),
      name: p.name,
      score: known.length ? clamp(known.reduce((a, b) => a + b, 0) / known.length) : 0,
      axes,
      short: summary.duration < SHORT_GAME_SECONDS,
    };
  });
}

/** One player's rating, for a line of the match history. */
export function oneDiffRating(summary: GameSummary, profileId: number, counters: Phase[] = []): Rating | null {
  return oneDiffRatings(summary, counters).find((r) => r.profileId === profileId) ?? null;
}
