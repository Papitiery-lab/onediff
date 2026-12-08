import { cacheLife } from "next/cache";

// Keystone.guru public API (https://keystone.guru/api/v1, no key needed, generous limits; confirmed by its developer on 07/12).
// Agreement: we read the list of popular routes of each dungeon from the API and show them ONLY through Keystone.guru's own embed.
// No copy of a route, no enemy resolution, no MDT import or export, and the source is credited next to every embed.
const API = "https://keystone.guru/api/v1";
const HEADERS = { Accept: "application/json", "User-Agent": "1DIFF (onediff.app) route list" };

/** "The Dawnbreaker" -> "thedawnbreaker": the comparison key between Raider.io's and Keystone.guru's dungeon names. */
export const routeKey = (name: string) => name.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "");

type Dungeon = { name: string; slug: string; raid: boolean };

async function getJson(path: string): Promise<unknown | null> {
  try {
    const res = await fetch(`${API}${path}`, { headers: HEADERS });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

/** The dungeons Keystone.guru knows (English name and slug). Null when unreachable. */
export async function getKeystoneDungeons(): Promise<Dungeon[] | null> {
  "use cache: remote";
  const d = (await getJson("/dungeon")) as { data?: { name?: string; slug?: string; raid?: boolean }[] } | null;
  const list = (d?.data ?? []).flatMap((x) => (x.name && x.slug && !x.raid ? [{ name: x.name, slug: x.slug, raid: false }] : []));
  if (list.length === 0) {
    cacheLife("minutes");
    return null;
  }
  cacheLife("days");
  return list;
}

export type RouteSummary = { key: string; title: string; author: string | null; pulls: number; forces: number | null; embed: string; view: string };

/** Only embed addresses of Keystone.guru itself are ever put in a frame. Pure. */
export const isKeystoneUrl = (u: unknown): u is string => typeof u === "string" && /^https:\/\/keystone\.guru\/route\/[A-Za-z0-9_\-/]+$/.test(u);

/** Reads the `data` array of a popular-routes answer. Tolerant: a route without a safe embed address is dropped. Pure. */
export function toRoutes(json: unknown): RouteSummary[] {
  const rows = (json as { data?: unknown })?.data;
  if (!Array.isArray(rows)) return [];
  return rows.flatMap((r: Record<string, unknown>): RouteSummary[] => {
    const links = (r.links ?? {}) as Record<string, unknown>;
    const embed = isKeystoneUrl(links.embed) ? links.embed : null;
    const key = typeof r.publicKey === "string" ? r.publicKey : null;
    if (!embed || !key) return [];
    const required = typeof r.enemyForcesRequired === "number" && r.enemyForcesRequired > 0 ? r.enemyForcesRequired : null;
    return [
      {
        key,
        title: typeof r.title === "string" && r.title ? r.title : key,
        author: typeof (r.author as { name?: unknown })?.name === "string" ? ((r.author as { name: string }).name) : null,
        pulls: typeof r.pullCount === "number" ? r.pullCount : 0,
        forces: required && typeof r.enemyForces === "number" ? Math.round((r.enemyForces / required) * 100) : null,
        embed,
        view: isKeystoneUrl(links.view) ? links.view : embed.replace(/\/embed$/, ""),
      },
    ];
  });
}

/**
 * The most popular public routes of a dungeon (by its English name, as Raider.io and the Blizzard journal give it).
 * Null when Keystone.guru is unreachable or does not know the dungeon: the page then falls back to a link.
 */
export async function getPopularRoutes(dungeonName: string, count = 3): Promise<RouteSummary[] | null> {
  "use cache: remote";
  const dungeons = await getKeystoneDungeons();
  const slug = dungeons?.find((d) => routeKey(d.name) === routeKey(dungeonName))?.slug;
  if (!slug) {
    cacheLife("minutes");
    return null;
  }
  const n = Math.min(5, Math.max(1, Math.trunc(count)));
  // The published documentation says /route/..., the source's route file says /routes/...: try both.
  const d = (await getJson(`/routes/retail/${slug}/popular?count=${n}`)) ?? (await getJson(`/route/retail/${slug}/popular?count=${n}`));
  const list = toRoutes(d);
  if (list.length === 0) {
    cacheLife("minutes");
    return null;
  }
  cacheLife("hours");
  return list;
}
