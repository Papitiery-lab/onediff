import { getMapStats } from "@/games/aoe4/aoe4world/client";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import { DATA_CIVS } from "@/games/aoe4/data/civs";
import { ALL_MAPS, gameMap } from "@/games/aoe4/maps/all-maps";
import { mapImage } from "@/games/aoe4/maps/map-images";
import type { Lang, MapKind } from "@/games/aoe4/maps/maps";

export type DraftMap = { slug: string; name: string; image: string | null; kind: MapKind };
export type DraftCiv = { slug: string; name: string };

/** The maps a host can choose (retired ones too with `withRetired`, to show older rooms), named in the reader's language, A-Z. */
export const draftMaps = (lang: Lang, withRetired = false): DraftMap[] =>
  ALL_MAPS.filter((m) => withRetired || !m.retired).map((m) => ({ slug: m.slug, name: lang === "fr" ? m.fr : m.en, image: mapImage(m.slug), kind: m.kind })).sort((a, b) =>
    a.name.localeCompare(b.name, lang),
  );

/** The ranked 1v1 pool on 22/12 (aoe4world), when the live list can't be read. */
const RANKED_FALLBACK = ["dry-arabia", "gorge", "cliffside", "himeyama", "altai", "highwoods", "king-of-the-hill", "canal", "continental"];

/**
 * Ticked by default: the maps of the current ranked 1v1 pool, read from aoe4world's map stats (cached for hours, a 2 KB answer
 * the Maps tool already asks for). The host can tick any other map.
 */
export async function rankedMaps(): Promise<string[]> {
  try {
    const stats = await getMapStats("rm_solo");
    const slugs = stats.data.filter((m) => m.games_count >= 500).map((m) => gameMap(m.map_id)?.slug ?? gameMap(m.map)?.slug).filter((s): s is string => !!s);
    return slugs.length >= 5 ? [...new Set(slugs)] : RANKED_FALLBACK;
  } catch {
    return RANKED_FALLBACK;
  }
}

/** All civilizations, variants included (tournaments allow them), sorted by name. */
export const draftCivs = (lang: Lang): DraftCiv[] =>
  Object.values(DATA_CIVS).map((slug) => ({ slug, name: civLabel(slug, lang) })).sort((a, b) => a.name.localeCompare(b.name, lang));

export const isDraftMap = (slug: string) => gameMap(slug)?.slug === slug && !gameMap(slug)?.retired;
