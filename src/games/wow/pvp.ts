import { cacheLife } from "next/cache";
import { getBlizzardCharacter, getPvpLeaderboard, isSpecBracket, token, type PvpBracketId, type PvpEntry } from "@/games/wow/blizzard";

export type PvpPlayer = { name: string; realmSlug: string; rating: number; rank: number; played: number; won: number; faction: string };
/** games and winRate: season matches of the sampled players (winRate null under MIN_GAMES matches); horde: share of Horde players, null when the ladder gives no faction. */
export type PvpSpec = { cls: string; spec: string; n: number; share: number; tier: "S" | "A" | "B" | "C"; players: PvpPlayer[]; games: number; winRate: number | null; horde: number | null };
export const MIN_GAMES = 100;
/** Rating floors that can be asked for. */
export const PVP_FLOORS = [0, 1400, 1800, 2000, 2150, 2400, 2600, 2800] as const;
/** The floors worth offering for a sample: only those above its lowest rating (the sample is the top of the ladder, so a low floor changes nothing) and still leaving at least `keep` players. Pure. */
export function offeredFloors(u: { minRating: number; specs: PvpSpec[] }, keep = 20): number[] {
  const ratings = u.specs.flatMap((s) => s.players.map((p) => p.rating));
  return PVP_FLOORS.filter((f) => f > 0 && f > u.minRating && ratings.filter((r) => r >= f).length >= keep);
}
type Known = PvpEntry & { cls: string; spec: string };

/** Spec usage among the top of a ladder, with a tier by rank (top 15 % S, next 25 % A, next 30 % B, the rest C). It shows what the best play, not raw power. Pure. */
export function pvpUsage(list: Known[]): PvpSpec[] {
  const by = new Map<string, { cls: string; spec: string; players: PvpPlayer[] }>();
  for (const e of list) {
    const k = `${e.cls}|${e.spec}`;
    const cur = by.get(k) ?? { cls: e.cls, spec: e.spec, players: [] };
    cur.players.push({ name: e.name, realmSlug: e.realmSlug, rating: e.rating, rank: e.rank, played: e.played, won: e.won, faction: e.faction });
    by.set(k, cur);
  }
  const all = [...by.values()].sort((a, b) => b.players.length - a.players.length || Math.min(...a.players.map((p) => p.rank)) - Math.min(...b.players.map((p) => p.rank)));
  return all.map((x, i) => {
    const f = all.length > 1 ? i / all.length : 0;
    const games = x.players.reduce((s, p) => s + p.played, 0);
    const won = x.players.reduce((s, p) => s + p.won, 0);
    const sided = x.players.filter((p) => p.faction === "HORDE" || p.faction === "ALLIANCE");
    return {
      cls: x.cls, spec: x.spec, n: x.players.length, share: list.length ? x.players.length / list.length : 0, tier: f < 0.15 ? "S" : f < 0.4 ? "A" : f < 0.7 ? "B" : "C",
      players: x.players.sort((a, b) => a.rank - b.rank), games, winRate: games >= MIN_GAMES ? won / games : null,
      horde: sided.length ? sided.filter((p) => p.faction === "HORDE").length / sided.length : null,
    };
  });
}

/** The same usage restricted to players at or above a rating floor (recomputed from the cached sample, no new read). Pure. */
export function withFloor(u: { players: number; minRating: number; specs: PvpSpec[] }, floor: number): { players: number; minRating: number; specs: PvpSpec[] } {
  if (floor <= 0) return u;
  const list = u.specs.flatMap((s) => s.players.filter((p) => p.rating >= floor).map((p) => ({ ...p, cls: s.cls, spec: s.spec })));
  if (list.length === 0) return { players: 0, minRating: floor, specs: [] };
  return { players: list.length, minRating: Math.min(...list.map((p) => p.rating)), specs: pvpUsage(list) };
}

/** How many of the best players a tier list reads: the whole top of the ladder, not only the first few. */
export const PVP_SAMPLE = 300;
/** Shuffle and Blitz come with their spec, so a larger sample costs no extra call. */
export const PVP_SAMPLE_SPEC = 500;

