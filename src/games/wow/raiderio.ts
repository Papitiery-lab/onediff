import { wfetch } from "@/games/wow/http";
import { cacheLife } from "next/cache";
import { toTopBuild, type BuildStats, type TopBuild } from "./topbuilds";
import { readSpecBuild } from "./pvp-builds";
import { token } from "./blizzard";
import { startedSeasons } from "./season";

// Raider.io public API (https://raider.io/api): no key, about 300 requests a minute per IP, credit Raider.io with a link.
// Retail only. Every call is cached so a page view rarely reaches Raider.io.
export const RAIDERIO = "https://raider.io";
const USER_AGENT = "1DIFF/0.1 (https://onediff.app; github.com/Papitiery-lab/onediff)";

export type Run = {
  dungeon: string;
  short: string;
  level: number;
  score: number;
  upgrades: number;
  completedAt: string;
  url: string;
};

export type Character = {
  name: string;
  realm: string;
  region: string;
  cls: string;
  spec: string | null;
  role: string | null;
  race: string;
  faction: string;
  guild: string | null;
  ilvl: number | null;
  thumbnail: string | null;
  url: string;
  season: string | null;
  score: { all: number; dps: number; healer: number; tank: number; color: string | null };
  ranks: { world: number | null; region: number | null; realm: number | null } | null;
  seasons: { season: string; all: number; dps: number; healer: number; tank: number }[];
  best: Run[];
  recent: Run[];
  raids: { raid: string; summary: string }[];
};

type Obj = Record<string, unknown>;
const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
const str = (v: unknown): string | null => (typeof v === "string" && v ? v : null);

function runs(v: unknown): Run[] {
  if (!Array.isArray(v)) return [];
  return v.flatMap((r: Obj) => {
    const dungeon = str(r.dungeon);
    const level = num(r.mythic_level);
    if (!dungeon || level == null) return [];
    return [{ dungeon, short: str(r.short_name) ?? dungeon, level, score: num(r.score) ?? 0, upgrades: num(r.num_keystone_upgrades) ?? 0, completedAt: str(r.completed_at) ?? "", url: str(r.url) ?? RAIDERIO }];
  });
}

/** Raider.io's character profile, cleaned. Exported for tests. */
export function toCharacter(raw: Obj, currentSeason: string | null = null): Character | null {
  const name = str(raw.name);
  const realm = str(raw.realm);
  if (!name || !realm) return null;
  const seasons = Array.isArray(raw.mythic_plus_scores_by_season) ? (raw.mythic_plus_scores_by_season as Obj[]) : [];
  const total = (x: Obj) => num((x.scores as Obj | undefined)?.all) ?? 0;
  // The current season, wherever Raider.io lists it. When the player has no score in it yet, the latest season that has one,
  // so a fresh season or a different list order never shows a blank where the player has a rating.
  const named = currentSeason ? seasons.find((x) => str(x.season) === currentSeason) : undefined;
  const cur = (named && total(named) > 0 ? named : seasons.find((x) => total(x) > 0) ?? named ?? seasons[0]) ?? {};
  const scores = (cur.scores as Obj) ?? {};
  const segAll = ((cur.segments as Obj)?.all as Obj) ?? {};
  const ranks = (raw.mythic_plus_ranks as Obj)?.overall as Obj | undefined;
  const raids = raw.raid_progression && typeof raw.raid_progression === "object" ? Object.entries(raw.raid_progression as Record<string, Obj>) : [];
  return {
    name,
    realm,
    region: str(raw.region) ?? "eu",
    cls: str(raw.class) ?? "",
    spec: str(raw.active_spec_name),
    role: str(raw.active_spec_role),
    race: str(raw.race) ?? "",
    faction: str(raw.faction) ?? "",
    guild: str((raw.guild as Obj)?.name),
    ilvl: num((raw.gear as Obj)?.item_level_equipped),
    thumbnail: str(raw.thumbnail_url),
    url: str(raw.profile_url) ?? RAIDERIO,
    season: str(cur.season),
    score: { all: num(scores.all) ?? 0, dps: num(scores.dps) ?? 0, healer: num(scores.healer) ?? 0, tank: num(scores.tank) ?? 0, color: str(segAll.color) },
    ranks: ranks ? { world: num(ranks.world), region: num(ranks.region), realm: num(ranks.realm) } : null,
    seasons: seasons.flatMap((x) => {
      const sc = (x.scores as Obj) ?? {};
      const season = str(x.season);
      return season && (num(sc.all) ?? 0) > 0 ? [{ season, all: num(sc.all) ?? 0, dps: num(sc.dps) ?? 0, healer: num(sc.healer) ?? 0, tank: num(sc.tank) ?? 0 }] : [];
    }),
    best: runs(raw.mythic_plus_best_runs).sort((a, b) => b.score - a.score),
    recent: runs(raw.mythic_plus_recent_runs).slice(0, 8),
    raids: raids.map(([raid, v]) => ({ raid, summary: str(v.summary) ?? "" })).filter((r) => r.summary).reverse().slice(0, 3),
  };
}

