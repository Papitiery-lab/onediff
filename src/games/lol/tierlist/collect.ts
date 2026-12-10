import { PLATFORMS, type Platform } from "../riot/regions";
import { patchOf, type TierMatch } from "./stats";

// One collection run: pick ranked players from Emerald to Challenger, read their
// latest solo/duo games, and hand back the ones not counted yet. Uses the Riot
// production key (league-v4 and match-v5); the caller stores the counts.

/** GET a Riot API path on a host (platform or region): JSON, or null on 404. */
export type RiotGet = <T>(host: string, path: string) => Promise<T | null>;

type LeagueEntry = { puuid?: string };
type ApexLeague = { entries?: LeagueEntry[] };

const QUEUE = "RANKED_SOLO_5x5";
const LOW = ["IRON", "BRONZE", "SILVER", "GOLD", "PLATINUM", "EMERALD", "DIAMOND"] as const;
const DIVISIONS = ["I", "II", "III", "IV"] as const;
const APEX = [
  ["challengerleagues", "CHALLENGER"],
  ["grandmasterleagues", "GRANDMASTER"],
  ["masterleagues", "MASTER"],
] as const;

export type CollectOptions = {
  platform: Platform;
  /** Current patch, like "16.23": older games are skipped. */
  patch: string;
  get: RiotGet;
  /** Ids already counted (from the database). */
  known: (ids: string[]) => Promise<Set<string>>;
  /** Stop asking for new games after this time (ms since epoch). */
  deadline: number;
  now: number;
  players?: number;
  random?: () => number;
};

export type Sampled = { puuid: string; tier: string };
export type CollectResult = { platform: Platform; players: number; matches: TierMatch[]; skipped: number };

const shuffle = <T,>(xs: T[], random: () => number) => {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/** Ranked players of the platform: one random division (Iron to Diamond) and one apex league, each tagged with its rank. */
export async function samplePlayers(o: CollectOptions): Promise<Sampled[]> {
  const random = o.random ?? Math.random;
  const tier = LOW[Math.floor(random() * LOW.length)];
  const division = DIVISIONS[Math.floor(random() * DIVISIONS.length)];
  const page = 1 + Math.floor(random() * 5);
  const [apex, apexTier] = APEX[Math.floor(random() * APEX.length)];
  const [entries, league] = await Promise.all([
    o.get<LeagueEntry[]>(o.platform, `/lol/league/v4/entries/${QUEUE}/${tier}/${division}?page=${page}`),
    o.get<ApexLeague>(o.platform, `/lol/league/v4/${apex}/by-queue/${QUEUE}`),
  ]);
  const seen = new Set<string>();
  const out: Sampled[] = [];
  for (const [list, t] of [[entries ?? [], tier], [league?.entries ?? [], apexTier]] as const) {
    for (const e of list) if (e.puuid && !seen.has(e.puuid)) (seen.add(e.puuid), out.push({ puuid: e.puuid, tier: t }));
  }
  return shuffle(out, random).slice(0, o.players ?? 40);
}

/** Runs tasks with at most `limit` at once. */
async function pool<T, R>(items: T[], limit: number, fn: (x: T) => Promise<R>): Promise<R[]> {
  const out: R[] = [];
  let i = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (i < items.length) {
        const x = items[i++];
        out.push(await fn(x));
      }
    }),
  );
  return out;
}

export async function collect(o: CollectOptions): Promise<CollectResult> {
  const region = PLATFORMS[o.platform].region;
  const players = await samplePlayers(o);
  // Two weeks back is enough for one patch.
  const since = Math.floor(o.now / 1000) - 14 * 24 * 3600;
  const tierOf = new Map<string, string>();
  const idLists = await pool(players, 5, (pl) =>
    Date.now() > o.deadline
      ? Promise.resolve([] as string[])
      : o.get<string[]>(region, `/lol/match/v5/matches/by-puuid/${pl.puuid}/ids?queue=420&type=ranked&startTime=${since}&count=20`).then((x) => {
          for (const id of x ?? []) if (!tierOf.has(id)) tierOf.set(id, pl.tier);
          return x ?? [];
        }),
  );
  const ids = [...new Set(idLists.flat())];
  const known = await o.known(ids);
  const todo = ids.filter((id) => !known.has(id));
  let skipped = 0;
  const matches: TierMatch[] = [];
  await pool(todo, 8, async (id) => {
    if (Date.now() > o.deadline) return;
    const m = await o.get<TierMatch>(region, `/lol/match/v5/matches/${encodeURIComponent(id)}`);
    if (!m) return;
    if (patchOf(m.info.gameVersion) !== o.patch) skipped++;
    matches.push({ ...m, tier: tierOf.get(id) });
  });
  return { platform: o.platform, players: players.length, matches, skipped };
}

/** Riot GET with the production key; waits and retries once on 429. */
export function riotGet(key: string): RiotGet {
  return async function get<T>(host: string, path: string, retry = true): Promise<T | null> {
    const res = await fetch(`https://${host}.api.riotgames.com${path}`, {
      cache: "no-store",
      headers: { "X-Riot-Token": key, "User-Agent": "1DIFF (site non commercial)" },
    });
    if (res.status === 404) return null;
    if (res.status === 429 && retry) {
      const wait = Math.min(Number(res.headers.get("Retry-After") ?? "5"), 20);
      await new Promise((r) => setTimeout(r, wait * 1000));
      return (get as (h: string, p: string, r: boolean) => Promise<T | null>)(host, path, false);
    }
    if (!res.ok) throw new Error(`Riot ${res.status} sur ${path.split("?")[0]}`);
    return (await res.json()) as T;
  } as RiotGet;
}
