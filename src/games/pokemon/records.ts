import type { Battle } from "./components/my-data";

/** Season of a battle: the one written on it, else its calendar month ("2026-12"). Ranked seasons of the game are about a month long. */
export const seasonOf = (b: { at: string; season?: string }) => b.season || b.at.slice(0, 7);

export type Tally = { wins: number; losses: number; games: number; rate: number };
const rec = (list: Battle[]): Tally => {
  const wins = list.filter((b) => b.win).length;
  return { wins, losses: list.length - wins, games: list.length, rate: list.length ? Math.round((wins / list.length) * 1000) / 10 : 0 };
};

export type TeamRecord = { teamId: string; season: Tally; total: Tally; bySeason: { season: string; record: Tally }[] };

/**
 * The record of each team (wins and losses) in the current season and overall, with every season it was played in.
 * Training battles against the site do not count: they are not ranked games. Battles with no team are left out
 * (`teamId` empty) and returned under the empty id so that the page can show them apart.
 */
export function teamRecords(battles: Battle[], season: string): TeamRecord[] {
  const real = battles.filter((b) => !b.training);
  const ids = [...new Set(real.map((b) => b.teamId))];
  return ids
    .map((teamId) => {
      const mine = real.filter((b) => b.teamId === teamId);
      const seasons = [...new Set(mine.map(seasonOf))].sort().reverse();
      return {
        teamId,
        season: rec(mine.filter((b) => seasonOf(b) === season)),
        total: rec(mine),
        bySeason: seasons.map((s) => ({ season: s, record: rec(mine.filter((b) => seasonOf(b) === s)) })),
      };
    })
    .sort((a, b) => b.season.games - a.season.games || b.total.games - a.total.games);
}
