"use client";

/* What the Dofus, legendary items and prysmaradites of a build do in a fight, in the words of the game, and whether our fights play it. */
import { useLocale, useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { itemName, type Catalog } from "../catalog-lite";
import passives from "../data/passives.json";
import { itemIcon, SLOT_IDS, type Build } from "../model";
import { playedHow } from "../poutch/duel-worn";

type Passive = [fr: string, en: string, frLines: string[], enLines: string[]];
export const PASSIVES = passives as unknown as Record<string, Passive>;

export function PassiveList({ build, cat, narrow = false }: { build: Pick<Build, "slots">; cat: Catalog; /** In a side panel: one column. */ narrow?: boolean }) {
  const t = useTranslations("Dofus");
  const lang = useLocale() as "fr" | "en";
  const worn = SLOT_IDS.flatMap((s) => { const it = build.slots[s] == null ? undefined : cat.itemById.get(build.slots[s] as number); return it && PASSIVES[it.i] ? [it] : []; });
  return (
    <ul className={cn("grid gap-x-6 gap-y-4", !narrow && "sm:max-lg:grid-cols-2")}>
      {worn.map((it) => {
        const how = playedHow(it.i);
        return (
          <li key={it.i} className="grid grid-cols-[44px_minmax(0,1fr)] gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={itemIcon(it.ic)} alt="" width={44} height={44} loading="lazy" className="size-11 object-contain" />
            <div className="min-w-0 space-y-1 text-sm">
              <p className="leading-tight font-semibold">{itemName(it, lang)}</p>
              <p className={cn("text-xs font-medium", how === "no" ? "text-muted-foreground" : "text-success")}>{t(`passivePlayed_${how}`)}</p>
              {PASSIVES[it.i][lang === "en" ? 3 : 2].map((l) => <p key={l} className="leading-snug text-muted-foreground">{l}</p>)}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
