import { tl, lz } from "@/i18n/analysis-lang";
import type { GameSummary, SummaryPlayer } from "@/games/aoe4/aoe4world/types";
import { computeFacts } from "./aoe4";
import { itemKey } from "./game";
import type { Phase } from "./compositions";
import { villagerTimeline } from "./villagers";
import { countsAsVillagerLoss, isVillagerKey } from "./unit-kinds";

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
  economy: tl("Économie", "Economy"),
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

const isVillager = (icon: string) => isVillagerKey(itemKey(icon));
const villagersLost = (p: SummaryPlayer) =>
  p.buildOrder.filter((b) => b.type === "Unit" && isVillager(b.icon)).reduce((n, b) => n + b.destroyed.filter(countsAsVillagerLoss).length, 0);

/**
 * What pulled the rating up and down: the two best axes at 55 or more, the two worst at 45 or less.
 * 50 is the lobby's average, so a 50 on every axis explains nothing and both lists stay empty.
 */
export function ratingWhy(axes: Axis[]): { up: Axis[]; down: Axis[] } {
  const known = axes.filter((a): a is Axis & { value: number } => a.value !== null);
  return {
    up: known.filter((a) => a.value >= 55).sort((a, b) => b.value - a.value).slice(0, 2),
    down: known.filter((a) => a.value <= 45).sort((a, b) => a.value - b.value).slice(0, 2),
  };
}

export const ratingTone = (score: number) => (score >= 65 ? "good" : score >= 45 ? "mid" : "low");

/**
 * @param counters optional army compositions by phase (compositions.ts): the "Contres" axis
 *   is left empty, and out of the mark, without them.
 */
export function oneDiffRatings(summary: GameSummary, counters: Phase[] = []): Rating[] {
  const minutes = Math.max(1, summary.duration / 60);
  const ps = summary.players.map((p) => ({ p, f: computeFacts(p), v: villagerTimeline(p, summary.duration) }));
  const income = (p: SummaryPlayer) => (p.totalResourcesGathered?.total ?? 0) / minutes;
  const avgIncome = ps.reduce((s, x) => s + income(x.p), 0) / ps.length;

  return ps.map(({ p, f, v }) => {
    const team = Number(p.team);
    const mates = ps.filter((x) => Number(x.p.team) === team);
    const foes = ps.filter((x) => Number(x.p.team) !== team);
    const teamKills = mates.reduce((s, x) => s + x.f.kills, 0);
    // Enemy villagers lost, credited by share of the team's kills (the summary does not say who killed what).
    const raided = foes.reduce((s, x) => s + villagersLost(x.p), 0) * (teamKills ? f.kills / teamKills : 1 / mates.length);

    const ages: number[] = [];
    if (f.feudalAt !== null) ages.push(under(f.feudalAt, 5 * 60, 8 * 60));
    else if (summary.duration > 8 * 60) ages.push(0);
    if (f.castleAt !== null) ages.push(under(f.castleAt, 12 * 60, 20 * 60));
    else if (summary.duration > 20 * 60) ages.push(0);

    const mine = counters
      .flatMap((ph) => ph.sides.flatMap((s) => s.players))
      .filter((x) => x.name === p.name && x.score !== null)
      .map((x) => x.score as number);
    // Composition index: ×1 is even (50), ×2 or more is 100.
    const counter = mine.length ? clamp(50 * (mine.reduce((a, b) => a + b, 0) / mine.length)) : null;

    const values: Record<AxisKey, number | null> = {
      economy: vsLobby(income(p), avgIncome),
      production: v.trained === 0 ? 0 : under(v.missing, 0, 25),
      army: share(f.kills, f.losses),
      raids: share(Math.round(raided), villagersLost(p)),
      counters: counter,
      objectives: ages.length ? clamp(ages.reduce((a, b) => a + b, 0) / ages.length) : null,
    };
    const axes = (Object.keys(LABELS) as AxisKey[]).map((key) => ({ key, label: LABELS[key], value: values[key] }));
    const known = axes.map((a) => a.value).filter((x): x is number => x !== null);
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
