import { cacheLife } from "next/cache";
import { getBlizzardCharacter, getPvpLeaderboard, isSpecBracket, type PvpBracketId, type PvpEntry } from "@/games/wow/blizzard";

export type PvpPlayer = { name: string; realmSlug: string; rating: number; rank: number };
export type PvpSpec = { cls: string; spec: string; n: number; share: number; tier: "S" | "A" | "B" | "C"; players: PvpPlayer[] };
type Known = PvpEntry & { cls: string; spec: string };

/** Spec usage among the top of a ladder, with a tier by rank (top 15 % S, next 25 % A, next 30 % B, the rest C). It shows what the best play, not raw power. Pure. */
export function pvpUsage(list: Known[]): PvpSpec[] {
  const by = new Map<string, { cls: string; spec: string; players: PvpPlayer[] }>();
  for (const e of list) {
    const k = `${e.cls}|${e.spec}`;
    const cur = by.get(k) ?? { cls: e.cls, spec: e.spec, players: [] };
    cur.players.push({ name: e.name, realmSlug: e.realmSlug, rating: e.rating, rank: e.rank });
    by.set(k, cur);
  }
  const all = [...by.values()].sort((a, b) => b.players.length - a.players.length || Math.min(...a.players.map((p) => p.rank)) - Math.min(...b.players.map((p) => p.rank)));
  return all.map((x, i) => {
    const f = all.length > 1 ? i / all.length : 0;
    return { cls: x.cls, spec: x.spec, n: x.players.length, share: list.length ? x.players.length / list.length : 0, tier: f < 0.15 ? "S" : f < 0.4 ? "A" : f < 0.7 ? "B" : "C", players: x.players.sort((a, b) => a.rank - b.rank) };
  });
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
export async function getPvpSpecUsage(bracket: PvpBracketId, region = "eu"): Promise<{ players: number; minRating: number; specs: PvpSpec[] } | null> {
  "use cache: remote";
  const lb = await getPvpLeaderboard(bracket, region, "en_GB", isSpecBracket(bracket) ? PVP_SAMPLE_SPEC : PVP_SAMPLE);
  if (!lb || lb.entries.length === 0) {
    cacheLife("minutes");
    return null;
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
    cacheLife("minutes");
    return null;
  }
  cacheLife("hours");
  return { players: known.length, minRating: Math.min(...known.map((k) => k.rating)), specs: pvpUsage(known) };
}
