import { cacheLife } from "next/cache";
import {
  currentSeason,
  rankSearchHits,
  toLadderRows,
  toMatchLines,
  toSearchHits,
  toSeasonTeams,
  mainRace,
  matchupTable,
  REGIONS,
  type MatchupCell,
  characterName,
  leagueOf,
  type LadderRow,
  type MatchLine,
  type RawDistinctCharacter,
  type RawMatch,
  type RawSeason,
  type RawTeam,
  type Region,
  type SearchHit,
  type SeasonTeam,
  type Race,
  type League,
  type Pro,
} from "./model";

// SC2 Pulse public API (https://sc2pulse.nephest.com/sc2, docs at /sc2/doc/swagger-ui).
// Free for non-commercial use when SC2 Pulse is credited with a link; token bucket of about 4 requests a second.
// Every call is cached, so a page view rarely reaches SC2 Pulse.
export const PULSE = "https://sc2pulse.nephest.com/sc2";
const API = `${PULSE}/api`;
const USER_AGENT = "1DIFF/0.1 (https://onediff.app; github.com/Papitiery-lab/replay-lab)";

async function pulse<T>(path: string, params: Record<string, string | number>): Promise<T> {
  const q = new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)]));
  const res = await fetch(`${API}/${path}?${q}`, { headers: { "User-Agent": USER_AGENT, Accept: "application/json" } });
  if (!res.ok) throw new Error(`SC2 Pulse ${res.status} on ${path}`);
  return (await res.json()) as T;
}

/** Characters whose name, BattleTag or pro nickname matches. Null when SC2 Pulse can't be reached. */
export async function searchPlayers(query: string): Promise<SearchHit[] | null> {
  "use cache: remote";
  const q = query.trim();
  if (q.length < 2) return [];
  try {
    const raw = await pulse<RawDistinctCharacter[]>("characters", { query: q });
    cacheLife("hours");
    return rankSearchHits(toSearchHits(raw), q).slice(0, 40);
  } catch (e) {
    console.error(e);
    cacheLife("minutes");
    return null;
  }
}

export type ProDetails = Pro & { name: string | null; earnings: number | null; links: { type: string; url: string }[] };

export type PlayerProfile = {
  id: number;
  name: string;
  region: string;
  race: Race | null;
  ratingMax: number;
  leagueMax: League | null;
  games: number;
  rating: number | null;
  pro: ProDetails | null;
  teams: SeasonTeam[];
  matches: MatchLine[];
};

type RawEntities = {
  characters?: RawDistinctCharacter[];
  proPlayers?: {
    proPlayer: { id: number; nickname: string; name?: string | null; country?: string | null; earnings?: number | null };
    proTeam?: { name?: string | null; shortName?: string | null } | null;
    links?: { type: string; url: string }[];
  }[];
};

/** Links shown on a pro's profile, in this order. */
const PRO_LINKS = ["LIQUIPEDIA", "TWITCH", "YOUTUBE", "ALIGULAC", "TWITTER"];