/** "missing" when Raider.io has never seen the character; null when it can't be reached. */
export async function getCharacter(region: string, realm: string, name: string): Promise<Character | "missing" | null> {
  "use cache";
  // No `locale` here: Raider.io refuses it on profiles (400), which read as "character not found" for everyone.
  const base = { region, realm, name };
  const fields = (seasons: string) => `gear,guild,mythic_plus_scores_by_season:${seasons},mythic_plus_ranks,mythic_plus_best_runs,mythic_plus_recent_runs,raid_progression`;
  const season = await getSeason();
  const slugs = season?.all.map((x) => x.slug).join(":") ?? "";
  const currentSlug = season?.slug ?? null;
  try {
    const call = (seasons: string) => wfetch(`${RAIDERIO}/api/v1/characters/profile?${new URLSearchParams({ ...base, fields: fields(seasons) })}`, { headers: { "User-Agent": USER_AGENT, Accept: "application/json" } });
    // All seasons of the expansion; a rejected season list falls back to the current one.
    let res = await call(slugs ? `current:${slugs}` : "current");
    if (res.status === 400 && slugs) res = await call("current");
    if (res.status === 400 || res.status === 404) {
      cacheLife("minutes");
      return "missing";
    }
    if (!res.ok) throw new Error(`Raider.io ${res.status}`);
    const c = toCharacter((await res.json()) as Obj, currentSlug);
    cacheLife("minutes");
    return c ?? "missing";
  } catch (e) {
    console.error(e);
    cacheLife("seconds");
    return null;
  }
}

export type Affix = { id: number; name: string; description: string; icon: string | null; url: string | null };

/** This week's Mythic+ affixes. Null when Raider.io can't be reached. */
export async function getAffixes(region = "eu", locale = "fr"): Promise<{ title: string; affixes: Affix[] } | null> {
  "use cache: remote";
  try {
    const res = await wfetch(`${RAIDERIO}/api/v1/mythic-plus/affixes?region=${region}&locale=${locale}`, { headers: { "User-Agent": USER_AGENT, Accept: "application/json" } });
    if (!res.ok) throw new Error(`Raider.io ${res.status}`);
    const j = (await res.json()) as Obj;
    const list = Array.isArray(j.affix_details) ? (j.affix_details as Obj[]) : [];
    cacheLife("hours");
    return {
      title: str(j.title) ?? "",
      affixes: list.map((a) => ({ id: num(a.id) ?? 0, name: str(a.name) ?? "", description: str(a.description) ?? "", icon: str(a.icon), url: str(a.wowhead_url) })).filter((a) => a.name),
    };
  } catch (e) {
    console.error(e);
    cacheLife("minutes");
    return null;
  }
}

// ---- Search by name, seasons, dungeons, score levels, best runs (07/12: checked live from a browser, Raider.io answers JSON) ----

export type Hit = { name: string; realm: string; realmSlug: string; region: string; cls: string; faction: string; thumbnail: string | null };

