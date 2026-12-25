import type { RankedPlayer } from "./builds";

/** WCL gives a realm name ("Hyjal", "Les Sentinelles"): the slug the profile API wants is the same text, lower case, dashed, without accents or quotes. */
export const realmSlug = (name: string) => name.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** Regions whose public profiles Blizzard's API gives (China is not one of them). */
const REGIONS = new Set(["eu", "us", "kr", "tw"]);

type Zone = { id: number; name: string; encounters: unknown[] };

/**
 * The zones worth offering, newest first. Warcraft Logs also lists each raid as a "Complete Raid" zone (one ranking for the whole run, ids above
 * 500): nearly empty, they came before the real raids and pushed them out of the list. Test-realm zones are not on the live game. Pure.
 */
export const realZones = <T extends Zone>(zones: T[]): T[] =>
  zones.filter((z) => z.encounters.length > 0 && !/\bPTR\b|\btest\b|complete raid/i.test(z.name)).sort((a, b) => b.id - a.id);

/** The zone shown first: the newest raid with several bosses (a one-boss raid ranks far fewer players), else the newest zone. Pure. */
export const defaultZone = <T extends Zone>(zones: T[]): T | undefined => zones.find((z) => z.encounters.length >= 3 && !/mythic\+/i.test(z.name)) ?? zones[0];

/** The same player ranked on several bosses, kept once, at the first place met. Pure. */
export function distinctPlayers(players: RankedPlayer[]): RankedPlayer[] {
  const seen = new Set<string>();
  return players.filter((p) => {
    const key = `${p.region}/${p.server}/${p.name}`.toLowerCase();
    return !seen.has(key) && !!seen.add(key);
  });
}

/**
 * Whose profiles to read, from one ranking per boss: every boss's first, then every boss's second, and so on, each player once. Taking the
 * best amounts of all bosses together gave the same few players of a single boss. Players without a readable profile are left out. Pure.
 */
export function raidSample(lists: RankedPlayer[][], limit = 90): { name: string; realmSlug: string; region: string }[] {
  const depth = Math.max(0, ...lists.map((l) => l.length));
  const mixed = Array.from({ length: depth }, (_, i) => lists.flatMap((l) => (l[i] ? [l[i]] : []))).flat();
  return distinctPlayers(mixed)
    .map((p) => ({ name: p.name, realmSlug: realmSlug(p.server), region: p.region.toLowerCase() }))
    .filter((p) => p.realmSlug && REGIONS.has(p.region))
    .slice(0, limit);
}
