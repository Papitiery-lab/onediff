import type { EconomyReport } from "./economy";
import type { AgeRace } from "./insights";
import type { MatchupReport } from "./matchup";
import type { ScoreCurves } from "./scoreboard";

/**
 * The one-screen synthesis of a game (Martin, 06/12: "plus synthétique, avec des stats avancées si
 * on veut"): three key figures side by side, the viewer's side against the other, and the age race
 * of both sides. Pure: built from the reports the page already computes.
 */
export type Tone = "good" | "even" | "bad";
export type KeyFigure = {
  id: "income10" | "armyPeak" | "destroyed";
  mine: number;
  theirs: number;
  /** "value": resources (army value known); "units": army counted in units (no unit costs). */
  unit: "resources" | "perMinute" | "units";
  tone: Tone;
  /** Gap in percent of the larger side, rounded. */
  gap: number;
};

const tone = (mine: number, theirs: number, margin = 0.08): Tone =>
  mine > theirs * (1 + margin) ? "good" : theirs > mine * (1 + margin) ? "bad" : "even";
const gapOf = (mine: number, theirs: number) => (Math.max(mine, theirs) ? Math.round((100 * Math.abs(mine - theirs)) / Math.max(mine, theirs)) : 0);
const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

function figure(id: KeyFigure["id"], unit: KeyFigure["unit"], mine: number, theirs: number): KeyFigure {
  return { id, unit, mine: Math.round(mine), theirs: Math.round(theirs), tone: tone(mine, theirs), gap: gapOf(mine, theirs) };
}

/**
 * Income at 10:00 (average per player of each side), the peak army of each side (resources in
 * living army when unit costs are known, else units alive), and the resources each side destroyed
 * (the value of the units the other side lost).
 */
export function keyFigures(
  myTeam: number,
  economy: EconomyReport | null,
  curves: ScoreCurves,
  matchup: MatchupReport | null,
): KeyFigure[] {
  const out: KeyFigure[] = [];
  if (economy) {
    const mine = economy.players.filter((p) => p.team === myTeam);
    const theirs = economy.players.filter((p) => p.team !== myTeam);
    if (mine.length && theirs.length) out.push(figure("income10", "perMinute", avg(mine.map((p) => p.income10)), avg(theirs.map((p) => p.income10))));
  }
  const withArmy = curves.players.filter((p) => p.army.length);
  if (withArmy.length) {
    const side = (mineSide: boolean) =>
      Math.max(0, ...curves.timestamps.map((_, i) => withArmy.filter((p) => (p.team === myTeam) === mineSide).reduce((s, p) => s + (p.army[i] ?? 0), 0)));
    out.push(figure("armyPeak", "resources", side(true), side(false)));
  } else if (matchup?.armies.length) {
    out.push(figure("armyPeak", "units", Math.max(...matchup.armies.map((a) => a.mine)), Math.max(...matchup.armies.map((a) => a.theirs))));
  }
  if (economy && economy.players.some((p) => p.lostValue > 0)) {
    // What a side destroyed is what the other side lost.
    const lost = (mineSide: boolean) => economy.players.filter((p) => (p.team === myTeam) === mineSide).reduce((s, p) => s + p.lostValue, 0);
    out.push(figure("destroyed", "resources", lost(false), lost(true)));
  }
  return out;
}

export type AgeTrack = { side: "mine" | "theirs"; ages: { age: "II" | "III" | "IV"; at: number }[] };

/** When each side first reached each age (the first player of the side to get there). */
export function ageTracks(race: AgeRace, myTeam: number): AgeTrack[] {
  const roman = ["II", "III", "IV"] as const;
  return (["mine", "theirs"] as const).map((side) => ({
    side,
    ages: race.flatMap((r, i) => {
      const first = r.entries.filter((e) => (e.team === myTeam) === (side === "mine")).sort((a, b) => a.at - b.at)[0];
      return first && roman[i] ? [{ age: roman[i], at: first.at }] : [];
    }),
  }));
}
