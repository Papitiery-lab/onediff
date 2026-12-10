import type { PredMatch, PredTournament } from "@/core/predictions/games";
import { getPairings, getTournament, getTournaments, type Pairing } from "./limitless/client";

/**
 * Pronostics for Pokémon Champions (VGC) from Limitless: the matches of the top cut, whose pairings are known before
 * they are played. Swiss rounds are not offered (their pairings appear when the round starts). Limitless gives no start
 * time, so a round closes for votes as soon as any of its matches has a result, and the date is a placeholder after
 * the tournament (the vote state comes from the results, see `votingState`).
 */
const DAY = 86_400_000;

export function buildPredMatches(pairings: Pairing[], names: Map<string, string>, tournamentDate: string): PredMatch[] {
  const date = new Date(Date.parse(tournamentDate) + 3 * DAY).toISOString();
  const top = pairings.filter((p) => p.phase >= 2);
  const started = new Set(top.filter((p) => p.winner).map((p) => `${p.phase}-${p.round}`));
  return top
    .sort((a, b) => a.phase - b.phase || a.round - b.round || a.table - b.table)
    .map((p) => ({
      key: `${p.phase}-${p.round}-${p.table}`,
      date,
      opponents: [names.get(p.player1) ?? p.player1, names.get(p.player2) ?? p.player2] as [string, string],
      winner: (p.winner === p.player1 ? 1 : p.winner === p.player2 ? 2 : 0) as 0 | 1 | 2,
      // A round already under way is closed to new votes.
      games: started.has(`${p.phase}-${p.round}`) && !p.winner ? [{ winner: 1 as const }] : [],
    }));
}

export async function pokemonPredTournament(id: string): Promise<PredTournament | null> {
  const [t, pairings] = await Promise.all([getTournament(id), getPairings(id)]);
  if (!t || !pairings) return null;
  const names = new Map(t.standings.map((s) => [s.player, s.name || s.player]));
  return { id, name: t.name, matches: buildPredMatches(pairings, names, t.date) };
}

/** The big tournaments of the last days (their top cut may be on): few, to stay light. */
export async function pokemonOngoing(now = Date.now()): Promise<string[]> {
  const list = await getTournaments(30);
  return (list ?? [])
    .filter((x) => x.players >= 32 && now - Date.parse(x.date) < 4 * DAY && Date.parse(x.date) <= now + DAY)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 3)
    .map((x) => x.id);
}
