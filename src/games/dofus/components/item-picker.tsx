"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useTranslations } from "next-intl";
import { ChevronDown, Search, SlidersHorizontal, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { itemName, tells, typeLabel, type Catalog } from "../catalog-lite";
import { LEVEL_BANDS, PRIMARY, SECONDARY, noFilters, searchItems, type ItemFilters } from "../item-search";
import { EXO_KEYS, STAT_BY_ID, canExo, fitsSlot, itemIcon, type Exo, type Item, type SlotId } from "../model";
import { HOLDABLE, useItemTip } from "./item-tip";
import { PASSIVES } from "./passive-list";
import { EffectList, StatIcon } from "./stat-icon";

type Lang = "fr" | "en";
/** The effect lines shown under an item: the stats asked for, then the few that matter most in PvP. */
const FIRST = ["ap", "mp", "range", "summons", "resNeutral", "resEarth", "resFire", "resWater", "resAir", "apDodge", "mpDodge", "apLoss", "mpLoss", "lock", "flee", "vit"];
export function KeyLines({ it, cat, lang, wanted = [] }: { it: Item; cat: Catalog; lang: Lang; wanted?: string[] }) {
  const order = [...wanted, ...FIRST.filter((k) => !wanted.includes(k))];
  const rank = (id: number) => { const n = order.indexOf(STAT_BY_ID[id] ?? ""); return n < 0 ? 99 : n; };
  const first = it.f.filter(tells).sort((a, b) => rank(a[0]) - rank(b[0])).slice(0, Math.max(4, wanted.length + 2));
  const passive = PASSIVES[it.i];
  return (<>
    <EffectList inline meta={cat.meta} effects={first} lang={lang} />
    {passive && <span className="mt-0.5 line-clamp-3">{passive[lang === "en" ? 3 : 2].join(" ")}</span>}
  </>);
}

/** The exotic bonus of a worn item: one of AP, MP or range, or none. Nothing for an item magecraft does not touch. */
export function ExoPicker({ item, value, onChange }: { item: Item; value?: Exo; onChange: (e: Exo | null) => void }) {
  const t = useTranslations("Dofus");
  if (!EXO_KEYS.some((k) => canExo(item, k))) return null;
  return (
    <div className="space-y-1.5">
      <p className="text-sm font-medium">{t("exoTitle")}</p>
      <div role="group" aria-label={t("exoTitle")} className="flex flex-wrap gap-2">
        {EXO_KEYS.map((k) => {
          const own = !canExo(item, k);
          const on = value === k && !own;
          return (
            <button key={k} type="button" aria-pressed={on} disabled={own} title={own ? t("exoOwn") : undefined} onClick={() => onChange(on ? null : k)} className={cn("inline-flex h-10 min-w-16 items-center justify-center gap-1.5 rounded-lg border px-3 text-sm font-semibold disabled:opacity-40", on ? "border-info bg-info/20 ring-1 ring-info" : "border-border hover:border-info/60")}>
              <StatIcon k={k} className="size-5" /> +1 {t(`stat.${k}` as "stat.ap")}
            </button>
          );
        })}
      </div>
      <p className="text-xs text-muted-foreground">{t("exoHint")}</p>
    </div>
  );
}

const STEP = 40;
const CHIP = "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 text-sm whitespace-nowrap";
const chip = (on: boolean) => cn(CHIP, on ? "border-info bg-info/20 font-semibold" : "border-border hover:border-info/60");

const PHONE = "(max-width: 1023px)";
const watchPhone = (f: () => void) => {
  const m = window.matchMedia(PHONE);
  m.addEventListener("change", f);
  return () => m.removeEventListener("change", f);
};

/** A level typed freely, taken into account when it is a level: emptying the field to type another does not jump to 1. */
function LevelInput({ value, label, onChange }: { value: number; label: string; onChange: (n: number) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <input
      type="text" inputMode="numeric" maxLength={3} aria-label={label} value={draft ?? value}
      onFocus={(e) => e.target.select()} onBlur={() => setDraft(null)}
      onChange={(e) => {
        const v = e.target.value.replace(/\D/g, "");
        setDraft(v);
        if (Number(v) >= 1 && Number(v) <= 200) onChange(Number(v));
      }}
      className="h-10 w-14 rounded-lg border border-border bg-background text-center text-base tabular-nums"
    />
  );
}

/** Choosing an item for a place, or for any place when `slot` is null: the whole screen on a phone, a panel under the character on a computer. The filters stay from one place to the next. */
export function ItemPicker({ cat, slot, title, level, maxLevel = level, lang, filters, onFilters, onPick, onClose, night = false, children }: {
  /** Over a fight, always in the night colours. */ night?: boolean;
  cat: Catalog; slot: SlotId | null; title: string; level: number; /** Highest level listed at first, when it is not the character's. */ maxLevel?: number; lang: Lang; filters: ItemFilters; onFilters: (f: ItemFilters) => void; onPick: (id: number) => void; onClose: () => void; children?: ReactNode;
}) {
  const t = useTranslations("Dofus");
  const [more, setMore] = useState(false);
  const [unfold, setUnfold] = useState(false);
  const [shown, setShown] = useState(STEP);
  const box = useRef<HTMLDivElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const label = (k: string) => t(`stat.${k}` as "stat.ap");
  const set = (p: Partial<ItemFilters>) => { onFilters({ ...filters, ...p }); setShown(STEP); };
  const types = useMemo(() => [...new Set(cat.items.filter((i) => !slot || fitsSlot(i, slot)).map((i) => i.t))].sort((a, b) => typeLabel(cat.meta, a, lang).localeCompare(typeLabel(cat.meta, b, lang))), [cat, slot, lang]);
  const type = filters.type !== null && types.includes(filters.type) ? filters.type : null;
  const typeName = useMemo(() => (x: number) => `${typeLabel(cat.meta, x, "fr")} ${typeLabel(cat.meta, x, "en")}`, [cat]);
  const list = useMemo(() => searchItems(cat.items, slot, { ...filters, type }, typeName), [cat, slot, filters, type, typeName]);
  // Nothing found by name inside the filters: say so when the item exists outside them (often a level above the character's).
  const outside = useMemo(() => (list.length === 0 && filters.q ? searchItems(cat.items, slot, { ...noFilters(), q: filters.q }, typeName).length : 0), [cat, slot, filters.q, list.length, typeName]);
  const toggle = (k: string) => {
    const on = filters.stats.includes(k);
    const stats = on ? filters.stats.filter((s) => s !== k) : [...filters.stats, k];
    // A stat just asked for is also what the list is sorted by.
    set({ stats, sort: on ? (filters.sort === k ? (stats.at(-1) ?? "level") : filters.sort) : k });
  };
  const tip = useItemTip();
  const secondary = filters.stats.filter((k) => !PRIMARY.includes(k));
  const touched = filters.q !== "" || filters.min !== 1 || filters.max !== maxLevel || filters.stats.length > 0 || type !== null;
  const phone = useSyncExternalStore(watchPhone, () => window.matchMedia(PHONE).matches, () => false);
  // On a phone the filters wait behind their button, so the items come first. On a computer they only fold while a name is typed.
  const folded = (phone || filters.q !== "") && !unfold;
  const active = filters.stats.length + (type !== null ? 1 : 0) + (filters.min !== 1 || filters.max !== maxLevel ? 1 : 0);

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);
  // On a phone the page behind stays still.
  useEffect(() => {
    if (!phone) return;
    const old = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => { document.documentElement.style.overflow = old; };
  }, [phone]);
  useEffect(() => { box.current?.scrollTo({ top: 0 }); }, [slot]);
  // With a keyboard, typing searches at once. On a phone it would open the keyboard over the list.
  useEffect(() => { if (!window.matchMedia(PHONE).matches) search.current?.focus({ preventScroll: true }); }, [slot]);
  // The next items come by themselves near the end of the list.
  useEffect(() => {
    if (!end.current || shown >= list.length) return;
    const seen = new IntersectionObserver((e) => e.some((x) => x.isIntersecting) && setShown((n) => n + STEP), { root: box.current, rootMargin: "600px" });
    seen.observe(end.current);
    return () => seen.disconnect();
  }, [shown, list.length]);

  const panel = (
    <div role="dialog" aria-label={title} className={cn("fixed inset-0 z-[100] flex flex-col bg-background lg:static lg:z-auto lg:h-[min(720px,calc(100dvh-3rem))] lg:rounded-xl lg:border lg:border-info/50 lg:bg-card", night && "dark text-foreground")}>
      <div className="flex items-center gap-2 border-b border-border px-3 py-2">
        <h3 className="mr-auto min-w-0 truncate text-lg font-bold">{title}</h3>
        <button type="button" onClick={onClose} className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-border px-3 text-sm hover:bg-muted"><X className="size-4" aria-hidden /> {t("close")}</button>
      </div>
      <div ref={box} className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-3 pt-3 pb-[calc(1rem+env(safe-area-inset-bottom))]">
        {children}
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input ref={search} type="search" value={filters.q} onChange={(e) => set({ q: e.target.value })} placeholder={t("searchItem")} aria-label={t("searchItem")} className="h-11 w-full rounded-lg border border-border bg-background pr-3 pl-9 text-base" />
        </div>
        {(phone || folded) && (
          <button type="button" aria-expanded={!folded} onClick={() => setUnfold(folded)} className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-border px-3 text-sm">
            <SlidersHorizontal className="size-4" aria-hidden /> {t("pickFilters")}
            {active > 0 && <span className="rounded-full bg-info-text px-2 text-xs leading-5 font-bold text-background">{active}</span>}
            <ChevronDown className={cn("size-4 text-muted-foreground transition-transform", !folded && "rotate-180")} aria-hidden />
          </button>
        )}
        {!folded && (<>
        <div role="group" aria-label={t("levelFilter")} className="space-y-1.5">
          <div className="flex items-center gap-2 text-sm">
            <span className="mr-auto font-medium">{t("levelFilter")}</span>
            <LevelInput value={filters.min} label={t("pickLevelMin")} onChange={(n) => set({ min: n })} />
            <span className="text-muted-foreground">{t("poutchTo")}</span>
            <LevelInput value={filters.max} label={t("pickLevelMax")} onChange={(n) => set({ max: n })} />
          </div>
          <div className="grid grid-cols-5 gap-1.5">
            {LEVEL_BANDS.map(([a, b]) => {
              const on = filters.min === a && filters.max === b;
              return <button key={a} type="button" aria-pressed={on} onClick={() => set(on ? { min: 1, max: maxLevel } : { min: a, max: b })} className={cn(chip(on), "justify-center px-0 tabular-nums")}>{a === b ? a : `${a}-${b}`}</button>;
            })}
          </div>
        </div>
        {types.length > 1 && (
          <div role="group" aria-label={t("pickType")} className="-mx-3 flex gap-1.5 overflow-x-auto px-3 pb-1">
            {types.map((x) => <button key={x} type="button" aria-pressed={type === x} onClick={() => set({ type: type === x ? null : x })} className={chip(type === x)}>{typeLabel(cat.meta, x, lang)}</button>)}
          </div>
        )}
        <div role="group" aria-label={t("pickPrimary")} className="space-y-1.5">
          <p className="text-sm font-medium">{t("pickPrimary")}</p>
          <div className="flex flex-wrap gap-1.5">
            {PRIMARY.map((k) => <button key={k} type="button" aria-pressed={filters.stats.includes(k)} onClick={() => toggle(k)} className={chip(filters.stats.includes(k))}><StatIcon k={k} />{label(k)}</button>)}
          </div>
        </div>
        <div className="rounded-lg border border-border">
          <button type="button" aria-expanded={more} onClick={() => setMore(!more)} className="flex min-h-11 w-full items-center gap-2 px-3 text-left text-sm font-medium">
            {t("pickSecondary")}
            {secondary.length > 0 && <span className="rounded-full bg-info-text px-2 text-xs leading-5 font-bold text-background">{secondary.length}</span>}
            <ChevronDown className={cn("ml-auto size-4 text-muted-foreground transition-transform", more && "rotate-180")} aria-hidden />
          </button>
          {(more || secondary.length > 0) && (
            <div className="space-y-3 px-3 pb-3">
              {more ? SECONDARY.map((g) => (
                <div key={g.id} role="group" aria-label={t(`groups.${g.id}`)} className="space-y-1.5">
                  <p className="text-xs text-muted-foreground">{t(`groups.${g.id}`)}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {g.keys.map((k) => <button key={k} type="button" aria-pressed={filters.stats.includes(k)} onClick={() => toggle(k)} className={chip(filters.stats.includes(k))}><StatIcon k={k} />{label(k)}</button>)}
                  </div>
                </div>
              )) : (
                <div className="flex flex-wrap gap-1.5">
                  {secondary.map((k) => <button key={k} type="button" aria-pressed onClick={() => toggle(k)} className={chip(true)}><StatIcon k={k} />{label(k)}<X className="size-3.5" aria-hidden /></button>)}
                </div>
              )}
            </div>
          )}
        </div>
        </>)}
        <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
          <p className="mr-auto text-sm font-semibold tabular-nums" aria-live="polite">{t("encCount", { n: list.length })}</p>
          {touched && <button type="button" onClick={() => { onFilters(noFilters(maxLevel)); setShown(STEP); }} className="h-9 px-2 text-sm underline">{t("pickClear")}</button>}
          <label className="flex items-center gap-1.5 text-sm">
            <span className="text-muted-foreground">{t("pickSort")}</span>
            <select value={filters.sort} onChange={(e) => set({ sort: e.target.value })} className="h-9 max-w-36 rounded-lg border border-border bg-background px-2 text-sm">
              <option value="level">{t("levelFilter")}</option>
              <option value="name">{t("pickName")}</option>
              {[...new Set([...filters.stats, ...(["level", "name"].includes(filters.sort) ? [] : [filters.sort])])].map((k) => <option key={k} value={k}>{label(k)}</option>)}
            </select>
          </label>
        </div>
        <ul className="grid gap-1.5 sm:grid-cols-2">
          {list.slice(0, shown).map((it) => (
            <li key={it.i}>
              <button type="button" {...tip?.bind(it.i)} onClick={() => onPick(it.i)} className={cn(tip && HOLDABLE, "flex h-full w-full items-center gap-2.5 rounded-lg border border-border p-2 text-left hover:border-info/60 hover:bg-muted/50")}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={itemIcon(it.ic)} alt="" width={44} height={44} loading="lazy" className="size-11 shrink-0 rounded bg-muted object-contain" />
                <span className="min-w-0">
                  <span className="block text-sm leading-tight font-medium">{itemName(it, lang)}</span>
                  <span className="block text-xs text-muted-foreground">
                    {typeLabel(cat.meta, it.t, lang)} · <span className={cn(it.l > level && "text-danger")}>{t("lvl", { n: it.l })}</span>
                    {it.s ? ` · ${itemName(cat.setById.get(it.s) ?? { n: "", e: "" }, lang)}` : ""}
                  </span>
                  <span className="mt-0.5 block text-xs text-muted-foreground"><KeyLines it={it} cat={cat} lang={lang} wanted={filters.stats} /></span>
                </span>
              </button>
            </li>
          ))}
        </ul>
        {list.length === 0 && (outside > 0 ? (
          <button type="button" onClick={() => set({ ...noFilters(), q: filters.q })} className="min-h-11 w-full rounded-lg border border-info/60 px-3 py-2 text-sm font-semibold">{t("pickOutside", { n: outside })}</button>
        ) : <p className="text-sm text-muted-foreground">{t("pickNone")}</p>)}
        {shown < list.length && <div ref={end} className="h-8" />}
      </div>
    </div>
  );
  return phone ? createPortal(panel, document.body) : panel;
}
