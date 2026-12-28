"use client";

import { useState, type ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ClipboardPaste, Save } from "lucide-react";
import { cn } from "@/lib/utils";
import { buildName, type GalleryBuild } from "../gallery";
import type { CapKey } from "../model";
import { StatIcon } from "./stat-icon";

const ELEMENTS: { cap: CapKey; el: "earth" | "fire" | "water" | "air" }[] = [{ cap: "str", el: "earth" }, { cap: "int", el: "fire" }, { cap: "cha", el: "water" }, { cap: "agi", el: "air" }];
/** Among our builds, the one that shows an element best: made for the class first, then the highest level, then the hardest hitting. */
export function sampleFor(builds: GalleryBuild[], cls: string, cap: CapKey): GalleryBuild | undefined {
  const kinds = ["-damage-", "-mobile-", "-crit-"];
  const rank = (b: GalleryBuild) => (b.cls === cls ? 1e6 : 0) + b.level * 10 - kinds.findIndex((k) => b.id.includes(k));
  return builds
    .filter((b) => (!b.cls || b.cls === cls) && b.mode?.el?.length === 1 && b.mode.el[0] === cap && kinds.some((k) => b.id.includes(k)))
    .sort((a, b) => rank(b) - rank(a))[0];
}

export type Pasted = { worn: number; unknown: string[]; main: CapKey };

/** What to wear at the Poutch: a ready-made gear in one tap, a saved build, or a pasted list of items. */
export function GearPicker({ value, samples, cls, options, onChoose, onPaste, pasted, onSave }: {
  value: string; samples: GalleryBuild[]; cls: string; /** The options of the full list. */ options: ReactNode;
  onChoose: (id: string) => void; onPaste: (text: string) => Pasted;
  /** What the last list gave, while that gear is worn. */
  pasted: Pasted | null; /** Keeps the pasted gear, until it is done. */ onSave: (() => void) | null;
}) {
  const t = useTranslations("Dofus");
  const lang = useLocale() as "fr" | "en";
  const [text, setText] = useState("");
  const [failed, setFailed] = useState(false);
  return (
    <div className="space-y-4 rounded-xl border border-border bg-card p-3">
      <div className="space-y-1.5">
        <p className="text-sm font-semibold">{t("poutchSample")}</p>
        <div className="grid grid-cols-4 gap-1.5">
          {ELEMENTS.map(({ cap, el }) => {
            const b = sampleFor(samples, cls, cap);
            return b && (
              <button key={el} type="button" onClick={() => onChoose(b.id)} aria-pressed={value === b.id} title={buildName(b, lang)} className={cn("grid min-h-14 place-items-center gap-1 rounded-lg border px-1 py-1.5 text-xs", value === b.id ? "border-brand bg-brand/15 font-semibold" : "border-border bg-background hover:border-brand/50")}>
                <StatIcon k={cap} className="size-5" />{t(`poutchEl_${el}`)}
              </button>
            );
          })}
        </div>
      </div>
      <label className="block space-y-1.5 text-sm font-semibold">
        <span>{t("poutchAllGear")}</span>
        <select value={value} onChange={(e) => onChoose(e.target.value)} className="h-11 w-full rounded-lg border border-border bg-background px-2 text-sm font-medium">
          <option value="">{t("poutchNoGear")}</option>
          {options}
        </select>
      </label>
      <div className="space-y-1.5">
        <label htmlFor="poutch-list" className="block text-sm font-semibold">{t("poutchPaste")}</label>
        <textarea id="poutch-list" value={text} onChange={(e) => { setText(e.target.value); setFailed(false); }} rows={4} placeholder={t("importPlaceholder")} className="w-full rounded-lg border border-border bg-background p-2 text-base sm:text-sm" />
        <p className="text-xs text-muted-foreground">{t("poutchPasteHelp")}</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={!text.trim()} onClick={() => setFailed(onPaste(text).worn === 0)} className="btn-press inline-flex h-11 flex-1 items-center justify-center gap-2 bg-brand px-4 text-sm font-bold text-on-brand disabled:opacity-60 sm:flex-none"><ClipboardPaste className="size-4" aria-hidden />{t("poutchWear")}</button>
          {pasted && onSave && <button type="button" onClick={onSave} className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-lg border border-border px-4 text-sm font-medium hover:bg-muted sm:flex-none"><Save className="size-4" aria-hidden />{t("poutchKeep")}</button>}
        </div>
        <div aria-live="polite" className="space-y-1 text-sm">
          {failed ? <p>{t("poutchPasteNone")}</p> : pasted && (
            <>
              <p>{t("poutchPasted", { n: pasted.worn, stat: t(`stat.${pasted.main}`) })}</p>
              {pasted.unknown.length > 0 && <p className="text-muted-foreground">{t("importUnknown")} {pasted.unknown.slice(0, 8).join(", ")}{pasted.unknown.length > 8 ? "…" : ""}</p>}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
