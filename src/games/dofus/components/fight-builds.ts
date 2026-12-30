import { useMemo } from "react";
import type { Catalog } from "../catalog-lite";
import { sampleFor } from "../examples";
import starters from "../data/starters.json";
import { buildName, type GalleryBuild } from "../gallery";
import { encodeBuild, itemIcon, newBuild, SLOT_IDS, type SlotId } from "../model";
import type { AnyBuild } from "../poutch/setup";
import { sheetOf } from "../poutch/sheet";
import { RIVALS, rivalsOf } from "../rivals";
import { VIDEO_GEARS } from "../video-builds";
import { spellsOf } from "../poutch/spells";
import { creatureOf } from "../poutch/summons";
import { useBuilds } from "./my-data";

export const OFFICIAL = starters as unknown as GalleryBuild[];

/** The gears we hand out: those seen in videos, then our own. */
export const GIVEN: GalleryBuild[] = [...VIDEO_GEARS, ...OFFICIAL];
/** What those drawn at random may wear: the gears of the computer, all as well equipped as one another, and ours for the lower levels. */
export const FOES: GalleryBuild[] = [...RIVALS, ...VIDEO_GEARS.filter((b) => b.level < 199), ...OFFICIAL];
/** Any gear that is not the player's. */
export const LENT: GalleryBuild[] = [...GIVEN, ...RIVALS];
/** The gears seen in videos for a class, the latest first. */
export const videoGears = (cls: string) => VIDEO_GEARS.filter((b) => b.cls === cls);

/** Every gear that can be worn in a fight: those of the videos, ours, the saved ones, and the one made from a pasted list. */
export function useAllBuilds(extra: AnyBuild | null) {
  const [saved, updateSaved, ready] = useBuilds();
  const builds = useMemo(() => new Map<string, AnyBuild>([...LENT, ...saved, ...(extra ? [extra] : [])].map((b) => [b.id, b])), [saved, extra]);
  return { builds, saved, updateSaved, ready };
}

/** The pictures of what a build wears. */
export const iconsOf = (build: AnyBuild | null, cat: Catalog): Partial<Record<SlotId, string>> =>
  Object.fromEntries(SLOT_IDS.flatMap((s) => { const it = build?.slots[s] == null ? undefined : cat.itemById.get(build.slots[s] as number); return it ? [[s, itemIcon(it.ic).replace("-64.png", "-128.png")]] : []; }));

const LETTER = { e: "str", f: "int", w: "cha", a: "agi" } as const;
/**
 * The elements of a class, the one it hits hardest with first, all its spells together: base damage for an AP, what a spell gains cast after cast included.
 * Close calls are common (the classes are balanced), so it only says what to wear first.
 */
function elementsOf(classId: number): ("str" | "int" | "cha" | "agi")[] {
  const sum = { str: 0, int: 0, cha: 0, agi: 0 };
  for (const s of spellsOf(classId)) {
    if (s.common || s.status === "random") continue;
    const gain = s.buffs.reduce((n, b) => n + (b.stat === "base" ? b.min : 0), 0);
    for (const h of s.hits) if (h.el in LETTER) sum[LETTER[h.el as keyof typeof LETTER]] += ((h.min + h.max) / 2 + gain) / Math.max(1, s.ap);
  }
  return (Object.keys(sum) as (keyof typeof sum)[]).sort((a, b) => sum[b] - sum[a]);
}
export const mainElement = (classId: number) => elementsOf(classId)[0];

/** Changing class keeps a gear of the player, and trades one of ours for what suits the new class. */
export const suits = (build: AnyBuild | null, cls: string) => !!build && !LENT.some((b) => b.id === build.id) && (!build.cls || build.cls === cls);

/** The build a class starts with: the latest seen in a video, else made for it, else for its strongest element, and one that lets it summon when that is what it does. */
export function firstBuild(slug: string, cat: Catalog): string {
  const seen = videoGears(slug)[0];
  if (seen) return seen.id;
  const id = cat.classBySlug.get(slug)?.i ?? 0;
  const el = mainElement(id);
  const best = sampleFor(OFFICIAL, slug, el);
  const all = OFFICIAL.filter((b) => !b.cls);
  // Those of its element first, the one that shows it best before the others.
  const open = [...(best && !best.cls ? [best] : []), ...all.filter((b) => b !== best && b.mode?.el?.[0] === el), ...all.filter((b) => b.mode?.el?.[0] !== el)];
  const needs = spellsOf(id).some((s) => !s.common && s.summon?.rows.some((x) => creatureOf(x.id, x.rank)?.slot));
  return (OFFICIAL.find((b) => b.cls === slug) ?? (needs ? open.find((b) => sheetOf(b, cat).summons >= 3) : undefined) ?? open[0])?.id ?? "";
}

/** What the computer starts with when it plays this class. */
export const rivalBuild = (slug: string, cat: Catalog): string => rivalsOf(slug)[0]?.id ?? firstBuild(slug, cat);

/** Examples of 1DIFF for a class, three at most with those seen in videos: its strongest elements first, those the videos leave out. */
export function examplesFor(slug: string, cat: Catalog): GalleryBuild[] {
  const seen = videoGears(slug);
  const first = OFFICIAL.find((b) => b.id === firstBuild(slug, cat));
  const shown = new Set([first, ...seen].map((b) => b?.mode?.el?.[0]));
  const others = elementsOf(cat.classBySlug.get(slug)?.i ?? 0).filter((el) => !shown.has(el)).map((el) => sampleFor(OFFICIAL, slug, el));
  return [first, ...others].filter((b) => b !== undefined).slice(0, 3 - seen.length);
}

/** A build in La Forge, a copy of it when it is not one the player saved. */
export function forgeHref(build: AnyBuild, cls: string, saved: readonly AnyBuild[], lang: "fr" | "en"): string {
  if (build.cls === cls && saved.some((b) => b.id === build.id)) return `/dofus/la-forge?b=${encodeURIComponent(build.id)}`;
  const copy = { ...newBuild(build.id), ...build, source: undefined, cls, name: buildName(build, lang), spells: build.cls === cls ? build.spells : undefined };
  return `/dofus/la-forge?partage=${encodeBuild(copy)}`;
}
