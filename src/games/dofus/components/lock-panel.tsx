"use client";

import { useCallback, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Lock, Plus, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "@/components/common/toaster";
import { SectionTitle } from "@/components/common/section-title";
import { itemName, type Catalog } from "../catalog-lite";
import { noFilters, type ItemFilters } from "../item-search";
import { addLock, conditionText, dropLock, type LockIssue, type Locked } from "../locks";
import { canExo, itemIcon, withExo, type Build, type Item, type SlotId } from "../model";
import { ExoPicker, ItemPicker } from "./item-picker";
import { StatIcon } from "./stat-icon";
import { SegmentedButtons } from "./ui";

type Lang = "fr" | "en";
const RELICS: SlotId[] = ["d1", "d2", "d3", "d4", "d5", "d6"];

/** La Forge: the items the player imposes, on the places of the character. One search adds to the right place; a tap on a place chooses for it. */
export function LockPanel({ cat, level, locked, exo, issues, filters, onFilters, saved, onLocks, onLevel, onBuild }: {
  cat: Catalog; level: number; locked: Locked; exo: Build["exo"]; issues: LockIssue[]; filters: ItemFilters; onFilters: (f: ItemFilters) => void; saved: Build[];
  onLocks: (p: { locked?: Locked; exo?: Build["exo"] }) => void; onLevel: (n: number) => void; onBuild: (b: Build) => void;
}) {
  const t = useTranslations("Dofus");
  const lang = useLocale() as Lang;
  const [open, setOpen] = useState<SlotId | "any" | null>(null);
  const close = useCallback(() => setOpen(null), []);
  const beast: SlotId = locked.mount != null ? "mount" : "pet";
  const places: SlotId[] = ["hat", "amulet", "cloak", "belt", "boots", "weapon", "shield", "ring1", "ring2", beast];
  const itemOf = (s: SlotId) => (locked[s] == null ? undefined : cat.itemById.get(locked[s] as number));
  const slotName = (s: SlotId) => (s === "pet" || s === "mount" ? t("petOrMount") : t(`slots.${s}` as "slots.amulet"));
  const name = (it: Item) => itemName(it, lang);
  const show = (s: SlotId | "any") => { onFilters({ ...filters, q: "", type: null }); setOpen(s); };
  const pick = (id: number) => {
    const it = cat.itemById.get(id);
    if (!it || !open) return;
    const r = addLock(locked, it, open === "any" ? undefined : open);
    if (!r) return toast(t("lockFull"));
    // The exo of the item that was there does not pass to the new one.
    const kept = Object.fromEntries(Object.entries(exo ?? {}).filter(([s]) => r.locked[s as SlotId] != null && r.locked[s as SlotId] === locked[s as SlotId])) as Build["exo"];
    onLocks({ locked: r.locked, exo: kept });
    setOpen(null);
  };
  const need = (it: Item) => (it.q ? conditionText(it.q, (k) => t(`stat.${k}` as "stat.ap"), lang) : "");
  const chosen = [...places, ...RELICS].flatMap((s) => { const it = itemOf(s); return it ? [{ s, it }] : []; });
  const bad = new Set(issues.flatMap((x) => x.items.map((i) => i.i)));
  const tile = (s: SlotId, relic = false) => {
    const it = itemOf(s);
    return (
      <button key={s} type="button" onClick={() => show(s)} aria-label={`${slotName(s)} : ${it ? name(it) : t("empty")}`} className={cn("relative grid aspect-square w-full place-items-center border bg-background transition-colors hover:border-brand", relic ? "rounded-full" : "rounded-xl", it ? (bad.has(it.i) ? "border-danger" : "border-brand") : "border-dashed border-border")}>
        {it ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={itemIcon(it.ic)} alt="" width={48} height={48} className="size-[78%] object-contain" />
            <span className={cn("absolute -top-1 -right-1 grid size-5 place-items-center rounded-full", bad.has(it.i) ? "bg-danger text-white" : "bg-brand text-on-brand")}><Lock className="size-3" aria-hidden /></span>
          </>
        ) : (
          <>
            <Plus className={cn("size-4 text-muted-foreground", !relic && "-mt-3")} aria-hidden />
            {!relic && <span className="absolute inset-x-0 bottom-1 truncate px-0.5 text-center text-[11px] leading-tight text-muted-foreground">{s === beast ? t("slotPet") : slotName(s)}</span>}
          </>
        )}
      </button>
    );
  };
  const worn = open && open !== "any" ? itemOf(open) : undefined;

  return (
    <section className="space-y-3 rounded-xl border border-border bg-card p-3 sm:p-4" aria-label={t("lockTitle")}>
      <SectionTitle>{t("lockTitle")}</SectionTitle>
      <p className="text-sm text-muted-foreground">{t("lockIntro")}</p>
      <button type="button" onClick={() => show("any")} className="flex h-12 w-full items-center gap-2.5 rounded-lg border border-border bg-background px-3 text-left font-medium hover:border-brand/60">
        <Search className="size-4 text-muted-foreground" aria-hidden /> {t("lockAdd")}
      </button>
      <div className="mx-auto max-w-md space-y-2">
        <div className="grid grid-cols-5 gap-2">{places.map((s) => tile(s))}</div>
        <div role="group" aria-label={t("relics")} className="grid grid-cols-6 gap-2">{RELICS.map((s) => tile(s, true))}</div>
      </div>

      {chosen.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {chosen.map(({ s, it }) => (
            <li key={s}>
              <button type="button" onClick={() => onLocks(dropLock(locked, exo, s))} aria-label={`${t("remove")} ${name(it)}`} className={cn("inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-left text-sm", bad.has(it.i) ? "border-danger" : "border-border hover:border-brand/60")}>
                {name(it)}
                {exo?.[s] && canExo(it, exo[s]!) && <span className="inline-flex items-center gap-0.5 font-semibold">+1<StatIcon k={exo[s]!} /></span>}
                <X className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
              </button>
            </li>
          ))}
          {chosen.length > 1 && <li><button type="button" onClick={() => onLocks({ locked: {}, exo: undefined })} className="min-h-9 px-2 text-sm underline underline-offset-2">{t("lockClear")}</button></li>}
        </ul>
      )}

      {chosen.length === places.length + RELICS.length && <p className="text-sm font-medium">{t("lockAll")}</p>}

      {issues.length > 0 && (
        <ul className="space-y-2 rounded-lg border border-danger/50 bg-danger/10 p-3 text-sm" aria-live="polite">
          {issues.flatMap((x) =>
            x.kind === "level" ? [
              <li key="level" className="flex flex-wrap items-center gap-2">
                {t("lockLevel", { items: x.items.map(name).join(", "), level: x.level })}
                <button type="button" onClick={() => onLevel(x.level)} className="h-9 rounded-lg border border-border bg-background px-3 font-semibold">{t("lockLevelFix", { level: x.level })}</button>
              </li>,
            ] : x.kind === "prysma" ? [<li key="prysma">{t("lockPrysma")}</li>]
              : x.items.map((it) => <li key={`${x.kind}${it.i}`}>{t(x.kind === "points" ? "lockPoints" : "lockGoals", { item: name(it), need: need(it) })}</li>),
          )}
        </ul>
      )}

      {saved.length > 0 && (
        <select value="" aria-label={t("lockFrom")} onChange={(e) => { const b = saved.find((x) => x.id === e.target.value); if (b) onBuild(b); }} className="h-11 w-full rounded-lg border border-border bg-background px-3 text-sm">
          <option value="">{t("lockFrom")}</option>
          {saved.map((b) => <option key={b.id} value={b.id}>{b.name || t("untitled")}</option>)}
        </select>
      )}

      {open && (
        <ItemPicker cat={cat} slot={open === "any" ? null : open} title={open === "any" ? t("lockAny") : slotName(open)} level={level} maxLevel={noFilters().max} lang={lang} filters={filters} onFilters={onFilters} onClose={close} onPick={pick}>
          {(open === "pet" || open === "mount") && <SegmentedButtons label={t("petOrMount")} value={open} onChange={(v) => setOpen(v)} items={[{ id: "pet" as const, label: t("slotPet") }, { id: "mount" as const, label: t("slotMount") }]} />}
          {worn && open !== "any" && (
            <>
              <div className="flex items-center gap-3 rounded-lg bg-muted/60 p-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={itemIcon(worn.ic)} alt="" width={44} height={44} className="size-11 shrink-0 object-contain" />
                <p className="min-w-0 flex-1 text-sm font-semibold">{name(worn)}</p>
                <button type="button" onClick={() => { onLocks(dropLock(locked, exo, open)); setOpen(null); }} className="flex h-10 shrink-0 items-center gap-1.5 rounded-lg border border-border px-3 text-sm hover:bg-muted"><X className="size-3.5" aria-hidden /> {t("remove")}</button>
              </div>
              <ExoPicker item={worn} value={exo?.[open]} onChange={(k) => onLocks({ exo: withExo(exo, open, k) })} />
            </>
          )}
        </ItemPicker>
      )}
    </section>
  );
}