/** Characters of that name on every realm (Raider.io's own search, the one behind its search bar). Null when unreachable. */
export async function searchCharacters(term: string): Promise<Hit[] | null> {
  "use cache";
  const q = term.trim();
  if (q.length < 2) return [];
  try {
    const res = await wfetch(`${RAIDERIO}/api/search?${new URLSearchParams({ term: q, type: "character" })}`, { headers: { "User-Agent": USER_AGENT, Accept: "application/json" } });
    if (!res.ok) throw new Error(`Raider.io search ${res.status}`);
    const j = (await res.json()) as { matches?: { type?: string; name?: string; data?: Obj }[] };
    cacheLife("minutes");
    return (j.matches ?? []).flatMap((m): Hit[] => {
      const d = m.data ?? {};
      const realm = d.realm as Obj | undefined;
      const region = d.region as Obj | undefined;
      const name = str(d.name);
      if (m.type !== "character" || !name || !realm || !region) return [];
      const thumb = str(d.thumbnail_url);
      return [
        {
          name,
          realm: str(realm.name) ?? "",
          realmSlug: str(realm.slug) ?? "",
          region: str(region.slug) ?? "eu",
          cls: str((d.class as Obj)?.name) ?? "",
          faction: str(d.faction) ?? "",
          thumbnail: thumb ? (thumb.startsWith("//") ? `https:${thumb}` : thumb) : null,
        },
      ];
    });
  } catch (e) {
    console.error(e);
    cacheLife("seconds");
    return null;
  }
}

export type Dungeon = { slug: string; name: string; short: string; timerMs: number; icon: string | null; image: string | null };
export type Season = { slug: string; name: string; dungeons: Dungeon[]; all: { slug: string; name: string }[] };

/** The current Mythic+ season and its dungeons: the newest expansion that has one. */
export async function getSeason(): Promise<Season | null> {
  "use cache: remote";
  try {
    for (const expansion of [12, 11]) {
      const res = await wfetch(`${RAIDERIO}/api/v1/mythic-plus/static-data?expansion_id=${expansion}`, { headers: { "User-Agent": USER_AGENT, Accept: "application/json" } });
      if (!res.ok) continue;
      const j = (await res.json()) as { seasons?: Obj[] };
      const started = startedSeasons(j.seasons ?? [], Date.now());
      const s = started[0];
      if (!s) continue;
      cacheLife("hours");
      return {
        slug: str(s.slug) ?? "",
        name: str(s.name) ?? "",
        all: started.flatMap((x) => (str(x.slug) ? [{ slug: str(x.slug)!, name: str(x.name) ?? "" }] : [])),
        dungeons: ((s.dungeons as Obj[]) ?? []).map((d) => ({ slug: str(d.slug) ?? "", name: str(d.name) ?? "", short: str(d.short_name) ?? "", timerMs: (num(d.keystone_timer_seconds) ?? 0) * 1000, icon: str(d.icon_url), image: str(d.background_image_url) })).filter((d) => d.slug),
      };
    }
    throw new Error("Raider.io: no current season");
  } catch (e) {
    console.error(e);
    cacheLife("minutes");
    return null;
  }
}

export type Levels = { updatedAt: string | null; levels: { key: string; score: number }[]; top: { key: string; score: number }[] };

const LEVEL_KEYS = ["keystoneExplorer", "keystoneConqueror", "keystoneMaster", "keystoneHero", "keystoneLegend", "keystoneMyth"] as const;
const TOP_KEYS = ["p600", "p750", "p900", "p990", "p999"] as const;

/** Score needed for each title (Explorer to Myth) and for the top percentiles, in a region. Null when unreachable. */
export async function getLevels(season: string, region = "eu"): Promise<Levels | null> {
  "use cache: remote";
  try {
    const res = await wfetch(`${RAIDERIO}/api/v1/mythic-plus/season-cutoffs?${new URLSearchParams({ season, region })}`, { headers: { "User-Agent": USER_AGENT, Accept: "application/json" } });
    if (!res.ok) throw new Error(`Raider.io ${res.status}`);
    const c = ((await res.json()) as { cutoffs?: Record<string, Obj> }).cutoffs ?? {};
    const value = (k: string) => {
      const v = c[k] as { all?: Obj; horde?: Obj } | undefined;
      return num(v?.all?.quantileMinValue) ?? num(v?.horde?.quantileMinValue);
    };
    const pick = (keys: readonly string[]) => keys.flatMap((key) => (value(key) != null ? [{ key, score: Math.round(value(key)!) }] : []));
    cacheLife("hours");
    return { updatedAt: str((c as Obj).updatedAt), levels: pick(LEVEL_KEYS), top: pick(TOP_KEYS) };
  } catch (e) {
    console.error(e);
    cacheLife("minutes");
    return null;
  }
}

