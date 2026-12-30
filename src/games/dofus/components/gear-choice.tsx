"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { className as classLabel, type Catalog } from "../catalog-lite";
import { exampleOf, KINDS, LEVELS, type Kind } from "../examples";
import { buildName } from "../gallery";
import type { AnyBuild } from "../poutch/setup";
import { rivalsOf } from "../rivals";
import { examplesFor, OFFICIAL, videoGears } from "./fight-builds";
import { StatIcon } from "./stat-icon";

const ELEMENTS = [["str", "earth"], ["int", "fire"], ["cha", "water"], ["agi", "air"]] as const;
/** How many builds of the player show at first. */
const FEW = 3;
const CHIP = "min-h-11 rounded-lg border px-2 text-sm";
const tone = (on: boolean) => (on ? "border-info bg-info/15 font-semibold" : "border-border bg-background hover:border-info/50");

/** A gear to wear: the builds of the player first, then those seen in videos for the class, then examples of 1DIFF up to three in all, and the others by kind, element and level. */
export function GearChoice({ value, cls, cat, saved, computer, pasted, onChoose }: {
  value: string; cls: string; cat: Catalog; /** Those of the player, on this device or account. */ saved: readonly AnyBuild[];
  /** For who the computer plays: its own gears take the place of those of the videos. */ computer?: boolean;
  /** A gear that is not saved, being worn or not. */ pasted?: AnyBuild | null; onChoose: (id: string) => void;
}) {
  const t = useTranslations("Dofus");
  const lang = useLocale() as "fr" | "en";
  const examples = examplesFor(cls, cat);
  // One of the computer stays in sight once somebody else wears it.
  const rivals = rivalsOf(cls);
  const lent = !!computer || rivals.some((b) => b.id === value);
  const seen = lent ? rivals : videoGears(cls);
  const [all, setAll] = useState(false);
  const [more, setMore] = useState(false);
  const [kind, setKind] = useState<Kind>("damage");
  const [level, setLevel] = useState<number>(LEVELS[0]);
  // The one worn stays in sight, then those of this class.
  const rank = (b: AnyBuild) => (b.id === value ? 2 : 0) + (b.cls === cls ? 1 : 0);
  const mine = [...(pasted ? [pasted] : []), ...[...saved].sort((a, b) => rank(b) - rank(a))];
  const worn = OFFICIAL.find((b) => b.id === value);
  const row = (id: string, name: string, of?: string) => {
    const other = of && of !== cls ? cat.classBySlug.get(of) : undefined;
    return <li key={id}>
      <button type="button" aria-pressed={value === id} onClick={() => onChoose(id)} className={cn("flex w-full items-center gap-2 text-left", CHIP, "px-3", tone(value === id))}>
        <span className="min-w-0 flex-1 truncate">{name}{other && <span className="text-muted-foreground"> · {classLabel(other, lang)}</span>}</span>{value === id && <Check className="size-4 shrink-0 text-info" aria-hidden />}
      </button>
    </li>;
  };
  return (
    <div className="space-y-3">
      {mine.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-sm font-semibold">{t("myBuilds")}</p>
          <ul className="space-y-1.5">{(all ? mine : mine.slice(0, FEW)).map((b) => row(b.id, b.name, b.cls))}</ul>
          {mine.length > FEW && <button type="button" onClick={() => setAll(!all)} aria-expanded={all} className="min-h-11 text-sm font-medium text-info">{all ? t("gearLess") : t("gearMine", { n: mine.length - FEW })}</button>}
        </div>
      )}
      {seen.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-sm font-semibold">{t("gearVideos")}{lent && <span className="font-normal text-muted-foreground"> {t("gearRivals")}</span>}</p>
          <ul className="space-y-1.5">{seen.map((b) => row(b.id, buildName(b, lang)))}</ul>
        </div>
      )}
      <div className="space-y-1.5">
        <p className="text-sm font-semibold">{t("gearExamples")} <span className="font-normal text-muted-foreground">{t("gearExamplesNote")}</span></p>
        <ul className="space-y-1.5">{[...examples, ...(worn && !examples.includes(worn) ? [worn] : [])].map((b) => row(b.id, buildName(b, lang)))}</ul>
        <button type="button" onClick={() => setMore(!more)} aria-expanded={more} className="flex min-h-11 items-center gap-1 text-sm font-medium text-info">{more ? t("gearLess") : t("gearMore")}<ChevronDown className={cn("size-4 transition-transform", more && "rotate-180")} aria-hidden /></button>
        {more && (
          <div className="space-y-2.5 rounded-lg border border-border p-2.5">
            <div role="group" aria-label={t("gearKind")} className="flex flex-wrap gap-1.5">
              {KINDS.map((k) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} className={cn(CHIP, tone(kind === k))}>{t(`gearKind_${k}`)}</button>)}
            </div>
            <div role="group" aria-label={t("gearLevel")} className="grid grid-cols-3 gap-1.5">
              {LEVELS.map((l) => <button key={l} type="button" aria-pressed={level === l} disabled={!ELEMENTS.some(([cap]) => exampleOf(OFFICIAL, cls, kind, cap, l))} onClick={() => setLevel(l)} className={cn(CHIP, tone(level === l), "disabled:opacity-40")}>{t("lvl", { n: l })}</button>)}
            </div>
            <div role="group" aria-label={t("gearWear")} className="space-y-1.5">
              <p className="text-xs text-muted-foreground">{t("gearWear")}</p>
              <div className="grid grid-cols-4 gap-1.5">
                {ELEMENTS.map(([cap, el]) => {
                  const b = exampleOf(OFFICIAL, cls, kind, cap, level);
                  return <button key={el} type="button" disabled={!b} aria-pressed={!!b && value === b.id} title={b && buildName(b, lang)} onClick={() => b && onChoose(b.id)} className={cn("grid min-h-14 place-items-center gap-1 rounded-lg border px-1 py-1.5 text-xs disabled:opacity-40", tone(!!b && value === b.id))}><StatIcon k={cap} className="size-5" />{t(`poutchEl_${el}`)}</button>;
                })}
              </div>
            </div>
            <button type="button" aria-pressed={!value} onClick={() => onChoose("")} className={cn("w-full", CHIP, tone(!value))}>{t("poutchNoGear")}</button>
          </div>
        )}
      </div>
    </div>
  );
}
