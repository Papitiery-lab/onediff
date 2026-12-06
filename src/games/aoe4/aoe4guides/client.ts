import { cacheLife } from "next/cache";
import type { CivCode } from "./civs";
import type { BuildOrder } from "./types";

// aoe4guides.com proxies only single builds; list endpoints live on the API host.
const API = "https://aoe4-guides-api-7h2vti5ckq-ey.a.run.app";
export const SITE = "https://aoe4guides.com";
export const buildUrl = (id: string) => `${SITE}/builds/${id}`;

const USER_AGENT =
  process.env.AOE4GUIDES_USER_AGENT ?? "1DIFF/0.1 (+https://replay-lab-phi.vercel.app; github.com/Papitiery-lab/replay-lab)";

export class Aoe4GuidesError extends Error {
  constructor(
    public status: number,
    url: string,
  ) {
    super(`aoe4guides ${status} on ${url}`);
  }
}

async function getJson<T>(path: string): Promise<T> {
  const url = `${API}${path}`;
  const res = await fetch(url, { headers: { "User-Agent": USER_AGENT, Accept: "application/json" } });
  if (!res.ok) throw new Aoe4GuidesError(res.status, url);
  return (await res.json()) as T;
}

export const ORDER_BY = ["score", "timeCreated", "views"] as const;
export type OrderBy = (typeof ORDER_BY)[number];

/**
 * Up to 10 builds (the API has no pagination). Cached a few minutes: the author
 * asks clients to respect the cache and not to crawl the whole catalogue.
 */
export async function listBuilds(civ?: CivCode, orderBy: OrderBy = "score"): Promise<BuildOrder[]> {
  "use cache: remote";
  cacheLife("minutes");
  const q = new URLSearchParams({ orderBy });
  if (civ) q.set("civ", civ);
  return getJson(`/builds?${q}`);
}

export async function getBuild(id: string): Promise<BuildOrder> {
  "use cache: remote";
  cacheLife("hours");
  return getJson(`/builds/${encodeURIComponent(id)}`);
}

/**
 * Up to 30 builds for one civilization (or all): the API returns 10 per ordering and has no
 * pagination, so the three orderings are merged. Each call is cached, so this stays 3 requests per hour at most.
 */
export async function listBuildsWide(civ?: CivCode): Promise<BuildOrder[]> {
  "use cache: remote";
  cacheLife("hours");
  const lists = await Promise.all(ORDER_BY.map((o) => listBuilds(civ, o).catch(() => [] as BuildOrder[])));
  const byId = new Map<string, BuildOrder>();
  for (const b of lists.flat()) if (!byId.has(b.id)) byId.set(b.id, b);
  return [...byId.values()].sort((a, b) => b.score - a.score);
}
