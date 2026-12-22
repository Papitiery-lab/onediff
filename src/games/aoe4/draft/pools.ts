import { civLabel } from "@/games/aoe4/aoe4world/labels";
import { DATA_CIVS } from "@/games/aoe4/data/civs";
import { MAP_IMAGES } from "@/games/aoe4/maps/map-images";
import { MAPS, mapName, type Lang, type MapKind } from "@/games/aoe4/maps/maps";

export type DraftMap = { slug: string; name: string; image: string | null; kind: MapKind };
export type DraftCiv = { slug: string; name: string };

/** Every map with a sheet, in the site's order, named in the reader's language. */
export const draftMaps = (lang: Lang): DraftMap[] =>
  MAPS.map((m) => ({ slug: m.slug, name: mapName(m.name, lang), image: MAP_IMAGES[m.slug] ?? null, kind: m.kind }));

/** Ticked by default: 13 land maps, enough for a BO9 with 2 bans each (the host changes it freely). */
export const DEFAULT_MAPS = [
  "dry-arabia", "cliffside", "fangs", "golden-pit", "highwoods", "marshland", "king-of-the-hill",
  "lipany", "himeyama", "the-pit", "hill-and-dale", "altai", "gorge",
];

/** All civilizations, variants included (tournaments allow them), sorted by name. */
export const draftCivs = (lang: Lang): DraftCiv[] =>
  Object.values(DATA_CIVS).map((slug) => ({ slug, name: civLabel(slug, lang) })).sort((a, b) => a.name.localeCompare(b.name, lang));

export const isDraftMap = (slug: string) => MAPS.some((m) => m.slug === slug);
