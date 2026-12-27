"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Minus, Plus, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { EFFORT, elementOf, goal, preset, PRESETS, raise, STAT_CHOICES, withElement, type Draft, type Effort } from "../forge";
import { CAP_KEYS, PERCENT_KEYS, capitalCost, costOf, pointsFor, type ClassInfo, type Points } from "../model";
import { survivability, type Objective } from "../solver";
import { StatIcon } from "./stat-icon";
import { SegmentedButtons } from "./ui";

const STEP: Record<string, number> = { vit: 100, init: 100, surv: 100, str: 50, int: 50, cha: 50, agi: 50, power: 50, wis: 50, pp: 50 };
const EL_NAME = { str: "elEarth", int: "elFire", cha: "elWater", agi: "elAir" } as const;

/** − value +, and the value can be typed. */
export function Stepper({ value, label, step = 1, min = -999, max = 99999, onChange }: { value: number; label: string; step?: number; min?: number; max?: number; onChange: (n: number) => void }) {
  const t = useTranslations("Dofus");
  const [draft, setDraft] = useState<string | null>(null);
  const put = (n: number) => onChange(Math.min(max, Math.max(min, n)));
  const button = "grid h-full w-7 shrink-0 place-items-center rounded-lg hover:bg-muted disabled:opacity-40";
  return (
    <span className="flex h-10 shrink-0 items-center rounded-lg border border-border bg-background text-sm font-bold">
      <button type="button" disabled={value <= min} aria-label={`${label} : ${t("less")}`} onClick={() => put(value - step)} className={button}><Minus className="size-3.5" aria-hidden /></button>
      <input
        type="text" inputMode="numeric" aria-label={label} value={draft ?? value} onFocus={(e) => e.target.select()} onBlur={() => setDraft(null)}
        onChange={(e) => { setDraft(e.target.value); const n = Number(e.target.value); if (e.target.value.trim() !== "" && Number.isFinite(n)) put(Math.floor(n)); }}
        style={{ width: `${Math.max(2, String(value).length) + 1}ch` }} className="h-full bg-transparent text-center tabular-nums outline-none"
      />
      <button type="button" disabled={value >= max} aria-label={`${label} : ${t("more")}`} onClick={() => put(value + step)} className={button}><Plus className="size-3.5" aria-hidden /></button>
    </span>
  );
}

function Goal({ o, have, onChange, onRemove }: { o: Objective; have: number; onChange: (p: Partial<Objective>) => void; onRemove: () => void }) {
  const t = useTranslations("Dofus");
  const [open, setOpen] = useState(false);
  const name = t(`stat.${o.stat}` as "stat.ap");
  const unit = PERCENT_KEYS.has(o.stat) ? " %" : "";
  const missed = o.mode === "atLeast" && have < o.value;
  return (
    <li className="py-2">
      <div className="flex items-center gap-2">
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-10 min-w-0 flex-1 items-center gap-2 text-left">
          <StatIcon k={o.stat} className="size-5" />
          <span className="min-w-0 leading-tight">
            <span className="block text-sm font-semibold break-words hyphens-auto sm:text-[15px] xl:text-sm min-[1400px]:text-[15px]">{name}</span>
            <span className={cn("block text-xs tabular-nums", missed ? "text-danger" : "text-muted-foreground")}>{t("goalNow", { n: `${have}${unit}` })}</span>
          </span>
        </button>
        <span role="group" aria-label={`${t("goalMode")} : ${name}`} className="flex shrink-0 rounded-lg border border-border p-0.5 text-[13px]">
          {(["atLeast", "maximize"] as const).map((m) => (
            <button key={m} type="button" aria-pressed={o.mode === m} aria-label={t(m === "atLeast" ? "goalAtLeast" : "goalMax")} onClick={() => onChange({ mode: m, strict: m === "atLeast" })} className={cn("h-9 rounded-md px-1.5", o.mode === m ? "bg-muted font-bold" : "text-muted-foreground")}>{t(m === "atLeast" ? "goalMinShort" : "goalMaxShort")}</button>
          ))}
        </span>
        {o.mode === "atLeast" ? <Stepper value={o.value} label={name} step={STEP[o.stat] ?? 1} onChange={(value) => onChange({ value })} /> : (
          <span role="radiogroup" aria-label={`${t("goalWeight")} : ${name}`} className="flex h-10 shrink-0 items-center rounded-lg border border-border bg-background px-1.5">
            {[1, 2, 3].map((n) => (
              <button key={n} type="button" role="radio" aria-checked={o.weight === n} aria-label={t(`weight${n}` as "weight1")} title={t(`weight${n}` as "weight1")} onClick={() => onChange({ weight: n })} className="grid h-full w-7 place-items-center"><span className={cn("h-3 w-5 rounded-sm transition-colors", n <= o.weight ? "bg-info" : "bg-muted")} /></button>
            ))}
          </span>
        )}
      </div>
      {open && (
        <div className="mt-1 flex items-center justify-between gap-3 text-sm">
          {o.mode === "atLeast" ? <label className="flex min-h-10 items-center gap-2"><input type="checkbox" checked={o.strict} onChange={(e) => onChange({ strict: e.target.checked })} className="size-4 accent-[var(--info)]" /> {t("goalStrict")}</label> : <span />}
          <button type="button" onClick={onRemove} className="flex h-10 items-center gap-1.5 rounded-lg border border-border px-3 hover:bg-muted"><Trash2 className="size-4" aria-hidden /> {t("remove")}</button>
        </div>
      )}
    </li>
  );
}

