"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { Check, ChevronDown, LayoutGrid, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "@/components/common/toaster";
import { className as classLabel, itemName, typeLabel, type Catalog } from "../catalog-lite";
import { FAMILIES, place, remove, toggleKeep, type Draft } from "../forge";
import { ban, bannedOf, byName, dofusTiles, keepFrom, toggleMissing } from "../forge-picks";
import { itemIcon, SLOT_IDS, type Build, type Item, type SlotId } from "../model";
import { Switch } from "./forge-options";
import { HOLDABLE, useItemTip } from "./item-tip";

type Lang = "fr" | "en";
type Props = { draft: Draft; cat: Catalog; lang: Lang; onChange: (d: Draft) => void };
const Pic = ({ it, className }: { it: Item; className?: string }) => (
  // eslint-disable-next-line @next/next/no-img-element
  <img src={itemIcon(it.ic)} alt="" width={32} height={32} loading="lazy" className={cn("size-8 shrink-0 object-contain", className)} />
);

/** Finds an item by its name, right in the page. `note` says what already holds for an item. */
function ItemSearch({ cat, lang, label, note, onPick }: { cat: Catalog; lang: Lang; label: string; note: (it: Item) => string | null; onPick: (it: Item) => void }) {
  const t = useTranslations("Dofus");
  const tip = useItemTip();
  const [q, setQ] = useState("");
  const found = useMemo(() => byName(cat.items, q, lang), [cat, q, lang]);
  const take = (it: Item) => { onPick(it); setQ(""); };
  return (
    <div>
      <label className="flex h-11 scroll-mt-20 items-center gap-2 rounded-lg border border-border bg-background px-3 focus-within:border-info">
        <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        <input type="text" enterKeyHint="search" autoComplete="off" value={q} aria-label={label} placeholder={label} onFocus={(e) => { /* Phones: the names found must stay above the keyboard and the button. */ if (!window.matchMedia("(min-width: 1024px)").matches) e.target.parentElement?.scrollIntoView({ block: "start" }); }} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && found[0]) take(found[0]); if (e.key === "Escape") setQ(""); }} className="h-full min-w-0 flex-1 bg-transparent text-base outline-none" />
        {q && <button type="button" aria-label={t("clear")} onClick={() => setQ("")} className="-mr-2 grid size-10 place-items-center text-muted-foreground"><X className="size-4" aria-hidden /></button>}
      </label>
      <div aria-live="polite">
        {found.length > 0 && <p className="mt-1.5 hidden text-[13px] text-muted-foreground pointer-coarse:block">{t("tipHold")}</p>}
        {found.length > 0 && (
          <ul className="mt-1.5 divide-y divide-border rounded-lg border border-border bg-background">
            {found.map((it) => {
              const n = note(it);
              return (
                <li key={it.i}><button type="button" {...tip?.bind(it.i)} onClick={() => take(it)} className="flex select-none min-h-12 w-full items-center gap-2 px-2 py-1 text-left hover:bg-muted">
                  <Pic it={it} />
                  <span className="min-w-0 flex-1 leading-tight"><span className="block text-[15px] font-semibold">{itemName(it, lang)}</span><span className="block text-[13px] text-muted-foreground">{typeLabel(cat.meta, it.t, lang)}, {t("lvl", { n: it.l })}{n && <>, <b className="text-info-text">{n}</b></>}</span></span>
                </button></li>
              );
            })}
          </ul>
        )}
        {found.length === 0 && q.trim().length > 2 && <p className="mt-1.5 text-sm text-muted-foreground">{t("nameNone")}</p>}
      </div>
    </div>
  );
}

const CHIP = "inline-flex max-w-full items-center rounded-full border pl-1.5 text-sm font-semibold";