/** A player's page: the character, its 1v1 seasons and its last 1v1 games. "missing" for an unknown id, null when SC2 Pulse is down. */
export async function getPlayer(id: number): Promise<PlayerProfile | "missing" | null> {
  "use cache: remote";
  try {
    const [entities, teams, matches] = await Promise.all([
      pulse<RawEntities>("entities", { characterId: id }),
      pulse<RawTeam[]>("character-teams", { characterId: id, queue: "LOTV_1V1", limit: 40 }),
      pulse<{ result: RawMatch[] }>("character-matches", { characterId: id, type: "_1V1", limit: 25 }),
    ]);
    const c = entities.characters?.[0];
    if (!c) {
      cacheLife("hours");
      return "missing";
    }
    const m = c.members;
    let pro: ProDetails | null = null;
    if (m.proId) {
      const p = (await pulse<RawEntities>("entities", { proPlayerId: m.proId }).catch(() => null))?.proPlayers?.[0];
      pro = {
        id: m.proId,
        nickname: p?.proPlayer.nickname ?? m.proNickname ?? "",
        team: p?.proTeam?.name ?? m.proTeam ?? null,
        country: p?.proPlayer.country ?? null,
        name: p?.proPlayer.name ?? null,
        earnings: p?.proPlayer.earnings ?? null,
        links: (p?.links ?? [])
          .filter((l) => PRO_LINKS.includes(l.type) && /^https?:\/\//.test(l.url))
          .sort((a, b) => PRO_LINKS.indexOf(a.type) - PRO_LINKS.indexOf(b.type)),
      };
    }
    const seasons = toSeasonTeams(teams);
    // Ratings move with every game: a quarter of an hour is fresh enough and spares SC2 Pulse.
    cacheLife({ stale: 300, revalidate: 900, expire: 86400 });
    return {
      id,
      name: characterName(m.character.name),
      region: m.character.region,
      race: seasons[0]?.race ?? mainRace(m.raceGames),
      ratingMax: c.ratingMax,
      leagueMax: leagueOf(c.leagueMax),
      games: c.totalGamesPlayed,
      rating: c.currentStats?.rating ?? null,
      pro,
      teams: seasons,
      matches: toMatchLines(matches.result ?? [], id),
    };
  } catch (e) {
    console.error(e);
    cacheLife("minutes");
    return null;
  }
}

/** The season running now in a region (Battle.net number). */
export async function seasonNow(region: Region): Promise<number | null> {
  "use cache: remote";
  cacheLife("hours");
  try {
    return currentSeason(await pulse<RawSeason[]>("seasons", {}), region);
  } catch (e) {
    console.error(e);
    return null;
  }
}

export type Ladder = { region: Region; season: number; rows: LadderRow[] };

/** The 1v1 Grandmaster ladder of a region (top 100 by rating). Null when SC2 Pulse can't be reached. */
export async function getLadder(region: Region): Promise<Ladder | null> {
  "use cache: remote";
  try {
    const season = await seasonNow(region);
    if (!season) throw new Error("SC2 Pulse: no season");
    const raw = await pulse<{ result: RawTeam[] }>("teams", {
      queue: "LOTV_1V1",
      teamType: "ARRANGED",
      season,
      region,
      league: "GRANDMASTER",
    });
    cacheLife({ stale: 600, revalidate: 1800, expire: 86400 });
    return { region, season, rows: toLadderRows(raw.result ?? []).sort((a, b) => b.rating - a.rating).map((r, i) => ({ ...r, rank: i + 1 })) };
  } catch (e) {
    console.error(e);
    cacheLife("minutes");
    return null;
  }
}

/**
 * Race against race among the best players: the last 1v1 games of the top Grandmasters of each region.
 * About 70 requests, spread by the SC2 Pulse client's own pace, cached for hours. null when SC2 Pulse is down.
 */
export async function getMatchups(): Promise<{ cells: Record<string, MatchupCell>; games: number; players: number } | null> {
  "use cache: remote";
  try {
    const ladders = (await Promise.all(REGIONS.map((r) => getLadder(r)))).filter((l) => l !== null);
    const ids = [...new Set(ladders.flatMap((l) => l.rows.slice(0, 24).map((r) => r.id)))];
    const lines: Parameters<typeof matchupTable>[0] = [];
    for (let i = 0; i < ids.length; i += 6) {
      const batch = await Promise.all(
        ids.slice(i, i + 6).map(async (id) => {
          const m = await pulse<{ result: RawMatch[] }>("character-matches", { characterId: id, type: "_1V1", limit: 25 }).catch(() => null);
          return toMatchLines(m?.result ?? [], id).map((l) => ({ id: l.id, race: l.race, opponentRace: l.opponent?.race ?? null, result: l.result }));
        }),
      );
      lines.push(...batch.flat());
    }
    const cells = matchupTable(lines);
    const games = new Set(lines.map((l) => l.id)).size;
    if (games < 50) throw new Error("SC2 Pulse: too few games for the matchup table");
    cacheLife({ stale: 3600, revalidate: 21600, expire: 86400 });
    return { cells, games, players: ids.length };
  } catch (e) {
    console.error(e);
    cacheLife("minutes");
    return null;
  }
}
