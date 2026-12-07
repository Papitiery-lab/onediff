import { tl, analysisLang, lz } from "@/i18n/analysis-lang";
import type { ModeStats } from "@/games/aoe4/aoe4world/types";
import { rankLevelLabel } from "@/games/aoe4/aoe4world/stats";

/**
 * Badges of the moment for AoE IV (validated by Martin, 05/12/2026):
 * - Progrès: earned again each week, by keeping the weekly goals or gaining rank points;
 * - Pilier du <ligue>: the same league season after season, said in a positive way.
 */

export type MomentBadge = { key: string; name: string; rule: string; earned: boolean; detail: string; progress: number };

export type WeekProgress = {
  /** Games played since Monday. */
  games: number;
  /** Sum of the rank point changes of this week's ranked games (null when none is known). */
  ratingGain: number | null;
  goalsDone: number;
  goalsTotal: number;
};

const plural = (n: number, word: string) => `${n} ${word}${n > 1 ? "s" : ""}`;

/** Progrès: 2 weekly goals kept, or rank points won over at least 3 games this week. */
export function progressBadge(w: WeekProgress): MomentBadge {
  const byGoals = w.goalsDone >= 2;
  const byRating = w.games >= 3 && (w.ratingGain ?? 0) > 0;
  // Only good news in the detail: rank points appear when they went up.
  const goals = tl(`${w.goalsDone} objectif${w.goalsDone > 1 ? "s" : ""} tenu${w.goalsDone > 1 ? "s" : ""} sur ${w.goalsTotal}`, `${w.goalsDone} goal${w.goalsDone > 1 ? "s" : ""} met out of ${w.goalsTotal}`);
  const points = w.ratingGain !== null && w.ratingGain > 0 ? tl(`, +${w.ratingGain} points de classement`, `, +${w.ratingGain} rating points`) : "";
  return {
    key: "progress",
    name: tl("Progrès", "Progress"),
    rule: tl("Tiens 2 objectifs de la semaine, ou gagne des points de classement sur au moins 3 parties. Remis en jeu chaque lundi.", "Hit 2 goals of the week, or gain rating points in at least 3 games. Back in play every Monday."),
    earned: byGoals || byRating,
    detail: tl(`Cette semaine : ${goals}${points}`, `This week: ${goals}${points}`),
    progress: Math.min(1, Math.max(w.goalsDone / 2, byRating ? 1 : 0)),
  };
}

export const PILLAR_SEASONS = 3;
/** A season counts once the player has played this many games in it. */
export const PILLAR_MIN_GAMES = 10;

type SeasonLeague = { season: number; league: string };

/** League of each played season of one ranked ladder, newest first (the current one once it has enough games). */
export function seasonLeagues(mode: ModeStats | undefined): SeasonLeague[] {
  if (!mode) return [];
  const all = [
    ...(mode.season !== undefined ? [{ season: mode.season, rank_level: mode.rank_level, games_count: mode.games_count }] : []),
    ...(mode.previous_seasons ?? []),
  ];
  return all
    .filter((s) => s.games_count >= PILLAR_MIN_GAMES && s.rank_level && s.rank_level !== "unranked")
    .sort((a, b) => b.season - a.season)
    .map((s) => ({ season: s.season, league: s.rank_level!.split("_")[0] }));
}

/** Number of played seasons in a row (from the latest) in the same league. */
export function leagueStreak(seasons: SeasonLeague[]): { league: string; seasons: number } | null {
  if (seasons.length === 0) return null;
  const league = seasons[0].league;
  let n = 0;
  while (n < seasons.length && seasons[n].league === league) n++;
  return { league, seasons: n };
}

/** Pilier du <ligue>: the best league streak over the player's ladders and accounts. */
export function bestLeagueStreak(ladders: (ModeStats | undefined)[]): { league: string; seasons: number } | undefined {
  return ladders
    .map((m) => leagueStreak(seasonLeagues(m)))
    .filter((x): x is { league: string; seasons: number } => x !== null)
    .sort((a, b) => b.seasons - a.seasons)[0];
}

export function pillarBadge(ladders: (ModeStats | undefined)[]): MomentBadge {
  const best = bestLeagueStreak(ladders);
  const leagueName = best ? (rankLevelLabel(best.league) ?? best.league) : null;
  return {
    key: "pillar",
    name: leagueName ? tl(`Pilier ${/^[AEIOU]/.test(leagueName) ? `de l'${leagueName}` : `du ${leagueName}`}`, `Pillar ${/^[AEIOU]/.test(leagueName) ? `de l'${leagueName}` : `du ${leagueName}`}`) : "Pilier",
    rule: tl(`La même ligue ${PILLAR_SEASONS} saisons de suite (au moins ${PILLAR_MIN_GAMES} parties classées par saison)`, `The same league ${PILLAR_SEASONS} seasons in a row (at least ${PILLAR_MIN_GAMES} ranked games per season)`),
    earned: !!best && best.seasons >= PILLAR_SEASONS,
    detail: best ? tl(`${plural(best.seasons, "saison")} de suite en ${leagueName}`, `${plural(best.seasons, "saison")} in a row in ${leagueName}`) : tl("Pas encore de saison classée complète", "No full ranked season yet"),
    progress: best ? Math.min(1, best.seasons / PILLAR_SEASONS) : 0,
  };
}