export type TopRun = {
  rank: number;
  score: number;
  dungeon: string;
  short: string;
  level: number;
  clearMs: number;
  timerMs: number;
  upgrades: number;
  completedAt: string;
  affixes: string[];
  roster: { name: string; realmSlug: string; region: string; cls: string; spec: string; role: string }[];
};

/** The best runs of the season in a region (20 a page), optionally for one dungeon slug. Null when unreachable. */
export async function getTopRuns(season: string, region: string, dungeon: string, page: number): Promise<TopRun[] | null> {
  "use cache";
  const runs = await fetchTopRuns(season, region, dungeon, page);
  if (runs) cacheLife("minutes");
  else cacheLife("seconds");
  return runs;
}

/** The same read without a cache entry of its own, for callers that keep one long-lived entry for many pages. */
async function fetchTopRuns(season: string, region: string, dungeon: string, page: number): Promise<TopRun[] | null> {
  try {
    const q = new URLSearchParams({ season, region, dungeon: dungeon || "all", page: String(Math.max(0, page)) });
    const res = await wfetch(`${RAIDERIO}/api/v1/mythic-plus/runs?${q}`, { headers: { "User-Agent": USER_AGENT, Accept: "application/json" } });
    if (!res.ok) throw new Error(`Raider.io ${res.status}`);
    const j = (await res.json()) as { rankings?: { rank?: number; score?: number; run?: Obj }[] };
    return (j.rankings ?? []).flatMap((r): TopRun[] => {
      const run = r.run;
      const d = run?.dungeon as Obj | undefined;
      if (!run || !d) return [];
      return [
        {
          rank: r.rank ?? 0,
          score: r.score ?? 0,
          dungeon: str(d.name) ?? "",
          short: str(d.short_name) ?? "",
          level: num(run.mythic_level) ?? 0,
          clearMs: num(run.clear_time_ms) ?? 0,
          timerMs: num(d.keystone_timer_ms) ?? num(run.keystone_time_ms) ?? 0,
          upgrades: num(run.num_chests) ?? 0,
          completedAt: str(run.completed_at) ?? "",
          affixes: ((run.weekly_modifiers as Obj[]) ?? []).map((m) => str(m.name) ?? "").filter(Boolean),
          roster: ((run.roster as Obj[]) ?? []).flatMap((m) => {
            const c = m.character as Obj | undefined;
            const name = str(c?.name);
            if (!c || !name) return [];
            return [{ name, realmSlug: str((c.realm as Obj)?.slug) ?? "", region: str((c.region as Obj)?.slug) ?? region, cls: str((c.class as Obj)?.name) ?? "", spec: str((c.spec as Obj)?.name) ?? "", role: str(m.role) ?? "" }];
          }),
        },
      ];
    });
  } catch (e) {
    console.error(e);
    return null;
  }
}

export type SpecUse = { cls: string; spec: string; role: "tank" | "healer" | "dps"; runs: number; share: number; tier: "S" | "A" | "B" | "C" };

/** Spec usage in a list of top runs, per role, with a tier by rank inside the role (top 15 % S, next 25 % A, next 30 % B, the rest C). Pure. */
export function specUsage(runs: Pick<TopRun, "roster">[]): SpecUse[] {
  const count = new Map<string, { cls: string; spec: string; role: SpecUse["role"]; n: number }>();
  const total = { tank: 0, healer: 0, dps: 0 };
  for (const r of runs)
    for (const m of r.roster) {
      const role = m.role === "tank" || m.role === "healer" ? m.role : m.role === "dps" ? "dps" : null;
      if (!role || !m.cls || !m.spec) continue;
      const key = `${m.cls}|${m.spec}`;
      const cur = count.get(key) ?? { cls: m.cls, spec: m.spec, role, n: 0 };
      cur.n += 1;
      count.set(key, cur);
      total[role] += 1;
    }
  const out: SpecUse[] = [];
  for (const role of ["tank", "healer", "dps"] as const) {
    const list = [...count.values()].filter((x) => x.role === role).sort((a, b) => b.n - a.n);
    list.forEach((x, i) => {
      const f = list.length > 1 ? i / list.length : 0;
      out.push({ cls: x.cls, spec: x.spec, role, runs: x.n, share: total[role] ? x.n / total[role] : 0, tier: f < 0.15 ? "S" : f < 0.4 ? "A" : f < 0.7 ? "B" : "C" });
    });
  }
  return out;
}

