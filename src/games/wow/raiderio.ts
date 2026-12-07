import { cacheLife } from "next/cache";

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
export function toCharacter(raw: Obj): Character | null {
  const name = str(raw.name);
  const realm = str(raw.realm);
  if (!name || !realm) return null;
  const seasons = Array.isArray(raw.mythic_plus_scores_by_season) ? (raw.mythic_plus_scores_by_season as Obj[]) : [];
  const cur = seasons[0] ?? {};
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
    best: runs(raw.mythic_plus_best_runs).sort((a, b) => b.score - a.score),
    recent: runs(raw.mythic_plus_recent_runs).slice(0, 8),
    raids: raids.map(([raid, v]) => ({ raid, summary: str(v.summary) ?? "" })).filter((r) => r.summary).reverse().slice(0, 3),
  };
}

/** "missing" when Raider.io has never seen the character; null when it can't be reached. */
export async function getCharacter(region: string, realm: string, name: string, locale = "fr"): Promise<Character | "missing" | null> {
  "use cache: remote";
  const q = new URLSearchParams({
    region,
    realm,
    name,
    locale,
    fields: "gear,guild,mythic_plus_scores_by_season:current,mythic_plus_ranks,mythic_plus_best_runs,mythic_plus_recent_runs,raid_progression",
  });
  try {
    const res = await fetch(`${RAIDERIO}/api/v1/characters/profile?${q}`, { headers: { "User-Agent": USER_AGENT, Accept: "application/json" } });
    if (res.status === 400 || res.status === 404) {
      cacheLife("minutes");
      return "missing";
    }
    if (!res.ok) throw new Error(`Raider.io ${res.status}`);
    const c = toCharacter((await res.json()) as Obj);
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
    const res = await fetch(`${RAIDERIO}/api/v1/mythic-plus/affixes?region=${region}&locale=${locale}`, { headers: { "User-Agent": USER_AGENT, Accept: "application/json" } });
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
