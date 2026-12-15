import { aoe4Tournament, aoe4Tournaments, sc2Tournament, sc2Tournaments } from "@/esport/liquipedia/client";
import { wikiPage } from "@/esport/liquipedia/player";
import { sc2TournamentSlug } from "@/games/sc2/components/tournaments";
import { getOverview, getTournament } from "@/games/lol/esport/data";
import { predictionTournaments } from "@/games/lol/esport/model";
import { pokemonOngoing, pokemonPredTournament } from "@/games/pokemon/predictions";
import { isPandaGame, pandaEnabled, pandaUpcoming } from "@/esport/pandascore/client";

/**
 * The games with predictions. Each reads its matches from its own e-sport source, and every match is brought
 * to the same shape so that votes, 1Coins and settlement work the same way everywhere.
 */
export type PredGame = "aoe4" | "sc2" | "lol" | "cs2" | "valorant" | "pokemon-champions";
export const PRED_GAMES: PredGame[] = ["aoe4", "sc2", "lol", "cs2", "valorant", "pokemon-champions"];
/** Games whose matches come from PandaScore as one rolling calendar (no tournament pages on the site). */
export const isCalendarGame = (g: PredGame) => isPandaGame(g);
export const CALENDAR_ID = "calendrier";
export const isPredGame = (g: unknown): g is PredGame => PRED_GAMES.includes(g as PredGame);

export type PredMatch = {
  key: string;
  /** ISO date-time (or a date alone) of the start, null when unknown. */
  date: string | null;
  opponents: [string | null, string | null];
  /** Team logos, when the source has them (LoL and calendar games). */
  logos?: [string | null, string | null];
  winner: 0 | 1 | 2;
  /** Games already played in the match: any result closes the vote. */
  games: { winner: 0 | 1 | 2 }[];
};
export type PredTournament = { id: string; name: string; matches: PredMatch[] };

/** Tournament id in addresses: underscores stand for spaces. */
export const tournamentId = (page: string) => page.replace(/ /g, "_");

export async function loadTournament(game: PredGame, id: string): Promise<PredTournament | null> {
  if (isPandaGame(game)) {
    if (!pandaEnabled()) return null;
    const m = await pandaUpcoming(game);
    return m ? { id: CALENDAR_ID, name: CALENDAR_ID, matches: m } : null;
  }
  if (game === "pokemon-champions") return pokemonPredTournament(id);
  if (game === "aoe4") {
    const t = await aoe4Tournament(id);
    if (!t || t === "missing") return null;
    return {
      id: t.page,
      name: t.name,
      matches: t.stages.flatMap((s) => s.groups.flatMap((g) => g.matches)).map((m) => ({ key: m.key, date: m.date, opponents: m.opponents, winner: m.winner, games: m.games })),
    };
  }
  if (game === "sc2") {
    const t = await sc2Tournament(id);
    if (!t || t === "missing") return null;
    return {
      id,
      name: id.replace(/_/g, " "),
      matches: t.matches.map((m) => ({
        key: sc2MatchKey(m),
        date: m.at ? new Date(m.at * 1000).toISOString() : null,
        opponents: [m.a.name || null, m.b.name || null],
        winner: m.a.win ? 1 : m.b.win ? 2 : 0,
        games: [],
      })),
    };
  }
  const t = await getTournament(id.replace(/_/g, " "));
  if (!t || t === "missing") return null;
  return {
    id,
    name: t.tournament.name,
    matches: t.matches.map((m) => ({ key: m.id, date: m.hasTime ? m.date : m.date.slice(0, 10), opponents: m.teams, logos: [t.teams[m.teams[0] ?? ""]?.logo ?? null, t.teams[m.teams[1] ?? ""]?.logo ?? null], winner: m.winner, games: [] })),
  };
}

/** SC2 matches have no id on Liquipedia's page: the start time and the two players make one. */
export const sc2MatchKey = (m: { at: number | null; a: { name: string }; b: { name: string } }) => `${m.at ?? 0}:${m.a.name}:${m.b.name}`;

/** Tournaments running now for a game, to list the matches that are open for votes. Few, to stay light. */
export async function ongoingTournaments(game: PredGame): Promise<string[]> {
  if (isPandaGame(game)) return pandaEnabled() ? [CALENDAR_ID] : [];
  if (game === "pokemon-champions") return pokemonOngoing();
  if (game === "aoe4") {
    // Running tournaments, then the ones about to start: every tournament found, not only the live ones.
    const d = await aoe4Tournaments();
    // Running tournaments first, then the ones coming up: their matches open as soon as the two sides are known.
    // Wide enough that short C-Tier cups (VES Arena, two days) are not pushed out by the bigger events.
    return [...(d?.ongoing ?? []).slice(0, 10), ...(d?.upcoming ?? []).slice(0, 8)].flatMap((x) => wikiPage(x.url) ?? []);
  }
  if (game === "sc2") {
    const d = await sc2Tournaments();
    return [...(d?.ongoing ?? []).slice(0, 4), ...(d?.upcoming ?? []).slice(0, 4)].map((x) => sc2TournamentSlug(x.url));
  }
  const o = await getOverview();
  return o ? predictionTournaments(o, Date.now()).map(tournamentId) : [];
}
