"use client";

import { useState } from "react";
import { Map as MapIcon } from "lucide-react";
import type { DraftMap } from "@/games/aoe4/draft/pools";
import { cn } from "@/lib/utils";

type Kind = "all" | DraftMap["kind"];
export type MapPickerLabels = Record<"all" | "land" | "hybrid" | "water" | "checkAll" | "uncheckAll" | "ranked", string>;

/**
 * The maps of a new draft room: a filter by type (Martin, 22/12: land, hybrid, water), a button to tick or untick every map
 * shown, the ranked pool ticked at first. Plain checkboxes named "map": the form sends them, filtered out or not.
 */
export function DraftMapPicker({ maps, ranked, labels: L }: { maps: DraftMap[]; ranked: string[]; labels: MapPickerLabels }) {
  const [kind, setKind] = useState<Kind>("all");
  const [checked, setChecked] = useState(() => new Set(ranked));
  const shown = maps.filter((m) => kind === "all" || m.kind === kind);
  const allOn = shown.length > 0 && shown.every((m) => checked.has(m.slug));
  const toggleShown = () =>
    setChecked((cur) => {
      const next = new Set(cur);
      for (const m of shown) if (allOn) next.delete(m.slug); else next.add(m.slug);
      return next;
    });
  const toggle = (slug: string) =>
    setChecked((cur) => {
      const next = new Set(cur);
      if (next.has(slug)) next.delete(slug); else next.add(slug);
      return next;
    });
  const rankedSet = new Set(ranked);
  // Ranked maps first, then the others, each in alphabetical order.
  const ordered = [...shown.filter((m) => rankedSet.has(m.slug)), ...shown.filter((m) => !rankedSet.has(m.slug))];

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <div role="group" className="flex flex-wrap gap-1.5">
          {(["all", "land", "hybrid", "water"] as Kind[]).map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={kind === k}
              onClick={() => setKind(k)}
              className={cn("rounded-lg border px-3 py-1.5 text-sm font-medium", kind === k ? "border-brand bg-brand/12" : "border-border hover:border-info")}
            >
              {L[k]} <span className="tabular-nums text-muted-foreground">{k === "all" ? maps.length : maps.filter((m) => m.kind === k).length}</span>
            </button>
          ))}
        </div>
        <button type="button" onClick={toggleShown} className="ml-auto rounded-lg border border-border px-3 py-1.5 text-sm font-medium hover:border-info">
          {allOn ? L.uncheckAll : L.checkAll}
        </button>
      </div>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-7">
        {/* Every map stays in the form (hidden when filtered out), so its tick is sent either way. */}
        {[...ordered, ...maps.filter((m) => !ordered.includes(m))].map((m) => {
          const visible = kind === "all" || m.kind === kind;
          return (
            <label
              key={m.slug}
              // Out of the page's rise-in animation: a tile shown by the filter would stay invisible.
              data-motion="1"
              className={cn(
                "group relative cursor-pointer overflow-hidden rounded-lg border border-border bg-muted/30 opacity-55 transition has-[:checked]:border-brand has-[:checked]:opacity-100 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-info",
                !visible && "hidden",
              )}
            >
              <input type="checkbox" name="map" value={m.slug} checked={checked.has(m.slug)} onChange={() => toggle(m.slug)} className="peer sr-only" />
              {m.image ? (
                // eslint-disable-next-line @next/next/no-img-element -- 220 px WebP thumbnails
                <img src={m.image} alt="" loading="lazy" width={220} height={220} className="aspect-square w-full object-cover" />
              ) : (
                <span aria-hidden className="grid aspect-square w-full place-items-center bg-info-surface text-info-text"><MapIcon className="size-8" /></span>
              )}
              <span className="block truncate px-1.5 py-1 text-center text-[11px] font-medium sm:text-xs">{m.name}</span>
              {rankedSet.has(m.slug) ? <span className="absolute left-1 top-1 rounded bg-brand/90 px-1.5 text-[10px] font-semibold text-on-brand">{L.ranked}</span> : null}
            </label>
          );
        })}
      </div>
    </div>
  );
}
