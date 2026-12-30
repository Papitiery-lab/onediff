"use client";

import type { ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Lock, PenLine, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { itemName, tells, type Catalog } from "../catalog-lite";
import { canForge, dracoKind, type Draco, type DracoKind, type Hand, type Rune } from "../mage";
import { itemIcon, slotKind, type Build, type Exo, type SlotId } from "../model";
import { DRACO_COLOR, DracoGem } from "./forge-options";
import { useItemTip } from "./item-tip";
import { useMageNames } from "./mage-names";
import { PASSIVES } from "./passive-list";
import { EffectList, StatIcon } from "./stat-icon";

/** What magecraft really does to a worn piece. */
export type Crafted = { s: SlotId; exo?: Exo; rune?: Rune; draco?: Draco; hand?: Hand };

/** The 16 places of a build, one line each, with the item's name in full. Touching a line opens its piece, or the search for a free place. */
export function GearList({ build, cat, kept, crafted, excluded, onOpen }: { build: Build; cat: Catalog; kept: ReadonlySet<SlotId>; crafted: Crafted[]; /** Places emptied by an exclusion, until the next search. */ excluded: readonly SlotId[]; onOpen: (s: SlotId) => void }) {
  const t = useTranslations("Dofus");
  const lang = useLocale() as "fr" | "en";
  const { dracoName, forgedName, runeName } = useMageNames();
  const tip = useItemTip();
  // A pet and a mount share one place in the game.
  const beast: SlotId = build.slots.mount != null ? "mount" : "pet";
  const slots: SlotId[] = ["hat", "amulet", "cloak", "belt", "boots", "weapon", "shield", "ring1", "ring2", beast, "d1", "d2", "d3", "d4", "d5", "d6"];
  const wasExcluded = (s: SlotId) => excluded.includes(s) || (s === beast && excluded.includes("mount"));
  const kinds = (Object.keys(DRACO_COLOR) as DracoKind[]).filter((k) => crafted.some((c) => c.draco && dracoKind(c.draco) === k));
  const any = (f: (c: Crafted) => unknown) => crafted.some(f);
  const legend: [boolean, string, ReactNode, string][] = [
    [any((c) => c.exo), "exo", <b key="e" className="text-xs">+1</b>, t("legendExo")],
    [kept.size > 0, "kept", <Lock key="k" className="size-3.5" aria-hidden />, t("legendKept")],
    [slots.some((s) => build.slots[s] != null && !!PASSIVES[build.slots[s] as number]), "passive", <span key="p" className="size-2.5 rounded-full bg-mustard" />, t("legendPassive")],
  ];
  return (
    <section data-motion="1" aria-label={t("gearTitle")} className="rounded-xl border border-border bg-card p-3 sm:p-4">
      <h3 className="text-base font-bold">{t("gearTitle")}</h3>
      <p className="text-sm text-muted-foreground">{t("gearHint")}</p>
      <ul className="mt-2 grid gap-x-5 sm:grid-cols-2 xl:max-[1400px]:grid-cols-1">
        {slots.map((s) => {
          const it = build.slots[s] == null ? undefined : cat.itemById.get(build.slots[s] as number);
          const c = crafted.find((x) => x.s === s);
          const name = s === beast ? t("petOrMount") : t(`slots.${s}` as "slots.amulet");
          return (
            <li key={s} data-motion="1" className="border-t border-border">
              <button type="button" {...(it && tip?.bind(it.i, s))} onClick={() => onOpen(s)} className="flex min-h-14 select-none w-full items-center gap-3 rounded-lg py-1.5 text-left hover:bg-muted/50">
                {it ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={itemIcon(it.ic)} alt="" width={44} height={44} loading="lazy" className="size-11 shrink-0 rounded-lg bg-muted/60 object-contain" />
                ) : <span className="grid size-11 shrink-0 place-items-center rounded-lg border border-dashed border-border"><Plus className="size-4 text-muted-foreground" aria-hidden /></span>}
                <span className="min-w-0 flex-1 text-[13px] leading-snug text-muted-foreground">
                  <span className={cn("block text-[15px] leading-tight", it && "font-semibold text-foreground")}>{it ? itemName(it, lang) : name}</span>
                  {it ? <span className="block">{name}, <span className={cn(it.l > build.level && "text-danger")}>{t("lvl", { n: it.l })}</span>{c?.exo && <>, exo +1 {t(`stat.${c.exo}` as "stat.ap")}</>}{c?.rune && <>, {t("gearRune", { name: runeName(it, c.rune) })}</>}</span> : <span className={cn("block", wasExcluded(s) && "text-foreground")}>{t(wasExcluded(s) ? "gearExcluded" : "gearEmpty")}</span>}
                  {it && slotKind(s) === "relic" && it.f.some(tells) && <EffectList inline meta={cat.meta} effects={it.f} lang={lang} className="mt-0.5 text-foreground" />}
                  {it && slotKind(s) === "relic" && PASSIVES[it.i] && <span className="mt-0.5 line-clamp-6">{PASSIVES[it.i][lang === "en" ? 3 : 2].join(" ")}</span>}
                  {c?.draco && <span className="flex items-start gap-1.5"><DracoGem kind={dracoKind(c.draco)} className="mt-1 ml-0.5 size-2.5 rounded-[2px]" />{t("gearDraco", { name: dracoName(c.draco) })}</span>}
                  {c?.hand && <span className="flex items-center gap-1.5"><PenLine className="size-3.5" aria-hidden />{t("gearHand", { n: c.hand.length })}</span>}
                  {it && s === "weapon" && build.forged && canForge(it.f) && <span className="flex items-center gap-1.5"><StatIcon k={build.forged.to} className="size-3.5" />{forgedName(build.forged)}</span>}
                </span>
                {it && kept.has(s) && <Lock className="size-4 shrink-0 text-info-text" aria-label={t("keepPiece")} />}
              </button>
            </li>
          );
        })}
      </ul>
      {(kinds.length > 0 || legend.some(([on]) => on)) && (
        <ul className="mt-2 space-y-1 border-t border-border pt-3 text-[13px] text-muted-foreground">
          {kinds.map((k) => <li key={k} className="flex items-center gap-2"><span className="grid w-5 shrink-0 place-items-center"><DracoGem kind={k} className="size-3" /></span>{t(`legendGem.${k}` as "legendGem.str")}</li>)}
          {legend.filter(([on]) => on).map(([, id, icon, text]) => <li key={id} className="flex items-center gap-2"><span className="grid w-5 shrink-0 place-items-center">{icon}</span>{text}</li>)}
        </ul>
      )}
    </section>
  );
}