export type Comp = { members: { cls: string; spec: string; role: "tank" | "healer" | "dps" }[]; runs: number; share: number };

/** The most played group compositions (same five specs, any order) in a list of top runs. Only full five-player groups count. Pure. */
export function compositions(runs: Pick<TopRun, "roster">[], limit = 8): Comp[] {
  const count = new Map<string, { members: Comp["members"]; n: number }>();
  let total = 0;
  const order = { tank: 0, healer: 1, dps: 2 } as const;
  for (const r of runs) {
    const members = r.roster.flatMap((m): Comp["members"] => {
      const role = m.role === "tank" || m.role === "healer" || m.role === "dps" ? m.role : null;
      return role && m.cls && m.spec ? [{ cls: m.cls, spec: m.spec, role }] : [];
    });
    if (members.length !== 5) continue;
    members.sort((a, b) => order[a.role] - order[b.role] || `${a.cls}${a.spec}`.localeCompare(`${b.cls}${b.spec}`));
    const key = members.map((m) => `${m.cls}|${m.spec}`).join("/");
    const cur = count.get(key) ?? { members, n: 0 };
    cur.n += 1;
    count.set(key, cur);
    total += 1;
  }
  return [...count.values()]
    .sort((a, b) => b.n - a.n)
    .slice(0, limit)
    .map((x) => ({ members: x.members, runs: x.n, share: total ? x.n / total : 0 }));
}

/** How many pages of 20 runs make the tier list sample: 500 runs overall, 100 for one dungeon, read 5 pages at a time to stay polite with Raider.io. */
const USAGE_PAGES = 15;
const DUNGEON_PAGES = 5;

/** Spec usage and group compositions in the best runs of the season (all dungeons, or one dungeon slug; a region or "world"). Null when unreachable. */
export async function getSpecUsage(season: string, region = "world", dungeon = ""): Promise<{ runs: number; specs: SpecUse[]; comps: Comp[]; at: number } | null> {
  "use cache: remote";
  const runs: TopRun[] = [];
  const max = dungeon ? DUNGEON_PAGES : USAGE_PAGES;
  for (let from = 0; from < max; from += 5) {
    const pages = await Promise.all([0, 1, 2, 3, 4].map((i) => fetchTopRuns(season, region, dungeon, from + i)));
    const got = pages.flatMap((p) => p ?? []);
    runs.push(...got);
    if (got.length < 100) break;
  }
  if (runs.length === 0) {
    cacheLife("minutes");
    return null;
  }
  cacheLife({ stale: 3600, revalidate: 43200, expire: 86400 });
  return { runs: runs.length, specs: specUsage(runs), comps: compositions(runs), at: Date.now() };
}

/** One character as a build (gear with enchants and gems, talent string). Raider.io's `talents` field is tried first; a refusal falls back to gear alone. Null when unknown or unreachable. No cache entry: a character is read at most once per visit to its own sheet. */
export async function getBuildProfile(region: string, realm: string, name: string): Promise<TopBuild | null> {
  try {
    const call = (fields: string) => wfetch(`${RAIDERIO}/api/v1/characters/profile?${new URLSearchParams({ region, realm, name, fields })}`, { headers: { "User-Agent": USER_AGENT, Accept: "application/json" } });
    let res = await call("gear,talents");
    if (res.status === 400) res = await call("gear");
    if (!res.ok) throw new Error(`Raider.io ${res.status}`);
    return toTopBuild(await res.json());
  } catch (e) {
    console.error(e);
    return null;
  }
}

/** How many of the best players of a spec are read (one Blizzard profile each, inside ONE cache entry per spec). */
const TOP_PLAYERS = 30;

export type TopPlayer = { name: string; realmSlug: string; region: string; rank: number; score: number; level: number; dungeon: string; short: string; timed: boolean };
export type TopSpec = { players: number; /** When it was read (ms). */ at: number; stats: Record<"fr" | "en", BuildStats>; top: TopPlayer[] };

