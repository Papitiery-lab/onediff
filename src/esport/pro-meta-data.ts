import { cacheLife } from "next/cache";
import { civDrafts } from "./aoe2cm/client";
import { aoe4Tournament, aoe4Tournaments } from "./liquipedia/client";
import type { TournamentPage } from "./liquipedia/tournament";
import { MAPS, type MapKind } from "@/games/aoe4/maps/maps";
import { mapKey, playerCivStats, proMeta, type PlayerCivRow, type ProMeta } from "./pro-meta";

/** Tournament maps the sheets in maps.ts do not cover yet (keys as mapKey spells them). */
const EXTRA_KINDS: Record<string, MapKind> = {
  boulderbay: "hybrid", fourlakes: "hybrid", lakeside: "hybrid", rockyriver: "hybrid", wetlands: "hybrid", mediterranean: "hybrid",
  forestponds: "hybrid", bayofbiscay: "hybrid", shore: "hybrid",
  migration: "water", islands: "water", volcanicisland: "water", landnomad: "water",
  blackforest: "land", hideout: "land", mongolianheights: "land", ancientspires: "land", forts: "land", fortress: "land",
  highview: "land", nagari: "land", prairie: "land", hedgemaze: "land", wasteland: "land", oasis: "land", arabia: "land",
};

/** Map name, tolerant to "The", brackets and spelling: its kind from the sheets, the extra list, then the words in its name. */
export function mapKindOf(name: string | null): MapKind {
  const clean = (name ?? "").replace(/\(.*?\)/g, "").replace(/^the\s+/i, "");
  const key = mapKey(clean);
  const sheet = MAPS.find((m) => mapKey(m.name) === key);
  if (sheet) return sheet.kind;
  if (EXTRA_KINDS[key]) return EXTRA_KINDS[key];
  if (/archipelago|island|migration|sea|ocean/i.test(clean)) return "water";
  if (/river|lake|bay|canal|baltic|shore|coast|continental|water|pond|bridge|ford|delta/i.test(clean)) return "hybrid";
  return "land";
}

/** How many recent S- or A-tier tournaments feed (Martin, 07/12: only the latest, the closest to the last patch) the pro tier list. */
export const PRO_TOURNAMENTS = 1;
/**
 * The land / hybrid / water lists read more tournaments than the main one (Martin, 07/12: the "water" list was empty):
 * a single event rarely plays every kind of map.
 */
export const KIND_TOURNAMENTS = 4;

export type ProMetaData = ProMeta & {
  /** The same list for the games played on land, hybrid and water maps (games only, no drafts). */
  byKind: Record<MapKind, ProMeta>;
  /** The maps played in those games, by kind, most played first. */
  mapsByKind: Record<MapKind, { name: string; games: number }[]>;
  /** How many tournaments the by-kind lists read. */
  kindTournaments: number;
  tournaments: { page: string; name: string; tier: string | null; end: string | null }[] };

/**
 * The latest big tournaments (ongoing or finished, S and A tiers), read page by page.
 * Each tournament page is already cached on its own: this adds no request once warm.
 */
export async function recentPages(): Promise<{ pages: TournamentPage[]; complete: boolean } | null> {
  "use cache: remote";
  const list = await aoe4Tournaments();
  if (!list) return null;
  const picked = [...list.ongoing, ...list.finished]
    .filter((t) => t.tier === "S-Tier" || t.tier === "A-Tier")
    .sort((a, b) => (b.end ?? "").localeCompare(a.end ?? ""))
    .slice(0, KIND_TOURNAMENTS);
  const pages: TournamentPage[] = [];
  // One after the other, 2 s apart: the site-wide Liquipedia pace allows one query every 2 s.
  for (const [i, t] of picked.entries()) {
    const page = decodeURIComponent(t.url.split("/ageofempires/")[1] ?? "");
    if (!page) continue;
    if (i > 0) await new Promise((r) => setTimeout(r, 2100));
    const p = await aoe4Tournament(page);
    if (p && p !== "missing") pages.push(p);
  }
  // A tournament held back by the pace: try again soon rather than keep a partial list for hours.
  const complete = pages.length >= picked.length;
  if (complete && pages.length) cacheLife("hours");
  else cacheLife("minutes");
  return { pages, complete };
}

/** What a pro played in the latest big tournaments, per civilization. Empty when nothing is available. */
export async function proPlayerCivs(name: string): Promise<PlayerCivRow[]> {
  const r = await recentPages();
  return r ? playerCivStats(r.pages, name) : [];
}

/** Pro tier list from the latest big tournaments. */
export async function proMetaData(): Promise<ProMetaData | null> {
  "use cache: remote";
  const r = await recentPages();
  if (!r || !r.pages.length) {
    cacheLife("minutes");
    return null;
  }
  if (r.complete) cacheLife("hours");
  else cacheLife("minutes");
  const pages = r.pages;
  const mainPages = pages.slice(0, PRO_TOURNAMENTS);
  const ids = mainPages.flatMap((p) => p.stages.flatMap((s) => s.groups.flatMap((g) => g.matches.filter((m) => m.winner).flatMap((m) => m.civDrafts))));
  const { drafts } = await civDrafts(ids, 400);
  const byKind = Object.fromEntries(
    (["land", "hybrid", "water"] as const).map((k) => [k, proMeta(pages, drafts, (name) => mapKindOf(name) === k)]),
  ) as Record<MapKind, ProMeta>;
  const mapGames = new Map<string, number>();
  for (const p of pages) for (const st of p.stages) for (const g of st.groups) for (const m of g.matches) for (const game of m.games) if (game.winner && game.map) mapGames.set(game.map, (mapGames.get(game.map) ?? 0) + 1);
  const mapsByKind: Record<MapKind, { name: string; games: number }[]> = { land: [], hybrid: [], water: [] };
  for (const [name, games] of mapGames) mapsByKind[mapKindOf(name)].push({ name, games });
  for (const k of ["land", "hybrid", "water"] as const) mapsByKind[k].sort((a, b) => b.games - a.games || a.name.localeCompare(b.name));
  return { ...proMeta(mainPages, drafts), byKind, mapsByKind, kindTournaments: pages.length, tournaments: mainPages.map((p) => ({ page: p.page, name: p.name, tier: p.tier, end: p.end })) };
}
