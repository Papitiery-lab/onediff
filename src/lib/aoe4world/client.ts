import { cacheLife } from "next/cache";
import type { Game, GameSummary, GamesPage, Player, PlayerSearchResult } from "./types";

const BASE = "https://aoe4world.com";

// aoe4world asks clients to name themselves and give a contact in the User-Agent.
const USER_AGENT =
  process.env.AOE4WORLD_USER_AGENT ?? "ReplayLab/0.1 (+https://github.com/Papitiery-lab/replay-lab)";

export class Aoe4WorldError extends Error {
  constructor(
    public status: number,
    url: string,
  ) {
    super(`aoe4world ${status} on ${url}`);
  }
}

async function getJson<T>(path: string): Promise<T> {
  const url = `${BASE}${path}`;
  const res = await fetch(url, { headers: { "User-Agent": USER_AGENT, Accept: "application/json" } });
  if (!res.ok) throw new Aoe4WorldError(res.status, url);
  return (await res.json()) as T;
}

export async function searchPlayers(query: string): Promise<PlayerSearchResult> {
  "use cache";
  cacheLife("minutes");
  return getJson(`/api/v0/players/search?query=${encodeURIComponent(query)}`);
}

export async function getPlayer(profileId: number): Promise<Player> {
  "use cache";
  cacheLife("minutes");
  return getJson(`/api/v0/players/${profileId}`);
}

export async function getPlayerGames(profileId: number, limit = 20): Promise<GamesPage> {
  "use cache";
  cacheLife("minutes");
  return getJson(`/api/v0/players/${profileId}/games?limit=${limit}`);
}

export async function getGame(profileId: number, gameId: number): Promise<Game> {
  "use cache";
  cacheLife("days");
  return getJson(`/api/v0/players/${profileId}/games/${gameId}`);
}

/**
 * Detailed game summary (age-ups, build order, resources every 20 s, kills, APM).
 *
 * WARNING: this is the route the aoe4world website uses for its own game pages,
 * not part of the documented API. Ask aoe4world for permission before relying on
 * it in production. A finished game never changes, so it is cached for days.
 */
export async function getGameSummary(profileId: number, gameId: number): Promise<GameSummary> {
  "use cache";
  cacheLife("days");
  return getJson(`/players/${profileId}/games/${gameId}/summary?camelize=true`);
}

