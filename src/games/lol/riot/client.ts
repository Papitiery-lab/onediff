import { cacheLife } from "next/cache";
import { PLATFORMS, type Platform } from "./regions";
import type { RawMatch } from "./match";
import { getDb } from "@/core/db";
import { loadStoredMatch, loadStoredMatches, saveMatch } from "./match-store";

// Riot Games API (account-v1, summoner-v4, league-v4, match-v5).
// The key lives only in Vercel (RIOT_API_KEY), never in the code or the chat.
// A personal or development key may not be used on a public site: the module
// stays off until Riot grants a production key.
// https://developer.riotgames.com/apis

/**
 * The key as pasted in Vercel: a paste can carry spaces, quotes or the key several times on several lines
 * (10/12: five copies broke every call with "invalid header value"). Only the first RGAPI token counts.
 */
export const riotKey = (): string | null => {
  const raw = process.env.RIOT_API_KEY ?? "";
  return raw.match(/RGAPI-[A-Za-z0-9-]+/)?.[0] ?? (raw.trim().split(/\s+/)[0]?.replace(/^["']|["']$/g, "") || null);
};
export const hasRiotKey = () => !!riotKey();

export class RiotError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * One Riot call. On a 429 (limit of the personal key: 100 per 2 minutes, 20 per second) Riot says how long to wait
 * in Retry-After: a short wait (up to 4 s) is honoured once, a longer one is reported to the visitor.
 */
export async function riot<T>(host: string, path: string, retried = false): Promise<T | null> {
  const key = riotKey();
  if (!key) throw new RiotError(0, "Pas de clé Riot");
  const res = await fetch(`https://${host}.api.riotgames.com${path}`, {
    cache: "no-store",
    headers: { "X-Riot-Token": key, "User-Agent": "1DIFF (site non commercial)" },
  });
  if (res.status === 404) return null;
  if (res.status === 429) {
    const wait = Number(res.headers.get("retry-after") ?? "");
    if (!retried && wait > 0 && wait <= 4) {
      await sleep(wait * 1000 + 100);
      return riot<T>(host, path, true);
    }
    throw new RiotError(429, "Trop de demandes à Riot, réessaie dans une minute.");
  }
  if (res.status === 401 || res.status === 403) throw new RiotError(res.status, "La clé Riot est refusée (expirée ou invalide).");
  if (!res.ok) throw new RiotError(res.status, `Riot a répondu ${res.status}.`);
  return (await res.json()) as T;
}

export type Account = { puuid: string; gameName: string; tagLine: string };
export type Summoner = { profileIconId: number; summonerLevel: number };
export type RankEntry = {
  queueType: "RANKED_SOLO_5x5" | "RANKED_FLEX_SR" | string;
  tier: string;
  rank: string;
  leaguePoints: number;
  wins: number;
  losses: number;
};

export async function getAccount(platform: Platform, gameName: string, tagLine: string): Promise<Account | null> {
  "use cache";
  cacheLife("hours");
  const region = PLATFORMS[platform].region;
  return riot<Account>(region, `/riot/account/v1/accounts/by-riot-id/${encodeURIComponent(gameName)}/${encodeURIComponent(tagLine)}`);
}

export type LadderEntry = { puuid: string; leaguePoints: number; wins: number; losses: number };

/** The best solo/duo players of a server (Challenger), highest points first. */
export async function getChallengers(platform: Platform): Promise<LadderEntry[]> {
  "use cache";
  cacheLife("hours");
  const l = await riot<{ entries?: LadderEntry[] }>(platform, `/lol/league/v4/challengerleagues/by-queue/RANKED_SOLO_5x5`);
  return (l?.entries ?? []).sort((a, b) => b.leaguePoints - a.leaguePoints);
}

export async function getAccountByPuuid(platform: Platform, puuid: string): Promise<Account | null> {
  "use cache";
  cacheLife("days");
  return riot<Account>(PLATFORMS[platform].region, `/riot/account/v1/accounts/by-puuid/${puuid}`);
}

export async function getSummoner(platform: Platform, puuid: string): Promise<Summoner | null> {
  "use cache";
  cacheLife("hours");
  return riot<Summoner>(platform, `/lol/summoner/v4/summoners/by-puuid/${puuid}`);
}

export async function getRanks(platform: Platform, puuid: string): Promise<RankEntry[]> {
  "use cache";
  cacheLife("minutes");
  return (await riot<RankEntry[]>(platform, `/lol/league/v4/entries/by-puuid/${puuid}`)) ?? [];
}

export async function getMatchIds(platform: Platform, puuid: string, count = 10, queue: number | null = null, start = 0): Promise<string[]> {
  "use cache";
  cacheLife("minutes");
  const region = PLATFORMS[platform].region;
  const q = queue ? `&queue=${queue}` : "";
  return (await riot<string[]>(region, `/lol/match/v5/matches/by-puuid/${puuid}/ids?start=${start}&count=${count}${q}`)) ?? [];
}

/** A finished game never changes: it is kept as long as the cache allows. */
export async function getMatch(platform: Platform, matchId: string): Promise<RawMatch | null> {
  "use cache";
  cacheLife("max");
  const db = await getDb().catch(() => null);
  const stored = db ? await loadStoredMatch(db, matchId).catch(() => null) : null;
  if (stored) return stored;
  const region = PLATFORMS[platform].region;
  const m = await riot<RawMatch>(region, `/lol/match/v5/matches/${encodeURIComponent(matchId)}`);
  const trimmed = m && trimMatch(m);
  if (db && trimmed) await saveMatch(db, matchId, trimmed).catch(() => undefined);
  return trimmed;
}

/**
 * Several games at once: one database query for the ones already stored, Riot (in parallel) only for the missing ones.
 * Order follows `ids`; a game Riot does not have is left out.
 */
export async function getMatches(platform: Platform, ids: string[]): Promise<RawMatch[]> {
  const db = await getDb().catch(() => null);
  const stored = db ? await loadStoredMatches(db, ids).catch(() => new Map<string, RawMatch>()) : new Map<string, RawMatch>();
  const region = PLATFORMS[platform].region;
  const out = await Promise.all(
    ids.map(async (id) => {
      const hit = stored.get(id);
      if (hit) return hit;
      const m = await riot<RawMatch>(region, `/lol/match/v5/matches/${encodeURIComponent(id)}`);
      const trimmed = m && trimMatch(m);
      if (db && trimmed) await saveMatch(db, id, trimmed).catch(() => undefined);
      return trimmed;
    }),
  );
  return out.filter((m): m is RawMatch => !!m);
}

const KEEP = [
  "puuid", "riotIdGameName", "riotIdTagline", "championId", "championName", "champLevel", "teamId", "teamPosition", "win",
  "kills", "deaths", "assists", "totalMinionsKilled", "neutralMinionsKilled", "goldEarned", "totalDamageDealtToChampions",
  "visionScore", "item0", "item1", "item2", "item3", "item4", "item5", "item6", "summoner1Id", "summoner2Id", "perks",
  // Added 10/12 for the full game analysis (a game cached before has none of them: every one is optional).
  "totalDamageTaken", "damageSelfMitigated", "totalHealsOnTeammates", "timeCCingOthers", "damageDealtToObjectives",
  "damageDealtToTurrets", "turretTakedowns", "dragonKills", "baronKills", "wardsPlaced", "wardsKilled", "visionWardsBoughtInGame",
  "firstBloodKill", "largestMultiKill", "pentaKills", "quadraKills", "doubleKills", "tripleKills", "totalTimeSpentDead",
  "placement", "subteamPlacement", "playerSubteamId",
] as const;

/** Only what 1DIFF shows: a raw game is large (timelines of challenges, pings…). */
export function trimMatch(m: RawMatch): RawMatch {
  const { gameCreation, gameDuration, gameEndTimestamp, queueId, gameVersion } = m.info;
  return {
    metadata: { matchId: m.metadata.matchId },
    info: {
      gameCreation,
      gameDuration,
      gameEndTimestamp,
      queueId,
      gameVersion,
      teams: m.info.teams?.map((t) => ({ teamId: t.teamId, win: t.win, bans: t.bans, objectives: t.objectives })),
      participants: m.info.participants.map(
        (p) => Object.fromEntries(KEEP.map((k) => [k, p[k]])) as unknown as RawMatch["info"]["participants"][number],
      ),
    },
  };
}

export type LiveParticipant = { puuid: string; teamId: number; championId: number; riotId?: string; spell1Id: number; spell2Id: number };
export type LiveGame = {
  gameId: number;
  gameStartTime: number;
  gameLength: number;
  gameQueueConfigId: number;
  gameMode: string;
  participants: LiveParticipant[];
  bannedChampions?: { championId: number; teamId: number; pickTurn: number }[];
};

/** The game a player is playing right now (spectator-v5), or null when they are not in a game. A few seconds of cache: it changes fast. */
export async function getLiveGame(platform: Platform, puuid: string): Promise<LiveGame | null> {
  "use cache";
  cacheLife("seconds");
  return riot<LiveGame>(platform, `/lol/spectator/v5/active-games/by-summoner/${puuid}`);
}
