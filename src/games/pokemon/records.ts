import type { Battle } from "./components/my-data";

/**
 * Ranked seasons of Pokémon Champions: code, start (UTC, inclusive) and end (exclusive). Source: serebii.net and
 * pokemonchampions.run, read 25/12/2026. M-9 ends on 6 January 2027. A date after the last known season falls back to
 * its calendar month ("2027-01") until the next season is added here.
 */
export const SEASONS = [
  { code: "M-1", from: "2026-04-08", to: "2026-05-13" },
  { code: "M-2", from: "2026-05-13", to: "2026-06-17" },
  { code: "M-3", from: "2026-06-17", to: "2026-07-08" },
  { code: "M-4", from: "2026-07-08", to: "2026-08-05" },
  { code: "M-5", from: "2026-08-05", to: "2026-09-09" },
  { code: "M-6", from: "2026-09-09", to: "2026-10-07" },
  { code: "M-7", from: "2026-10-07", to: "2026-11-04" },
  { code: "M-8", from: "2026-11-04", to: "2026-12-02" },
  { code: "M-9", from: "2026-12-02", to: "2027-01-06" },
] as const;

/** The season a date falls in: its code when known ("M-9"), else its calendar month. */
export function seasonAt(iso: string): string {
  const day = iso.slice(0, 10);
  return SEASONS.find((s) => day >= s.from && day < s.to)?.code ?? iso.slice(0, 7);
}

/** Season of a battle: the one written on it, else the one of its date. */
export const seasonOf = (b: { at: string; season?: string }) => b.season || seasonAt(b.at);

export type Tally = { wins: number; losses: number; games: number; rate: number };
const rec = (list: Battle[]): Tally => {
  const wins = list.filter((b) => b.win).length;
  return { wins, losses: list.length - wins, games: list.length, rate: list.length ? Math.round((wins / list.length) * 1000) / 10 : 0 };
};

/** Where a battle was played: in the game (ranked, entered by hand), against the site, or against another 1DIFF player. */
export type Kind = "ranked" | "training" | "duel";
export const KINDS: Kind[] = ["ranked", "training", "duel"];
export const kindOf = (b: { training?: boolean; duel?: boolean }): Kind => (b.training ? "training" : b.duel ? "duel" : "ranked");

export type TeamRecord = { teamId: string; season: Tally; total: Tally; bySeason: { season: string; record: Tally }[] };

/**
 * The record of each team (wins and losses) in the current season and overall, with every season it was played in.
 * Only the battles of one kind count (ranked by default): training against the site and duels against other
 * players are kept apart. Battles with no team are returned under the empty id so that the page can show them apart.
 */
export function teamRecords(battles: Battle[], season: string, kind: Kind = "ranked"): TeamRecord[] {
  const real = battles.filter((b) => kindOf(b) === kind);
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
