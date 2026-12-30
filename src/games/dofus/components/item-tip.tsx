"use client";

import { createContext, useContext, useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useLocale, useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { itemName, tells, typeLabel, type Catalog } from "../catalog-lite";
import { pieceLines } from "../forge-picks";
import { conditionText } from "../locks";
import { canExo, itemIcon, SLOT_IDS, type Build, type Effect, type Item, type SlotId } from "../model";
import { playedHow } from "../poutch/duel-worn";
import { PASSIVES } from "./passive-list";
import { EffectList, StatIcon } from "./stat-icon";
import { useTip } from "./tip";

type Lang = "fr" | "en";

/** What goes on a button that stands for an item: its card opens at a hover, a keyboard focus or a long press. With a place, the card shows the piece as it is worn. */
type ItemTip = { bind: (id: number, worn?: SlotId) => object; open: (el: Element, id: number) => void };
const Ctx = createContext<ItemTip | null>(null);
export const useItemTip = () => useContext(Ctx);
/** Keeps a phone from selecting the text or opening its own menu while the finger stays. */
export const HOLDABLE = "select-none [-webkit-touch-callout:none]";

/** The lines of an item, its passive, then what its set gives: the tier reached in this build stands out. */
export function ItemFacts({ item, effects, build, cat }: { item: Item; effects: Effect[]; build: Build; cat: Catalog }) {
  const t = useTranslations("Dofus");
  const lang = useLocale() as Lang;
  const set = item.s ? cat.setById.get(item.s) : undefined;
  const worn = set ? new Set(SLOT_IDS.flatMap((s) => { const it = cat.itemById.get(build.slots[s] as number); return it?.s === set.i ? [it.i] : []; })).size : 0;
  const tiers = Object.entries(set?.b ?? {}).filter(([, f]) => f.length > 0);
  const passive = PASSIVES[item.i];
  return (
    <div className="space-y-2.5 text-sm">
      {effects.some(tells) && <EffectList meta={cat.meta} effects={effects} lang={lang} className="gap-1" />}
      {passive && <div className={cn(effects.some(tells) && "border-t border-border pt-2")}><p className="flex items-center gap-1.5 font-semibold"><span className="size-2.5 rounded-full bg-mustard" aria-hidden />{passive[lang === "en" ? 1 : 0]}</p>{passive[lang === "en" ? 3 : 2].map((x) => <p key={x} className="text-muted-foreground">{x}</p>)}<p className={cn("mt-1 text-[13px] font-medium", playedHow(item.i) === "no" ? "text-muted-foreground" : "text-success")}>{t(`passivePlayed_${playedHow(item.i)}`)}</p></div>}
      {set && tiers.length > 0 && (
        <div className="border-t border-border pt-2">
          <p className="font-semibold">{itemName(set, lang)}{worn > 0 && <span className="font-normal text-muted-foreground">, {t("tipWorn", { n: worn })}</span>}</p>
          <ul className="mt-1 space-y-1 text-[13px]">
            {tiers.map(([n, f]) => <li key={n} className={cn("rounded-md px-1.5 py-0.5", Number(n) === worn ? "bg-info/15" : "text-muted-foreground")}><b>{t("pieces", { n: Number(n) })}</b><EffectList inline meta={cat.meta} effects={f} lang={lang} /></li>)}
          </ul>
        </div>
      )}
    </div>
  );
}

export function ItemTips({ cat, build, children }: { cat: Catalog; build: Build; children: ReactNode }) {
  const t = useTranslations("Dofus");
  const lang = useLocale() as Lang;
  const { tip, bind, open, close } = useTip();
  // A worn piece is named by its place, below zero: the same ring can stand on two builds, not with the same runes.
  const slot = tip && tip.id < 0 ? SLOT_IDS[-tip.id - 1] : undefined;
  const item = tip ? cat.itemById.get(slot ? (build.slots[slot] as number) : tip.id) : undefined;
  const hovering = !!tip && !tip.touch;
  useEffect(() => {
    if (!hovering) return;
    window.addEventListener("scroll", close, { capture: true, passive: true });
    return () => window.removeEventListener("scroll", close, { capture: true });
  });
  const exo = slot && item && build.exo?.[slot] && canExo(item, build.exo[slot]!) ? build.exo[slot] : undefined;
  /** Beside what it tells about, wherever there is room; at the bottom of the screen under a finger. */
  const settle = (el: HTMLDivElement | null) => {
    if (!el || !tip || tip.touch) return;
    const [w, h] = [el.offsetWidth, el.offsetHeight];
    const right = tip.left + tip.width + 10;
    const left = right + w < window.innerWidth - 8 ? right : tip.left - w - 10 > 8 ? tip.left - w - 10 : Math.max(8, window.innerWidth - w - 8);
    el.style.left = `${left}px`;
    el.style.top = `${Math.max(8, Math.min(tip.top, window.innerHeight - h - 8))}px`;
  };
  return (
    <Ctx value={{ bind: (id, worn) => bind(worn ? -SLOT_IDS.indexOf(worn) - 1 : id), open: (el, id) => open(el, id, true) }}>
      {children}
      {tip && item && createPortal(
        <div className="relative z-[120]">
          {tip.touch && <div className="fixed inset-0 bg-black/40" onClick={close} aria-hidden />}
          <div key={tip.id} ref={settle} role="tooltip" aria-label={itemName(item, lang)} className={cn("fixed space-y-2.5 rounded-xl border border-border bg-card p-3 text-left text-foreground shadow-2xl", tip.touch ? "inset-x-3 bottom-[calc(1rem+env(safe-area-inset-bottom))] mx-auto max-h-[80dvh] max-w-md overflow-y-auto overscroll-contain" : "pointer-events-none max-h-[calc(100dvh-1rem)] w-80 overflow-hidden")}>
            <div className="flex items-start gap-2.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={itemIcon(item.ic)} alt="" width={48} height={48} className="size-12 shrink-0 object-contain" />
              <div className="min-w-0">
                <p className="text-base leading-tight font-bold">{itemName(item, lang)}</p>
                <p className="text-sm text-muted-foreground">{typeLabel(cat.meta, item.t, lang)}, <span className={cn(item.l > build.level && "font-semibold text-danger")}>{t("lvl", { n: item.l })}</span></p>
                {item.q && <p className="text-sm text-muted-foreground">{t("pieceNeeds", { need: conditionText(item.q, (k) => t(`stat.${k}` as "stat.ap"), lang) })}</p>}
              </div>
            </div>
            {exo && <p className="flex items-center gap-1.5 text-sm font-semibold text-info-text"><StatIcon k={exo} />{t("tipExo", { stat: t(`stat.${exo}` as "stat.ap") })}</p>}
            <ItemFacts item={item} effects={slot ? pieceLines(item, slot, build) : item.f} build={build} cat={cat} />
          </div>
        </div>,
        document.body,
      )}
    </Ctx>
  );
}
