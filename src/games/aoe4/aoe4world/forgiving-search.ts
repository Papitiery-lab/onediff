import { fuzzyRank } from "@/lib/fuzzy";
import type { PlayerSearchResult } from "./types";

type Found = PlayerSearchResult["players"][number];

/**
 * aoe4world only finds names that contain the query, so one typo finds nothing ("Papitiry").
 * When the full query finds nothing, try shorter starts of it (3 letters at least), then keep
 * the names close to what was typed, best first.
 */
export async function forgivingPlayerSearch(q: string, search: (q: string) => Promise<PlayerSearchResult>): Promise<Found[]> {
  const query = q.trim();
  const { players } = await search(query);
  if (players.length > 0) return players;
  const tries = [...new Set([Math.ceil(query.length * 0.75), Math.max(3, Math.ceil(query.length / 2))])].filter((n) => n >= 3 && n < query.length);
  for (const n of tries) {
    const { players: more } = await search(query.slice(0, n)).catch(() => ({ players: [] as Found[] }));
    const close = fuzzyRank(query, more, (p) => [p.name], (p) => p.name, 50);
    if (close.length > 0) return close;
  }
  return [];
}
