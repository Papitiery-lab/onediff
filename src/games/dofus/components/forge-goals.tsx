"use client";

import { useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { ChevronDown, Minus, Plus, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { EFFORT, elementOf, elementsOf, goal, mostOf, preset, presetOf, PRESETS, raise, STAT_CHOICES, toggleElement, type Draft, type Effort } from "../forge";
import { CAP_KEYS, capitalCost, costOf, pointsFor, type ClassInfo, type Points } from "../model";
import type { Objective } from "../solver";
import { StatIcon } from "./stat-icon";
import { SegmentedButtons } from "./ui";

const STEP: Record<string, number> = { vit: 100, init: 100, surv: 100, str: 50, int: 50, cha: 50, agi: 50, power: 50, wis: 50, pp: 50 };
export const EL_NAME = { str: "elEarth", int: "elFire", cha: "elWater", agi: "elAir" } as const;

/** − value +, and the value can be typed. */
export function Stepper({ value, label, step = 1, min = -999, max = 99999, onChange }: { value: number; label: string; step?: number; min?: number; max?: number; onChange: (n: number) => void }) {
  const t = useTranslations("Dofus");
  const [draft, setDraft] = useState<string | null>(null);
  const put = (n: number) => onChange(Math.min(max, Math.max(min, n)));
  const button = "grid h-full w-9 shrink-0 place-items-center rounded-lg hover:bg-muted disabled:opacity-40";
  return (
    <span className="flex h-10 shrink-0 items-center rounded-lg border border-border bg-background text-sm font-bold">
      <button type="button" disabled={value <= min} aria-label={`${label} : ${t("less")}`} onClick={() => put(value - step)} className={button}><Minus className="size-3.5" aria-hidden /></button>
      <input
        type="text" inputMode="numeric" aria-label={label} value={draft ?? value} onFocus={(e) => e.target.select()} onBlur={() => setDraft(null)}
        onChange={(e) => { setDraft(e.target.value); const n = Number(e.target.value); if (e.target.value.trim() !== "" && Number.isFinite(n)) put(Math.floor(n)); }}
        style={{ width: `${Math.max(2, String(value).length) + 1}ch` }} className="h-full min-w-9 bg-transparent text-center tabular-nums outline-none"
      />
      <button type="button" disabled={value >= max} aria-label={`${label} : ${t("more")}`} onClick={() => put(value + step)} className={button}><Plus className="size-3.5" aria-hidden /></button>
    </span>
  );
}

/** One numbered part of the screen. Open before a search; once a build stands there, its title says what is inside. */
export function Block({ title, hint, text, icon, open, children }: { title: string; hint?: string; text?: string; icon?: ReactNode; open: boolean; children: ReactNode }) {
  return (
    <details open={open} className="group/block rounded-xl border border-border bg-card">
      <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 px-3 py-2 sm:px-4 [&::-webkit-details-marker]:hidden">
        {icon}
        <span className="min-w-0 flex-1 leading-snug"><span className="block font-bold">{title}</span>{hint && <span className="block truncate text-sm text-muted-foreground group-open/block:hidden">{hint}</span>}</span>
        <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open/block:rotate-180" aria-hidden />
      </summary>
      <div className="px-3 pb-3 sm:px-4 sm:pb-4">
        {text && <p className="-mt-1.5 mb-2.5 text-sm text-muted-foreground">{text}</p>}
        {children}
      </div>
    </details>
  );
}

const X_BUTTON = "grid size-10 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground";
function Goal({ o, now, missed, onChange, onRemove }: { o: Objective; now?: string; missed: boolean; onChange: (p: Partial<Objective>) => void; onRemove: () => void }) {
  const t = useTranslations("Dofus");
  const [open, setOpen] = useState(false);
  const name = t(`stat.${o.stat}` as "stat.ap");
  const least = o.mode === "atLeast";
  return (
    <li className="py-1">
      <div className="flex items-center gap-1">
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-11 min-w-0 flex-1 items-center gap-2 text-left leading-tight">
          <StatIcon k={o.stat} className="size-5" />
          <span className="min-w-0"><span className="block text-[15px] font-semibold">{name}</span>{now && <span className={cn("block text-[13px] tabular-nums", missed ? "text-danger" : "text-muted-foreground")}>{t("goalNow", { n: now })}</span>}</span>
        </button>
        {least ? <Stepper value={o.value} label={name} step={STEP[o.stat] ?? 1} max={mostOf(o.stat)} onChange={(value) => onChange({ value })} /> : (
          <>
            {!now && <span className="shrink-0 text-[13px] text-muted-foreground" aria-hidden>{t(`weight${o.weight}` as "weight1")}</span>}
            <span role="radiogroup" aria-label={`${t("goalWeight")} : ${name}`} className="flex shrink-0">
              {[1, 2, 3].map((n) => (
                <button key={n} type="button" role="radio" aria-checked={o.weight === n} aria-label={t(`weight${n}` as "weight1")} title={t(`weight${n}` as "weight1")} onClick={() => onChange({ weight: n })} className="grid h-11 w-8 place-items-center"><span className={cn("h-3.5 w-6 rounded-sm transition-colors", n <= o.weight ? "bg-info" : "bg-muted")} /></button>
              ))}
            </span>
          </>
        )}
        <button type="button" aria-label={`${t("remove")} : ${name}`} title={t("remove")} onClick={onRemove} className={X_BUTTON}><X className="size-4" aria-hidden /></button>
      </div>
      {open && (
        <div className="flex flex-wrap items-center justify-between gap-x-3 pb-1 text-sm">
          {least && <label className="flex min-h-10 items-center gap-2"><input type="checkbox" checked={o.strict} onChange={(e) => onChange({ strict: e.target.checked })} className="size-4 accent-[var(--info)]" /> {t("goalStrict")}</label>}
          <button type="button" onClick={() => { setOpen(false); onChange(least ? { mode: "maximize", strict: false, weight: 2 } : { mode: "atLeast", strict: true, value: o.value || (mostOf(o.stat) ?? STEP[o.stat] ?? 1) }); }} className="min-h-10 rounded-lg border border-border px-3 font-semibold hover:border-info/60">{t(least ? "goalToMax" : "goalToLeast")}</button>
        </div>
      )}
    </li>
  );
}

const pill = (on: boolean) => cn("inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3.5 text-[15px] font-semibold", on ? "border-info bg-info/15 text-info-text" : "border-border bg-background hover:border-info/60");

/** A starting point: it only fills the goals. */
export function ForgeStart({ draft, onChange }: { draft: Draft; onChange: (d: Draft) => void }) {
  const t = useTranslations("Dofus");
  const now = presetOf(draft);
  return (
    <div role="group" aria-label={t("startTitle")} className="flex flex-wrap gap-2">
      {PRESETS.map((p) => <button key={p} type="button" aria-pressed={now === p} onClick={() => onChange({ ...draft, objectives: preset(p, elementsOf(draft)) })} className={pill(now === p)}>{t(`preset.${p}` as "preset.mobile")}</button>)}
    </div>
  );
}

/** One element or several, in the order touched. */
export function ForgeElements({ draft, onChange }: { draft: Draft; onChange: (d: Draft) => void }) {
  const t = useTranslations("Dofus");
  const els = elementsOf(draft);
  return (
    <div role="group" aria-label={t("forgeElements")} className="grid grid-cols-2 gap-2">
      {(["int", "cha", "str", "agi"] as const).map((k) => {
        const n = els.indexOf(k) + 1;
        return <button key={k} data-motion="1" type="button" aria-pressed={n > 0} disabled={n > 0 && els.length === 1} onClick={() => onChange(toggleElement(draft, k))} className={cn(pill(n > 0), "justify-center")}><StatIcon k={k} />{t(EL_NAME[k])}{n > 0 && <b className="grid size-5 place-items-center rounded-full bg-info-text text-xs text-background tabular-nums">{n}</b>}</button>;
      })}
    </div>
  );
}

/** What the build must reach. Each goal says where the build worn stands once a build was looked for. */
export function ForgeGoals({ draft, stats, show, unmet, onChange }: { draft: Draft; stats: Record<string, number>; show?: (stat: string) => string; unmet: string[]; onChange: (p: Partial<Draft>) => void }) {
  const t = useTranslations("Dofus");
  const { objectives } = draft;
  const put = (stat: string, p: Partial<Objective>) => onChange({ objectives: objectives.map((o) => (o.stat === stat ? { ...o, ...p } : o)) });
  return (
    <>
      {(["atLeast", "maximize"] as const).map((m) => {
        const list = objectives.filter((o) => o.mode === m);
        return list.length > 0 && (
          <div key={m} className="mb-2">
            <h4 className="text-sm font-semibold text-muted-foreground">{t(m === "atLeast" ? "goalAtLeast" : "goalMax")}</h4>
            <ul className="divide-y divide-border">{list.map((o) => <Goal key={o.stat} o={o} now={show?.(o.stat)} missed={m === "atLeast" && unmet.includes(o.stat)} onChange={(p) => put(o.stat, p)} onRemove={() => onChange({ objectives: objectives.filter((x) => x.stat !== o.stat) })} />)}</ul>
          </div>
        );
      })}
      {objectives.length === 0 && <p className="mb-2 text-sm text-muted-foreground">{t("goalNone")}</p>}
      <label className="relative flex h-11 items-center justify-center gap-2 rounded-lg border border-dashed border-border text-sm font-semibold focus-within:border-info hover:border-info/60">
        <Plus className="size-4" aria-hidden /> {t("goalAdd")}
        <select value="" aria-label={t("goalAdd")} onChange={(e) => { const k = e.target.value; if (k) onChange({ objectives: [...objectives, ["ap", "mp", "range", "summons"].includes(k) || k.startsWith("res") ? goal(k, Math.min(mostOf(k) ?? Infinity, Math.max(1, stats[k] ?? 0))) : raise(k, 2)] }); }} className="absolute inset-0 w-full cursor-pointer opacity-0">
          <option value="" />
          {STAT_CHOICES.filter((k) => !objectives.some((o) => o.stat === k)).map((k) => <option key={k} value={k}>{t(`stat.${k}` as "stat.ap")}</option>)}
        </select>
      </label>
    </>
  );
}

/** How long the search looks, and with which rolls. */
export function ForgeFine({ draft, onChange }: { draft: Draft; onChange: (p: Partial<Draft>) => void }) {
  const t = useTranslations("Dofus");
  return (
    <section aria-label={t("forgeFine")} className="space-y-3 rounded-xl border border-border bg-card px-3 py-3 sm:px-4">
      <h3 className="text-base font-bold">{t("forgeFine")}</h3>
      <p className="text-sm text-muted-foreground">{t("effort")}</p>
      <SegmentedButtons label={t("effort")} value={draft.effort} onChange={(effort: Effort) => onChange({ effort })} items={(Object.keys(EFFORT) as Effort[]).map((k) => ({ id: k, label: t(`effort_${k}` as "effort_fast") }))} />
      <p className="text-sm text-muted-foreground">{t("roll")}</p>
      <SegmentedButtons label={t("roll")} value={draft.build.roll} onChange={(roll) => onChange({ build: { ...draft.build, roll } })} items={(["max", "avg", "min"] as const).map((r) => ({ id: r, label: t(`rolls.${r}` as "rolls.max") }))} />
    </section>
  );
}

/** How the points of the character are spent. */
export function ForgePoints({ draft, cls, points, capital, onChange }: { draft: Draft; cls?: ClassInfo; points: Points; capital: { used: number; total: number }; onChange: (p: Partial<Draft>) => void }) {
  const t = useTranslations("Dofus");
  const { plan } = draft;
  const rest = capital.total - capital.used;
  return (
      <section aria-label={t("characteristics")} className="space-y-3 rounded-xl border border-border bg-card px-3 py-3 sm:px-4">
        <div className="space-y-1.5" aria-live="polite">
          <p className={cn("text-sm font-semibold tabular-nums", rest < 0 && "text-danger")}>{rest < 0 ? t("capOver", { n: -rest, total: capital.total }) : rest === 0 ? t("capFull", { total: capital.total }) : t("capLeft", { n: rest, total: capital.total })}</p>
          <div className="h-2 overflow-hidden rounded-full bg-muted" aria-hidden><div className={cn("h-full rounded-full transition-[width]", rest < 0 ? "bg-danger" : "bg-info")} style={{ width: `${Math.min(100, (100 * capital.used) / Math.max(1, capital.total))}%` }} /></div>
        </div>
        <SegmentedButtons label={t("characteristics")} value={plan ? "auto" : "hand"} onChange={(v) => onChange(v === "auto" ? { plan: { element: elementOf(draft), vit: points.vit } } : { plan: null, build: { ...draft.build, points } })} items={[{ id: "auto" as const, label: t("pointsAuto") }, { id: "hand" as const, label: t("pointsHand") }]} />
        {plan ? (
          <>
            <div className="flex items-center justify-between gap-2 text-sm"><span className="flex items-center gap-1.5"><StatIcon k="vit" />{t("pointsVit")}</span><Stepper value={plan.vit} label={t("pointsVit")} step={50} min={0} max={999} onChange={(vit) => onChange({ plan: { ...plan, vit } })} /></div>
            <p className="flex flex-wrap gap-x-3 gap-y-1 text-sm">{CAP_KEYS.filter((k) => points[k] > 0).map((k) => <span key={k} className="inline-flex items-center gap-1.5"><StatIcon k={k} />{t(`stat.${k}` as "stat.vit")} <b className="tabular-nums">{points[k]}</b></span>)}</p>
          </>
        ) : (
          <>
            <ul className="divide-y divide-border">
              {CAP_KEYS.map((k) => {
                const name = t(`stat.${k}` as "stat.vit");
                const steps = costOf(cls, k);
                const cost = capitalCost(steps, points[k]);
                const most = pointsFor(steps, capital.total - capital.used + cost);
                const set = (n: number) => onChange({ build: { ...draft.build, points: { ...points, [k]: Math.min(999, n) } } });
                return (
                  <li key={k} className="flex items-center gap-2 py-2">
                    <label htmlFor={`cap-${k}`} className="min-w-0 flex-1 text-sm leading-tight">
                      <span className="flex items-center gap-1.5 font-medium"><StatIcon k={k} />{name}</span>
                      <span className="block pt-0.5 text-xs text-muted-foreground tabular-nums">{points[k] > 0 && `${t("capSpent", { n: cost })} `}{t("capNext", { n: capitalCost(steps, points[k] + 1) - cost })}</span>
                    </label>
                    <input id={`cap-${k}`} type="text" inputMode="numeric" value={points[k] || ""} placeholder="0" onFocus={(e) => e.target.select()} onChange={(e) => set(Number(e.target.value.replace(/\D/g, "")) || 0)} className="h-11 w-16 rounded-lg border border-border bg-background px-2 text-center text-base tabular-nums" />
                    <button type="button" aria-label={t("capMaxOf", { name })} disabled={most === points[k]} onClick={() => set(most)} className="h-11 rounded-lg border border-border px-3 text-sm font-semibold hover:border-info/60 disabled:opacity-40">{t("capMax")}</button>
                  </li>
                );
              })}
            </ul>
            <p className="text-xs text-muted-foreground">{t("capRules")}</p>
          </>
        )}
        <label className="flex min-h-10 items-center gap-2 text-sm"><input type="checkbox" checked={draft.build.scrolls} onChange={(e) => onChange({ build: { ...draft.build, scrolls: e.target.checked } })} className="size-4 accent-[var(--info)]" /> {t("scrolls")}</label>
      </section>
  );
}