const PILL = "inline-flex h-10 items-center gap-1.5 rounded-full border px-2.5 text-sm font-medium";
const pill = (on: boolean) => cn(PILL, on ? "border-info bg-info/15 font-semibold text-info-text" : "border-border bg-background hover:border-info/60");

/** How the player wants to play: a style and an element, which fill the goals and spend the points. */
export function ForgeStyle({ draft, onChange }: { draft: Draft; onChange: (d: Draft) => void }) {
  const t = useTranslations("Dofus");
  const chosen = draft.build.cls !== "";
  const el = elementOf(draft);
  const is = (id: (typeof PRESETS)[number]) => JSON.stringify(preset(id, el)) === JSON.stringify(draft.objectives);
  return (
    <div className="space-y-3 rounded-xl border border-border bg-card p-3 sm:px-4">
      <div role="group" aria-label={t("forgeStyle")}>
        <p className="mb-1.5 text-sm text-muted-foreground">{t("forgeStyle")}</p>
        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map((p) => <button key={p} type="button" aria-pressed={is(p)} onClick={() => onChange({ ...draft, objectives: preset(p, el) })} className={pill(is(p))}>{p === "element" ? t("preset.element", { el: t(EL_NAME[el]) }) : t(`preset.${p}` as "preset.mobile")}</button>)}
        </div>
      </div>
      <div role="group" aria-label={t("pointsElement")}>
        <p className="mb-1.5 text-sm text-muted-foreground">{t("pointsElement")}</p>
        <div className="grid grid-cols-4 gap-1.5">
          {(["str", "int", "cha", "agi"] as const).map((k) => <button key={k} data-motion="1" type="button" aria-pressed={chosen && el === k} onClick={() => onChange(withElement(draft, k))} className={cn(pill(chosen && el === k), "justify-center gap-1 px-1")}><StatIcon k={k} />{t(EL_NAME[k])}</button>)}
        </div>
      </div>
    </div>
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

/** What the build must reach, then how its points are spent. Each goal says where the build worn stands. */
export function ForgeGoals({ draft, cls, stats, points, capital, onChange }: { draft: Draft; cls?: ClassInfo; stats: Record<string, number>; points: Points; capital: { used: number; total: number }; onChange: (p: Partial<Draft>) => void }) {
  const t = useTranslations("Dofus");
  const { objectives, plan } = draft;
  const rest = capital.total - capital.used;
  const put = (i: number, p: Partial<Objective>) => onChange({ objectives: objectives.map((o, k) => (k === i ? { ...o, ...p } : o)) });
  return (
    <div className="space-y-3">
      <section aria-label={t("solverGoals")} className="rounded-xl border border-border bg-card px-3 py-3 sm:px-4">
        <ul className="divide-y divide-border">
          {objectives.map((o, i) => <Goal key={o.stat} o={o} have={o.stat === "surv" ? survivability(stats) : (stats[o.stat] ?? 0)} onChange={(p) => put(i, p)} onRemove={() => onChange({ objectives: objectives.filter((_, k) => k !== i) })} />)}
        </ul>
        <label className="relative mt-2 flex h-11 items-center justify-center gap-2 rounded-lg border border-dashed border-border text-sm font-semibold hover:border-info/60">
          <Plus className="size-4" aria-hidden /> {t("goalAdd")}
          <select value="" aria-label={t("goalAdd")} onChange={(e) => { const k = e.target.value; if (k) onChange({ objectives: [...objectives, ["ap", "mp", "range", "summons"].includes(k) || k.startsWith("res") ? goal(k, Math.max(1, stats[k] ?? 0)) : raise(k, 2)] }); }} className="absolute inset-0 cursor-pointer opacity-0">
            <option value="" />
            {STAT_CHOICES.filter((k) => !objectives.some((o) => o.stat === k)).map((k) => <option key={k} value={k}>{t(`stat.${k}` as "stat.ap")}</option>)}
          </select>
        </label>
        {objectives.length === 0 && <p className="mt-2 text-sm text-danger">{t("goalNone")}</p>}
      </section>

      <section aria-label={t("characteristics")} className="space-y-3 rounded-xl border border-border bg-card px-3 py-3 sm:px-4">
        <h3 className="text-base font-bold">{t("characteristics")}</h3>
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
    </div>
  );
}
