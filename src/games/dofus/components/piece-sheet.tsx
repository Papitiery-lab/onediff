"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { useLocale, useTranslations } from "next-intl";
import { ArrowRight, Ban, Lock, Search, Trash2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { itemName, type Catalog } from "../catalog-lite";
import { conditionText } from "../locks";
import { applyForge, applyHand, applyRune, canForge, canRune, dracoKind, dracosFor, ELEMENTS, POTIONS, TRANSCEND, worked, type Draco, type Forged, type Rune } from "../mage";
import { canExo, itemIcon, STAT_BY_ID, type Build, type Effect, type Exo, type Item, type SlotId } from "../model";
import { DracoGem, Switch } from "./forge-options";
import { ExoPicker } from "./item-picker";
import { useMageNames } from "./mage-names";
import { HandLines } from "./hand-lines";
import { ItemFacts } from "./item-tip";
import { EffectList, StatIcon } from "./stat-icon";

const SELECT = "h-11 w-full rounded-lg border border-border bg-card px-3 text-sm";
const ACTION = "flex h-11 items-center justify-center gap-1.5 rounded-lg border border-border text-sm font-semibold hover:border-info/60";

/** One worn piece, over the page: keep it or not, and what magecraft does to it. */
export function PieceSheet({ item, slot, build, kept, cat, onKeep, onExo, onRune, onDraco, onForged, onHand, onSwap, onRemove, onBan, onClose }: {
  item: Item; slot: SlotId; build: Build; kept: boolean; cat: Catalog; onKeep: () => void; onExo: (e: Exo | null) => void; onRune: (r: Rune | null) => void; onDraco: (d: Draco | null) => void; onForged: (x: Forged | null) => void; /** The value typed for a line; null for the value: back to the one La Forge counts; null for both: all of them. */ onHand: (id: number | null, n: number | null) => void; onSwap: () => void; onRemove: () => void; onBan: () => void; onClose: () => void;
}) {
  const t = useTranslations("Dofus");
  const lang = useLocale() as "fr" | "en";
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const back = document.activeElement as HTMLElement | null;
    box.current?.focus();
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    const old = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", esc); document.documentElement.style.overflow = old; back?.focus?.({ preventScroll: true }); };
  }, [onClose]);

  const { amount, dracoName, runeName } = useMageNames();
  const exo = build.exo?.[slot] && canExo(item, build.exo[slot]!) ? build.exo[slot] : undefined;
  const rune = !exo && build.rune?.[slot] && canRune(item, item.f, build.rune[slot]!) ? build.rune[slot]! : undefined;
  const before = rune ? applyRune(item.f, rune) : item.f;
  const dracos = dracosFor(item, before);
  const draco = build.draco?.[slot] && dracos.includes(build.draco[slot]!) ? build.draco[slot]! : undefined;
  const made = worked(item, rune, draco, !!exo);
  const hand = build.hand?.[slot];
  const after = hand ? applyHand(item, made, hand) : made;
  const pairs = draco ? before.flatMap((e, i): [Effect, Effect | undefined][] => (draco === "ebony" ? (made.some((x) => x[0] === e[0] && x[2] === e[2]) ? [] : [[e, undefined]]) : made[i][0] !== e[0] ? [[e, made[i]]] : [])) : [];
  const gained = draco === "ebony" ? made.filter((x) => !before.some((e) => e[0] === x[0])) : [];
  const mageable = canExo(item, "ap") || canExo(item, "mp") || canExo(item, "range");
  const overs = item.f.filter((e) => canRune(item, item.f, `o${e[0]}`) && STAT_BY_ID[e[0]]);
  const forged = slot === "weapon" && canForge(item.f) ? build.forged : undefined;
  const set = item.s ? cat.setById.get(item.s) : undefined;

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/60 lg:items-center lg:p-6" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={itemName(item, lang)} className="max-h-[92dvh] w-full max-w-lg space-y-3 overflow-y-auto overscroll-contain rounded-t-2xl border border-border bg-card p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] outline-none lg:rounded-2xl">
        <div className="flex items-start gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={itemIcon(item.ic).replace("-64.png", "-128.png")} alt="" width={64} height={64} className="size-16 shrink-0 object-contain" />
          <div className="min-w-0 flex-1"><h3 className="text-lg leading-tight font-bold">{itemName(item, lang)}</h3><p className="text-sm text-muted-foreground">{t("lvl", { n: item.l })}{set ? `, ${itemName(set, lang)}` : ""}</p>{item.q && <p className="text-sm text-muted-foreground">{t("pieceNeeds", { need: conditionText(item.q, (k) => t(`stat.${k}` as "stat.ap"), lang) })}</p>}</div>
          <button type="button" onClick={onClose} aria-label={t("close")} className="grid size-10 shrink-0 place-items-center rounded-lg border border-border hover:bg-muted"><X className="size-4" aria-hidden /></button>
        </div>
        <div className="flex items-center justify-between rounded-xl border border-border bg-background py-1 pr-1.5 pl-3">
          <span className="flex items-center gap-2 font-semibold"><Lock className="size-4" aria-hidden />{t("keepPiece")}</span><Switch on={kept} label={t("keepPiece")} onChange={onKeep} />
        </div>
        <div className="grid grid-cols-3 gap-2">
          <button type="button" onClick={onSwap} className={ACTION}><Search className="size-4" aria-hidden />{t("pieceSwap")}</button>
          <button type="button" onClick={onRemove} className={ACTION}><Trash2 className="size-4" aria-hidden />{t("remove")}</button>
          <button type="button" onClick={onBan} title={t("ban")} className={ACTION}><Ban className="size-4" aria-hidden />{t("pieceBan")}</button>
        </div>
        {slot === "weapon" && canForge(item.f) && (
          <div className="space-y-2 rounded-xl border border-border bg-background p-3">
            <p className="text-sm font-medium">{t("forgedTitle")}</p>
            <div role="group" aria-label={t("forgedTitle")} className="grid grid-cols-5 gap-1.5">
              {([null, ...ELEMENTS] as const).map((el) => {
                const on = (forged?.to ?? null) === el;
                return <button key={el ?? "n"} type="button" aria-pressed={on} onClick={() => onForged(el ? { to: el, rate: forged?.rate ?? 100 } : null)} className={cn("flex min-h-14 flex-col items-center justify-center gap-1 rounded-lg border text-[13px]", on ? "border-info bg-info/15 font-semibold text-info-text" : "border-border hover:border-info/60")}><StatIcon k={el ?? "neutral"} className="size-5" />{t(({ str: "elEarth", int: "elFire", cha: "elWater", agi: "elAir", n: "elNeutral" } as const)[el ?? "n"])}</button>;
              })}
            </div>
            {forged && (
              <>
                <select value={forged.rate} aria-label={t("forgedPotion")} onChange={(e) => onForged({ to: forged.to, rate: Number(e.target.value) as Forged["rate"] })} className={SELECT}>
                  {POTIONS.map((r) => <option key={r} value={r}>{t(`forgedRate${r}`)}</option>)}
                </select>
                {item.f.map((e, i) => [e, applyForge(item.f, forged)[i]] as const).filter(([a, b]) => a !== b).map(([a, b], i) => (
                  <div key={i} className="flex flex-wrap items-center justify-between gap-2 text-sm"><span className="text-muted-foreground line-through"><EffectList inline meta={cat.meta} effects={[a]} lang={lang} /></span><ArrowRight className="size-4 shrink-0 text-muted-foreground" aria-hidden /><b><EffectList inline meta={cat.meta} effects={[b]} lang={lang} /></b></div>
                ))}
              </>
            )}
            <p className="text-[13px] text-muted-foreground">{t("forgedHint")}</p>
          </div>
        )}
        {mageable && (
          <>
            <div className="space-y-2 rounded-xl border border-border bg-background p-3">
              <p className="flex items-center gap-2 text-sm font-medium">{draco && <DracoGem kind={dracoKind(draco)} />}{t("optDraco")}</p>
              {dracos.length ? (
                <select value={draco ?? ""} aria-label={t("optDraco")} onChange={(e) => onDraco((e.target.value || null) as Draco | null)} className={SELECT}>
                  <option value="">{t("noneF")}</option>
                  {dracos.some((d) => dracoKind(d) !== "ivory") && <optgroup label={t("dracoGroupAttack")}>{dracos.filter((d) => dracoKind(d) !== "ivory").map((d) => <option key={d} value={d}>{dracoName(d)}</option>)}</optgroup>}
                  {dracos.some((d) => dracoKind(d) === "ivory") && <optgroup label={t("dracoGroupRes")}>{dracos.filter((d) => dracoKind(d) === "ivory").map((d) => <option key={d} value={d}>{dracoName(d)}</option>)}</optgroup>}
                </select>
              ) : <p className="text-sm text-muted-foreground">{t("dracoNone")}</p>}
              {pairs.map(([a, b]) => (
                <p key={a[0]} className="flex items-center justify-between gap-2 text-sm"><span className="text-muted-foreground line-through">{amount(a[0], a[2])}</span>{b && <><ArrowRight className="size-4 shrink-0 text-muted-foreground" aria-hidden /><b className="flex items-center gap-1.5"><StatIcon k={STAT_BY_ID[b[0]]} />{amount(b[0], b[2])}</b></>}</p>
              ))}
              {gained.map((e) => <p key={e[0]} className="flex items-center justify-end gap-1.5 text-sm font-bold"><StatIcon k={STAT_BY_ID[e[0]]} />{amount(e[0], e[2])}</p>)}
              {draco && <p className="text-[13px] text-muted-foreground">{t("dracoLast")}</p>}
            </div>
            <div className="rounded-xl border border-border bg-background p-3"><ExoPicker item={item} value={exo} onChange={onExo} /></div>
            <div className="space-y-2 rounded-xl border border-border bg-background p-3">
              <p className="text-sm font-medium">{t("optRunes")}</p>
              {exo ? <p className="text-sm text-muted-foreground">{t("runeOrExo")}</p> : (
                <select value={rune ?? ""} aria-label={t("optRunes")} onChange={(e) => onRune((e.target.value || null) as Rune | null)} className={SELECT}>
                  <option value="">{t("noneF")}</option>
                  <optgroup label={t("optTranscend")}>{Object.entries(TRANSCEND).map(([id, n]) => <option key={id} value={`t${id}`}>{amount(Number(id), n)}</option>)}</optgroup>
                  {overs.length > 0 && <optgroup label={t("optOver")}>{overs.map((e) => <option key={e[0]} value={`o${e[0]}`}>{runeName(item, `o${e[0]}`)}</option>)}</optgroup>}
                </select>
              )}
            </div>
          </>
        )}
        <HandLines key={`${item.i}${rune ?? ""}${draco ?? ""}`} item={item} made={made} after={after} hand={hand} roll={build.roll} onHand={onHand} />
        <details className="rounded-xl border border-border bg-background p-3" open>
          <summary className="cursor-pointer text-sm font-medium">{t("pieceLines")}</summary>
          <div className="mt-2"><ItemFacts item={item} effects={applyForge(after, forged)} build={build} cat={cat} /></div>
        </details>
      </div>
    </div>,
    document.body,
  );
}
