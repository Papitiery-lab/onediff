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

/** Riot answered 429 and the wait is too long for this run: stop cleanly, the next run continues. */
export class RiotLimited extends Error {
  constructor(public retryAfter: number) {
    super(`Riot limit (retry after ${retryAfter}s)`);
  }
}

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
  /** Most games read in one round: small rounds are saved one by one, so a limit hit never loses the work done. */
  maxMatches?: number;
  random?: () => number;
};

export type Sampled = { puuid: string; tier: string };
export type CollectResult = { platform: Platform; players: number; matches: TierMatch[]; skipped: number; limited?: boolean };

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
  return shuffle(out, random).slice(0, o.players ?? 8);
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
  let limited = false;
  const safe = async <T,>(f: () => Promise<T>, fallback: T): Promise<T> => {
    try {
      return await f();
    } catch (e) {
      if (e instanceof RiotLimited) {
        limited = true;
        return fallback;
      }
      throw e;
    }
  };
  const players = await safe(() => samplePlayers(o), [] as Sampled[]);
  // Two weeks back is enough for one patch.
  const since = Math.floor(o.now / 1000) - 14 * 24 * 3600;
  const tierOf = new Map<string, string>();
  const idLists = await pool(players, 3, (pl) =>
    Date.now() > o.deadline || limited
      ? Promise.resolve([] as string[])
      : safe(
          () =>
            o.get<string[]>(region, `/lol/match/v5/matches/by-puuid/${pl.puuid}/ids?queue=420&type=ranked&startTime=${since}&count=10`).then((x) => {
              for (const id of x ?? []) if (!tierOf.has(id)) tierOf.set(id, pl.tier);
              return x ?? [];
            }),
          [] as string[],
        ),
  );
  const ids = [...new Set(idLists.flat())];
  const known = limited ? new Set<string>() : await o.known(ids);
  const todo = ids.filter((id) => !known.has(id)).slice(0, o.maxMatches ?? 40);
  let skipped = 0;
  const matches: TierMatch[] = [];
  await pool(todo, 3, async (id) => {
    if (Date.now() > o.deadline || limited) return;
    const m = await safe(() => o.get<TierMatch>(region, `/lol/match/v5/matches/${encodeURIComponent(id)}`), null);
    if (!m) return;
    if (patchOf(m.info.gameVersion) !== o.patch) skipped++;
    matches.push({ ...m, tier: tierOf.get(id) });
  });
  return { platform: o.platform, players: players.length, matches, skipped, limited };
}

/**
 * Riot GET made for a PERSONAL key (100 requests per 2 minutes per region, 20 per second): calls to one host are spaced
 * (default 1.3 s), a 429 waits for Retry-After and tries again, and a wait that is too long (past `maxWaitMs`) throws
 * RiotLimited so the run stops cleanly and the next one resumes (known games are never read twice).
 */
export function riotGet(key: string, opts: { spacingMs?: number; maxWaitMs?: number; sleep?: (ms: number) => Promise<void> } = {}): RiotGet {
  const spacing = opts.spacingMs ?? 1300;
  const maxWait = opts.maxWaitMs ?? 30_000;
  const sleep = opts.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  const nextFree = new Map<string, number>();
  /** Reserves the next slot of a host: concurrent callers queue one behind the other. */
  const slot = async (host: string) => {
    const at = Math.max(Date.now(), nextFree.get(host) ?? 0);
    nextFree.set(host, at + spacing);
    if (at > Date.now()) await sleep(at - Date.now());
  };
  return async function get<T>(host: string, path: string, attempt = 0): Promise<T | null> {
    await slot(host);
    const res = await fetch(`https://${host}.api.riotgames.com${path}`, {
      cache: "no-store",
      headers: { "X-Riot-Token": key, "User-Agent": "1DIFF (site non commercial)" },
    });
    if (res.status === 404) return null;
    if (res.status === 429) {
      const retryAfter = Number(res.headers.get("Retry-After") ?? "5") || 5;
      if (attempt >= 2 || retryAfter * 1000 > maxWait) throw new RiotLimited(retryAfter);
      // The whole host waits, not only this call.
      nextFree.set(host, Math.max(nextFree.get(host) ?? 0, Date.now() + retryAfter * 1000));
      return (get as (h: string, p: string, a: number) => Promise<T | null>)(host, path, attempt + 1);
    }
    if (!res.ok) throw new Error(`Riot ${res.status} sur ${path.split("?")[0]}`);
    return (await res.json()) as T;
  } as RiotGet;
}
