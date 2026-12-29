import { cacheLife } from "next/cache";
import type { CivCode } from "./civs";
import { LOCAL_BUILDS } from "./local-builds";
import type { BuildOrder, BuildSection, BuildStepDetail } from "./types";

// aoe4guides.com proxies only single builds; list endpoints live on the API host.
const API = "https://aoe4-guides-api-7h2vti5ckq-ey.a.run.app";
import { SITE } from "./hosts";

export { SITE };
export const buildUrl = (id: string) => `${SITE}/builds/${id}`;

const USER_AGENT =
  process.env.AOE4GUIDES_USER_AGENT ?? "1DIFF/0.1 (+https://onediff.app; github.com/Papitiery-lab/onediff)";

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
  return fetchList(civ, orderBy);
}

async function fetchList(civ: CivCode | undefined, orderBy: OrderBy): Promise<BuildOrder[]> {
  const q = new URLSearchParams({ orderBy });
  if (civ) q.set("civ", civ);
  return (await getJson<BuildOrder[]>(`/builds?${q}`)).map(normalizeBuild);
}

/** A build written on 1DIFF from a creator's video (Martin, 22/12), or one from aoe4guides. */
export async function getBuild(id: string): Promise<BuildOrder> {
  const local = LOCAL_BUILDS.find((b) => b.id === id);
  if (local) return local;
  return getRemoteBuild(id);
}

async function getRemoteBuild(id: string): Promise<BuildOrder> {
  "use cache: remote";
  cacheLife("hours");
  return normalizeBuild(await getJson<BuildOrder>(`/builds/${encodeURIComponent(id)}`));
}

/**
 * Older aoe4guides builds list their steps directly, without age sections ({ steps: [step, …] }
 * instead of { steps: [{ type, age, steps: [step, …] }] }). Wrap those in one section, and drop
 * empty entries, so every reader can rely on sections.
 */
export function normalizeBuild(build: BuildOrder): BuildOrder {
  const raw = (Array.isArray(build.steps) ? build.steps : []) as unknown[];
  const isSection = (x: unknown) => !!x && typeof x === "object" && Array.isArray((x as BuildSection).steps);
  if (raw.length > 0 && raw.every(isSection)) {
    return { ...build, steps: (raw as BuildSection[]).map((s) => ({ ...s, steps: s.steps.filter(Boolean) })) };
  }
  const sections: BuildSection[] = [];
  let loose: BuildStepDetail[] = [];
  for (const x of raw) {
    if (isSection(x)) {
      if (loose.length) sections.push({ type: "age", steps: loose }), (loose = []);
      sections.push({ ...(x as BuildSection), steps: (x as BuildSection).steps.filter(Boolean) });
    } else if (x && typeof x === "object") loose.push(x as BuildStepDetail);
  }
  if (loose.length) sections.push({ type: "age", steps: loose });
  return { ...build, steps: sections };
}

/** Creators whose builds come first, without any mark on the page (Martin, 07/12). */
const PRIORITY_CREATORS = /valdi|swagg|beast/i;
export const isPriorityBuild = (b: Pick<BuildOrder, "creatorName" | "author">) => PRIORITY_CREATORS.test(`${b.creatorName ?? ""} ${b.author ?? ""}`);
export const byPriorityThenScore = (a: BuildOrder, b: BuildOrder) =>
  Number(!!b.local) - Number(!!a.local) || Number(isPriorityBuild(b)) - Number(isPriorityBuild(a)) || b.score - a.score;

/**
 * Up to 30 builds for one civilization (or all): the API returns 10 per ordering and has no
 * pagination, so the three orderings are merged. Each call is cached, so this stays 3 requests per hour at most.
 */
export function listBuildsWide(civ?: CivCode): Promise<BuildOrder[]> {
  // Kept in this process for 15 minutes, one load at a time per civilization, NOT in the "use cache" store: the catalogue is
  // several MB, every filter URL of /aoe4/builds asks for it, and a crawler opening 5 000 of them in 30 minutes (22/12) made the
  // small cache drop it and refetch it, three aoe4guides calls and a big JSON parse each time.
  //
  // Only the finished list is kept, never the promise or a timer: Node ties both to the visit that created them, so each one held
  // that whole visit (page, answer, buffers) in memory. On 29/12 aoe4guides answered 429: every visit left a 15-minute timer behind.
  // performance.now() and not Date.now(): Next refuses a clock read while it prerenders pages.
  const key = civ ?? "all";
  const hit = WIDE.get(key);
  if (hit && performance.now() < hit.until) return Promise.resolve(hit.list);
  const running = WIDE_LOADING.get(key);
  if (running) return running;
  const promise = loadWide(civ)
    .then(({ list, refused }) => {
      // Only the builds written on 1DIFF: aoe4guides did not answer. Show the last good list if there is one.
      const answered = list.some((b) => !b.local);
      const kept = answered ? list : (hit?.list ?? list);
      // Refused (429, 500…): leave aoe4guides alone for two minutes instead of asking again at every visit. Any other failure
      // (Next cutting a prerender short, network) says nothing about aoe4guides: ask again at the next visit.
      if (answered || refused) WIDE.set(key, { list: kept, until: performance.now() + (answered ? WIDE_TTL_MS : WIDE_RETRY_MS) });
      return kept;
    })
    .finally(() => WIDE_LOADING.delete(key));
  WIDE_LOADING.set(key, promise);
  return promise;
}

const WIDE_TTL_MS = 15 * 60 * 1000;
const WIDE_RETRY_MS = 2 * 60 * 1000;
const WIDE = new Map<string, { list: BuildOrder[]; until: number }>();
const WIDE_LOADING = new Map<string, Promise<BuildOrder[]>>();

async function loadWide(civ?: CivCode): Promise<{ list: BuildOrder[]; refused: boolean }> {
  let refused = false;
  const failed = (e: unknown): BuildOrder[] => {
    refused ||= e instanceof Aoe4GuidesError;
    return [];
  };
  const lists = await Promise.all(ORDER_BY.map((o) => fetchList(civ, o).catch(failed)));
  const byId = new Map<string, BuildOrder>();
  for (const b of lists.flat()) if (!byId.has(b.id)) byId.set(b.id, b);
  // The builds written on 1DIFF come first (byPriorityThenScore): Martin added them on purpose.
  for (const b of LOCAL_BUILDS) if (!civ || b.civ === civ) byId.set(b.id, b);
  return { list: [...byId.values()].sort(byPriorityThenScore), refused };
}