/** What the search must build around: items found by name, or taken from a saved build. */
export function KeepBox({ draft, cat, lang, saved, proposed, onChange, onOpen, onBrowse }: Props & { saved: Build[]; /** A search filled the other places: a piece let go stays worn. */ proposed: boolean; onOpen: (s: SlotId) => void; onBrowse: () => void }) {
  const t = useTranslations("Dofus");
  const tip = useItemTip();
  const [fromId, setFrom] = useState("");
  const out = useMemo(() => bannedOf(draft, cat.items), [draft, cat]);
  const { slots } = draft.build;
  const keptAt = (id: number) => draft.kept.find((s) => slots[s] === id);
  const builds = saved.filter((b) => b.id !== draft.build.id && SLOT_IDS.some((s) => b.slots[s] != null));
  const from = builds.find((b) => b.id === fromId);
  const pieces = from ? SLOT_IDS.flatMap((s) => { const it = cat.itemById.get(from.slots[s] as number); return it ? [{ s, it }] : []; }) : [];
  const put = (next: Draft | null, it: Item) => {
    if (!next) return toast(t("lockFull"));
    // It was left out by name or marked as missing: keeping it is the last word.
    if (draft.banned.includes(it.i) || draft.missing.includes(it.i)) toast(t("keptAgain", { item: itemName(it, lang) }));
    onChange(next);
  };
  const free = (s: SlotId) => onChange(proposed ? toggleKeep(draft, s) : remove(draft, s));
  return (
    <div className="space-y-2.5">
      <ItemSearch cat={cat} lang={lang} label={t("keepSearch")} note={(it) => (keptAt(it.i) ? t("noteKept") : out.has(it.i) ? t("noteOut") : null)} onPick={(it) => put(place(draft, it), it)} />
      {draft.kept.length > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label={t("keepTitle")}>
          {draft.kept.map((s) => {
            const it = cat.itemById.get(slots[s] as number);
            return it && (
              <li key={s} className={cn(CHIP, "border-info/60 bg-info/10")}>
                <button type="button" {...tip?.bind(it.i, s)} onClick={() => onOpen(s)} className="flex select-none min-h-10 min-w-0 items-center gap-1.5 text-left leading-tight"><Pic it={it} className="size-7" />{itemName(it, lang)}</button>
                <button type="button" aria-label={t("keepRemove", { item: itemName(it, lang) })} onClick={() => free(s)} className="grid h-10 w-9 shrink-0 place-items-center"><X className="size-4" aria-hidden /></button>
              </li>
            );
          })}
        </ul>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={onBrowse} className="flex min-h-11 flex-auto items-center justify-center gap-1.5 rounded-lg border border-border bg-background px-3 text-sm font-semibold hover:border-info/60"><LayoutGrid className="size-4" aria-hidden />{t("keepBrowse")}</button>
        {builds.length > 0 && (
          <label className="relative flex min-h-11 min-w-0 flex-auto items-center rounded-lg border border-border bg-background text-sm font-semibold focus-within:border-info hover:border-info/60">
            <select value={from ? fromId : ""} aria-label={t("keepFrom")} onChange={(e) => setFrom(e.target.value)} className="h-11 w-full cursor-pointer appearance-none truncate bg-transparent pr-8 pl-3 outline-none">
              <option value="">{t("keepFrom")}</option>
              {builds.map((b) => { const c = cat.classBySlug.get(b.cls); return <option key={b.id} value={b.id}>{b.name || t("untitled")}{c ? ` (${classLabel(c, lang)})` : ""}</option>; })}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 size-4 text-muted-foreground" aria-hidden />
          </label>
        )}
      </div>
      {from && (
        <div className="rounded-lg border border-border bg-background p-2.5">
          <div className="mb-2 flex items-center justify-between gap-2"><p className="text-sm text-muted-foreground">{t("keepFromHint")}<span className="hidden pointer-coarse:inline"> {t("tipHold")}</span></p><button type="button" aria-label={t("close")} onClick={() => setFrom("")} className="-my-1 grid size-10 shrink-0 place-items-center text-muted-foreground"><X className="size-4" aria-hidden /></button></div>
          <ul data-motion="1" className="grid grid-cols-4 gap-1.5">
            {pieces.map(({ s, it }) => {
              const at = keptAt(it.i);
              return (
                <li key={s} data-motion="1"><button type="button" aria-pressed={!!at} {...tip?.bind(it.i)} onClick={() => (at ? free(at) : put(keepFrom(draft, from, s, it), it))} className={cn(HOLDABLE, "relative flex h-full w-full flex-col items-center gap-0.5 rounded-lg border px-0.5 py-1.5 text-center text-xs leading-tight font-medium", at ? "border-info bg-info/10" : "border-border hover:border-info/60")}>
                  <Pic it={it} className="size-9" /><span className="line-clamp-2 w-full break-words">{itemName(it, lang)}</span>{at && <Check className="absolute top-1 right-1 size-4 text-info-text" aria-hidden />}
                </button></li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}

/** What the search must never propose: items by name, whole families, the Dofus the player misses. */
export function AvoidBox({ draft, cat, lang, onChange }: Props) {
  const t = useTranslations("Dofus");
  const tip = useItemTip();
  const tiles = useMemo(() => dofusTiles(cat.items), [cat]);
  const lost = tiles.filter((d) => d.ids.some((i) => draft.missing.includes(i)));
  const isKept = (ids: number[]) => draft.kept.some((s) => ids.includes(draft.build.slots[s] as number));
  const short = (it: Item) => { const n = itemName(it, lang).replace(lang === "en" ? / Dofus$/ : /^Dofus (des |de la |du )?/, ""); return n[0].toUpperCase() + n.slice(1); };
  /** The last word wins: an item kept until now is let go, and the player is told. */
  const told = (ids: number[], it: Item) => { if (isKept(ids)) toast(t("outNow", { item: itemName(it, lang) })); };
  return (
    <div className="space-y-3">
      <ItemSearch cat={cat} lang={lang} label={t("avoidSearch")} note={(it) => (isKept([it.i]) ? t("noteKept") : draft.banned.includes(it.i) || draft.missing.includes(it.i) ? t("noteOut") : null)} onPick={(it) => { told([it.i], it); onChange(ban(draft, it.i)); }} />
      {draft.banned.length > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label={t("avoidTitle")}>
          {draft.banned.flatMap((id) => cat.itemById.get(id) ?? []).map((it) => (
            <li key={it.i} className={cn(CHIP, "border-danger/50 bg-danger/10")}>
              <button type="button" {...tip?.bind(it.i)} onClick={(e) => { if ((e.nativeEvent as PointerEvent).pointerType !== "mouse") tip?.open(e.currentTarget, it.i); }} className="flex min-h-10 min-w-0 items-center gap-1.5 text-left leading-tight select-none"><Pic it={it} className="size-7" />{itemName(it, lang)}</button>
              <button type="button" aria-label={t("unban", { item: itemName(it, lang) })} onClick={() => onChange({ ...draft, banned: draft.banned.filter((x) => x !== it.i) })} className="grid h-10 w-9 shrink-0 place-items-center"><X className="size-4" aria-hidden /></button>
            </li>
          ))}
        </ul>
      )}
      <div>
        <h4 className="text-sm font-semibold text-muted-foreground">{t("avoidFamilies")}</h4>
        <ul className="divide-y divide-border">
          {FAMILIES.map((f) => {
            const on = draft.avoid.includes(f);
            const name = t(`avoid_${f}` as "avoid_trophy");
            return <li key={f} className="flex min-h-12 items-center justify-between gap-2 text-[15px] font-semibold">{name}<Switch tone="danger" on={on} label={name} onChange={(v) => onChange({ ...draft, avoid: v ? [...draft.avoid, f] : draft.avoid.filter((x) => x !== f) })} /></li>;
          })}
        </ul>
        {draft.avoid.length > 0 && draft.kept.length > 0 && <p className="text-sm text-muted-foreground">{t("avoidButKept")}</p>}
      </div>
      <details className="group/dofus border-t border-border pt-1">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 text-[15px] font-semibold [&::-webkit-details-marker]:hidden">{t("dofusMissing")}<span className="flex items-center gap-1.5 text-sm text-muted-foreground tabular-nums">{lost.length > 0 && lost.length}<ChevronDown className="size-4 transition-transform group-open/dofus:rotate-180" aria-hidden /></span></summary>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-x-3 text-sm text-muted-foreground">
          <p>{t("dofusMissingHint")}<span className="hidden pointer-coarse:inline"> {t("tipHold")}</span></p>
          {lost.length > 0 && <button type="button" onClick={() => onChange({ ...draft, missing: [] })} className="min-h-10 underline underline-offset-2">{t("dofusAll")}</button>}
        </div>
        <ul data-motion="1" className="grid grid-cols-4 gap-1.5 lg:max-h-96 lg:overflow-y-auto">
          {tiles.map((d) => {
            const no = lost.includes(d);
            return (
              <li key={d.it.i} data-motion="1"><button type="button" aria-pressed={no} {...tip?.bind(d.it.i)} onClick={() => { if (!no) told(d.ids, d.it); onChange(toggleMissing(draft, d.ids)); }} className={cn(HOLDABLE, "relative flex h-full w-full flex-col items-center gap-0.5 rounded-lg border px-0.5 py-1.5 text-center text-xs leading-tight font-medium", no ? "border-danger/50 bg-danger/10 text-muted-foreground" : "border-border bg-background hover:border-info/60")}>
                <Pic it={d.it} className={cn("size-9", no && "opacity-40 grayscale")} /><span className="w-full break-words">{short(d.it)}</span>
                {no ? <X className="absolute top-1 right-1 size-4 text-danger" aria-hidden /> : <Check className="absolute top-1 right-1 size-3.5 text-teal-text" aria-hidden />}
              </button></li>
            );
          })}
        </ul>
      </details>
    </div>
  );
}