/**
 * What the best Mythic+ players of a spec wear and pick, and who they are. The players come from the best runs of the season in Europe
 * (Raider.io rosters, only the run lists are read there); their equipment and talents come from Blizzard (icons, names in both languages,
 * talent descriptions). ONE cache entry per spec, kept a day, stats only. Null when too few could be read.
 */
export async function getTopBuilds(season: string, cls: string, spec: string): Promise<TopSpec | null> {
  "use cache: remote";
  const t = await token();
  if (!t) return null;
  const seen = new Set<string>();
  const who: { name: string; realmSlug: string }[] = [];
  const top: TopPlayer[] = [];
  // First choice: Raider.io's own ranking of the spec (what its site shows, undocumented): the best players of exactly this spec, with their scores.
  try {
    const slug = (x: string) => x.toLowerCase().replace(/\s+/g, "-");
    const res = await wfetch(`${RAIDERIO}/api/mythic-plus/rankings/specs?${new URLSearchParams({ region: "eu", season, class: slug(cls), spec: slug(spec), page: "0" })}`, { headers: { "User-Agent": USER_AGENT, Accept: "application/json" } });
    if (res.ok) {
      const j = (await res.json()) as { rankings?: { rankedCharacters?: { rank?: number; score?: number; runs?: { mythicLevel?: number }[]; character?: Obj }[] } };
      for (const r of j.rankings?.rankedCharacters ?? []) {
        const c = r.character;
        const name = str(c?.name);
        const realmSlug = str((c?.realm as Obj | undefined)?.slug);
        if (!name || !realmSlug || str((c?.region as Obj | undefined)?.slug) !== "eu") continue;
        if (seen.has(`${realmSlug}/${name}`)) continue;
        seen.add(`${realmSlug}/${name}`);
        who.push({ name, realmSlug });
        top.push({ name, realmSlug, region: "eu", rank: r.rank ?? top.length + 1, score: r.score ?? 0, level: Math.max(0, ...(r.runs ?? []).map((x) => x.mythicLevel ?? 0)), dungeon: "", short: "", timed: true });
      }
    }
  } catch (e) {
    console.error(e);
  }
  const take = (runs: TopRun[]) => {
    for (const run of runs)
      for (const m of run.roster) {
        const key = `${m.realmSlug}/${m.name}`;
        if (m.cls !== cls || m.spec !== spec || !m.realmSlug || seen.has(key)) continue;
        seen.add(key);
        who.push({ name: m.name, realmSlug: m.realmSlug });
        top.push({ name: m.name, realmSlug: m.realmSlug, region: m.region || "eu", rank: run.rank, score: run.score, level: run.level, dungeon: run.dungeon, short: run.short, timed: run.clearMs > 0 && run.clearMs <= run.timerMs });
      }
  };
  try {
    // Fallback (a spec that ranking does not know): the best runs of the season, the first distinct players of that spec.
    for (let from = 0; who.length < 15 && from < 25; from += 5) take((await Promise.all([0, 1, 2, 3, 4].map((i) => fetchTopRuns(season, "eu", "", from + i)))).flatMap((p) => p ?? []));
    if (who.length < 15) {
      for (const d of (await getSeason())?.dungeons ?? []) {
        if (who.length >= TOP_PLAYERS) break;
        take((await Promise.all([0, 1, 2, 3, 4].map((i) => fetchTopRuns(season, "eu", d.slug, i)))).flatMap((p) => p ?? []));
      }
    }
    const { players, stats, complete } = await readSpecBuild(t, who.slice(0, TOP_PLAYERS + 10), cls, spec);
    // Icons missing: tried again soon, not kept for a day.
    if (complete) cacheLife({ stale: 3600, revalidate: 86400, expire: 172800 });
    else cacheLife({ stale: 0, revalidate: 120, expire: 600 });
    return { players, at: Date.now(), stats, top: top.slice(0, 10) };
  } catch (e) {
    console.error(e);
    // A failed or thin read is remembered for half an hour: no retry storm from every visit.
    cacheLife({ stale: 600, revalidate: 1800, expire: 3600 });
    return null;
  }
}
