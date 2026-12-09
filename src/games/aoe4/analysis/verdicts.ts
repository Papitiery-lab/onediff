import { tl } from "@/i18n/analysis-lang";
import type { GameSummary } from "@/games/aoe4/aoe4world/types";
import type { DataUnit } from "@/games/aoe4/data/counters";
import type { AgeComparison, TimingReading } from "./age-benchmark";
import { computeFacts } from "./aoe4";
import { compositionsByPhase, type Phase } from "./compositions";
import { economyReport, type CostOf, type EconomyReport } from "./economy";
import type { Opportunity } from "./game";
import { defenseReadings } from "./defense";
import { matchupReport } from "./matchup";
import { guardedDefenseReadings, reflexReadings } from "./reflexes";
import { topPriorities, type Priority } from "./priorities";
import type { TeamContext } from "./team";

/**
 * One verdict per player of a game (Martin, 09/12: one rule per point, never two verdicts on the
 * same analysis). Every strength and weakness on the game page, for the viewer and for every other
 * player, and the opponents' "mistakes to exploit", come from this one place: the calibrated Top 3.
 */
export type PlayerVerdict = { profileId: number; name: string; team: number; top: Priority[]; strengths: string[]; teamContext: TeamContext | null };

export function playerVerdicts(
  summary: GameSummary,
  opts: {
    units?: DataUnit[] | null;
    cost?: CostOf;
    /** The viewer's own inputs, already computed by the page (ages need a network request). */
    viewer?: { profileId: number; economy: EconomyReport | null; phases: Phase[]; ages: AgeComparison[]; timings: TimingReading[] };
  } = {},
): Map<number, PlayerVerdict> {
  const out = new Map<number, PlayerVerdict>();
  for (const p of summary.players) {
    const pid = Number(p.profileId);
    const own = opts.viewer?.profileId === pid ? opts.viewer : null;
    const mu = matchupReport(summary, pid);
    const economy = own ? own.economy : economyReport(summary, pid, mu?.fights ?? [], opts.cost);
    const readings = mu ? [...mu.readings, ...guardedDefenseReadings(defenseReadings(summary, pid, mu.fights, mu.villagerDeaths.mine), reflexReadings(summary, pid))] : reflexReadings(summary, pid);
    const phases = own ? own.phases : opts.units ? compositionsByPhase(summary, opts.units, pid) : [];
    const { top, strengths, team } = topPriorities({
      summary,
      me: p,
      facts: computeFacts(p),
      economy,
      ages: own?.ages ?? [],
      timings: own?.timings ?? [],
      income10: economy?.players.find((x) => x.profileId === pid)?.income10 ?? null,
      phases,
      cost: opts.cost,
      readings,
    });
    out.set(pid, { profileId: pid, name: p.name, team: Number(p.team), top, strengths, teamContext: team });
  }
  return out;
}

/** The same weak points, told from the other side: what the viewer's team could punish. */
const THEIR_TITLE: Record<Priority["id"], () => string> = {
  bank: () => tl("Ressources qui dorment", "Idle resources"),
  idle: () => tl("Centre-ville à l'arrêt", "Town Center idle"),
  raids: () => tl("Villageois perdus sous les raids", "Villagers lost to raids"),
  fights: () => tl("Combats perdus", "Lost fights"),
  feudal: () => tl("Féodal en retard", "Late Feudal Age"),
  choices: () => tl("Unités qui perdent l'échange", "Units losing the trade"),
  pros: () => tl("Peu de villageois à 10:00", "Few villagers at 10:00"),
  cover: () => tl("Allié laissé sans couverture", "Ally left uncovered"),
  reflex: () => tl("Mauvais réflexe face à une menace", "Wrong reflex against a threat"),
};

export function opportunitiesFrom(verdicts: Map<number, PlayerVerdict>, viewerTeam: number): Opportunity[] {
  return [...verdicts.values()]
    .filter((v) => v.team !== viewerTeam)
    .flatMap((v) => v.top.map((p) => ({ opponent: v.name, title: THEIR_TITLE[p.id](), detail: `${p.metric.label} : ${p.metric.value} (${p.metric.ref}).` })));
}
