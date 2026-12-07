import { cacheLife } from "next/cache";
import { civDrafts } from "./aoe2cm/client";
import { aoe4Tournament, aoe4Tournaments } from "./liquipedia/client";
import type { TournamentPage } from "./liquipedia/tournament";
import { MAPS, type MapKind } from "@/games/aoe4/maps/maps";
import { mapKey, proMeta, type ProMeta } from "./pro-meta";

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

export type ProMetaData = ProMeta & {
  /** The same list for the games played on land, hybrid and water maps (games only, no drafts). */
  byKind: Record<MapKind, ProMeta>; tournaments: { page: string; name: string; tier: string | null; end: string | null }[] };

/**
 * Pro tier list from the latest big tournaments (ongoing or finished, S and A tiers).
 * Each tournament page and each draft is already cached on its own: this adds no request once warm.
 */
export async function proMetaData(): Promise<ProMetaData | null> {
  "use cache: remote";
  const list = await aoe4Tournaments();
  if (!list) return null;
  const picked = [...list.ongoing, ...list.finished]
    .filter((t) => t.tier === "S-Tier" || t.tier === "A-Tier")
    .sort((a, b) => (b.end ?? "").localeCompare(a.end ?? ""))
    .slice(0, PRO_TOURNAMENTS);
  const pages: TournamentPage[] = [];
  // One after the other, 2 s apart: the site-wide Liquipedia pace allows one query every 2 s.
  for (const [i, t] of picked.entries()) {
    const page = decodeURIComponent(t.url.split("/ageofempires/")[1] ?? "");
    if (!page) continue;
    if (i > 0) await new Promise((r) => setTimeout(r, 2100));
    const p = await aoe4Tournament(page);
    if (p && p !== "missing") pages.push(p);
  }
  if (!pages.length) {
    cacheLife("minutes");
    return null;
  }
  // A tournament held back by the pace: try again soon rather than keep a partial list for hours.
  if (pages.length < picked.length) cacheLife("minutes");
  else cacheLife("hours");
  const ids = pages.flatMap((p) => p.stages.flatMap((s) => s.groups.flatMap((g) => g.matches.filter((m) => m.winner).flatMap((m) => m.civDrafts))));
  const { drafts } = await civDrafts(ids, 400);
  const byKind = Object.fromEntries(
    (["land", "hybrid", "water"] as const).map((k) => [k, proMeta(pages, drafts, (name) => mapKindOf(name) === k)]),
  ) as Record<MapKind, ProMeta>;
  return { ...proMeta(pages, drafts), byKind, tournaments: pages.map((p) => ({ page: p.page, name: p.name, tier: p.tier, end: p.end })) };
}