/**
 * Class and spec of the best players of a ladder. Shuffle and Blitz ladders are per spec, so class and spec come with
 * each entry (top 500 by rating). The others have no class: each of the top 300 gets its public summary read, 20 at a
 * time (cached for hours). English names, the ones the icons are keyed by. Null when the ladder is unreachable.
 */
type Usage = { players: number; minRating: number; specs: PvpSpec[]; /** Blizzard PvP season and when the ladder was read (ms). */ season: number; at: number };
/** Last good result per ladder, served when a later read fails. Per server process. */
const lastUsage = new Map<string, Usage>();

export async function getPvpSpecUsage(bracket: PvpBracketId, region = "eu"): Promise<Usage | null> {
  "use cache: remote";
  const lb = await getPvpLeaderboard(bracket, region, "en_GB", isSpecBracket(bracket) ? PVP_SAMPLE_SPEC : PVP_SAMPLE);
  if (!lb || lb.entries.length === 0) {
    cacheLife({ stale: 0, revalidate: 20, expire: 60 });
    return lastUsage.get(`${bracket}|${region}`) ?? null;
  }
  let known: Known[];
  if (isSpecBracket(bracket)) {
    known = lb.entries.flatMap((e) => (e.cls && e.spec ? [{ ...e, cls: e.cls, spec: e.spec }] : []));
  } else {
    known = [];
    for (let i = 0; i < lb.entries.length; i += 20) {
      const chunk = lb.entries.slice(i, i + 20);
      const read = await Promise.all(chunk.map(async (e) => ({ e, c: await getBlizzardCharacter(region, e.realmSlug, e.name, "en_GB") })));
      known.push(...read.flatMap(({ e, c }) => (c?.cls && c.spec ? [{ ...e, cls: c.cls, spec: c.spec }] : [])));
    }
  }
  if (known.length < 5) {
    cacheLife({ stale: 0, revalidate: 20, expire: 60 });
    return lastUsage.get(`${bracket}|${region}`) ?? null;
  }
  cacheLife("hours");
  const done = { players: known.length, minRating: Math.min(...known.map((k) => k.rating)), specs: pvpUsage(known), season: lb.season, at: lb.at };
  lastUsage.set(`${bracket}|${region}`, done);
  return done;
}

export type SpecLadderEntry = { name: string; realmSlug: string; rating: number; rank: number };

/**
 * The ladder of ONE spec in Solo Shuffle or Blitz (those ladders exist per spec, so a spec always has its players), best 50.
 * Two reads (season, ladder), one small cache entry per spec kept for hours. Null when unreachable or when the spec has no ladder.
 */
export async function getPvpSpecLadder(bracket: "shuffle" | "blitz", cls: string, spec: string): Promise<SpecLadderEntry[] | null> {
  "use cache: remote";
  const t = await token();
  if (!t) return null;
  const slug = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "");
  try {
    const get = async <T>(path: string): Promise<T | null> => {
      const r = await fetch(`https://eu.api.blizzard.com/data/wow/${path}?namespace=dynamic-eu`, { headers: { Authorization: `Bearer ${t}` } });
      return r.ok ? ((await r.json()) as T) : null;
    };
    const idx = await get<{ current_season?: { id?: number } }>("pvp-season/index");
    const id = idx?.current_season?.id;
    if (!id) throw new Error("Blizzard PvP season unreadable");
    const lb = await get<{ entries?: { character?: { name?: string; realm?: { slug?: string } }; rank?: number; rating?: number }[] }>(`pvp-season/${id}/pvp-leaderboard/${bracket}-${slug(cls)}-${slug(spec)}`);
    const out = (lb?.entries ?? []).flatMap((e, i) => (e.character?.name && e.character.realm?.slug ? [{ name: e.character.name, realmSlug: e.character.realm.slug, rating: e.rating ?? 0, rank: e.rank ?? i + 1 }] : [])).slice(0, 50);
    if (out.length === 0) throw new Error(`Blizzard has no ${bracket} ladder for ${spec} ${cls}`);
    cacheLife("hours");
    return out;
  } catch (e) {
    console.error(e);
    cacheLife("minutes");
    return null;
  }
}
