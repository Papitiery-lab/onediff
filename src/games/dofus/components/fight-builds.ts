import { useMemo } from "react";
import type { Catalog } from "../catalog-lite";
import starters from "../data/starters.json";
import type { GalleryBuild } from "../gallery";
import { itemIcon, SLOT_IDS, type SlotId } from "../model";
import type { AnyBuild } from "../poutch/setup";
import { sheetOf } from "../poutch/sheet";
import { spellsOf } from "../poutch/spells";
import { creatureOf } from "../poutch/summons";
import { useBuilds } from "./my-data";

export const OFFICIAL = starters as unknown as GalleryBuild[];

/** Every gear that can be worn in a fight: ours, the saved ones, and the one made from a pasted list. */
export function useAllBuilds(extra: AnyBuild | null) {
  const [saved, updateSaved, ready] = useBuilds();
  const builds = useMemo(() => new Map<string, AnyBuild>([...OFFICIAL, ...saved, ...(extra ? [extra] : [])].map((b) => [b.id, b])), [saved, extra]);
  return { builds, saved, updateSaved, ready };
}

/** The pictures of what a build wears. */
export const iconsOf = (build: AnyBuild | null, cat: Catalog): Partial<Record<SlotId, string>> =>
  Object.fromEntries(SLOT_IDS.flatMap((s) => { const it = build?.slots[s] == null ? undefined : cat.itemById.get(build.slots[s] as number); return it ? [[s, itemIcon(it.ic).replace("-64.png", "-128.png")]] : []; }));

/** The build a class starts with: one that lets it summon, when that is what it does. */
export function firstBuild(slug: string, cat: Catalog): string {
  const open = OFFICIAL.filter((b) => !b.cls);
  const needs = spellsOf(cat.classBySlug.get(slug)?.i ?? 0).some((s) => !s.common && s.summon?.rows.some((x) => creatureOf(x.id, x.rank)?.slot));
  return (OFFICIAL.find((b) => b.cls === slug) ?? (needs ? open.find((b) => sheetOf(b, cat).summons >= 3) : undefined) ?? open[0])?.id ?? "";
}
