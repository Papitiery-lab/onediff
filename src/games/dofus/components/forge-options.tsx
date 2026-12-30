"use client";

import { useState, type ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { SlidersHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";
import { itemName, type Catalog } from "../catalog-lite";
import passives from "../data/passives.json";
import type { Options } from "../forge";
import type { DracoKind, MageOptions } from "../mage";
import { itemIcon, PERCENT_KEYS } from "../model";
import { PASSIVE_RULES, passiveKind, stacksOf, type PassiveKind } from "../passives";
import { Stepper } from "./forge-goals";
import { StatIcon } from "./stat-icon";

export const DRACO_COLOR: Record<DracoKind, string> = { str: "#b3793f", int: "#e2552c", cha: "#3b97d8", agi: "#55ab50", ebony: "#8b7bd8", ivory: "#e9dcc0" };
export const DracoGem = ({ kind, className }: { kind: DracoKind; className?: string }) => <span aria-hidden className={cn("inline-block size-3.5 shrink-0 rotate-45 rounded-[4px]", className)} style={{ background: DRACO_COLOR[kind] }} />;
const GOES: [DracoKind, string][] = [["str", "elEarth"], ["int", "elFire"], ["cha", "elWater"], ["agi", "elAir"], ["ebony", "stat.power"]];

export function Switch({ on, label, tone = "info", onChange }: { on: boolean; label: string; tone?: "info" | "danger"; onChange: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} className="grid h-10 w-12 shrink-0 place-items-center">
      <span className={cn("relative h-6 w-11 rounded-full transition-colors", on ? (tone === "danger" ? "bg-danger" : "bg-info") : "bg-muted ring-1 ring-border")}><span className={cn("absolute top-0.5 left-0.5 size-5 rounded-full transition-transform motion-reduce:transition-none", on ? "translate-x-5 bg-background" : "bg-muted-foreground")} /></span>
    </button>
  );
}

function Line({ on, title, text, icon, extra, onChange, children }: { on: boolean; title: string; text?: string; icon?: ReactNode; extra?: ReactNode; onChange: (v: boolean) => void; children?: ReactNode }) {
  return (
    <div className="py-2">
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 text-[15px] leading-tight font-semibold">{icon}{title}</p>
          {text && <p className="mt-0.5 text-[13px] leading-snug text-muted-foreground">{text}</p>}
        </div>
        {extra}
        <Switch on={on} label={title} onChange={onChange} />
      </div>
      {children}
    </div>
  );
}
const Group = ({ title, note, children }: { title: string; note?: string; children: ReactNode }) => (
  <section aria-label={title} className="rounded-xl border border-border bg-card px-3 py-3 sm:px-4">
    <h3 className="flex items-baseline justify-between gap-2 text-base font-bold">{title}{note && <span className="text-[13px] font-medium text-muted-foreground">{note}</span>}</h3>
    <div className="divide-y divide-border">{children}</div>
  </section>
);

type Told = Record<string, [string, string, string[], string[]]>;
/** The passives a family counts: how many stacks of each, with the game's own text. */
function Stacks({ kind, cat, value, onChange }: { kind: PassiveKind; cat: Catalog; value: Options["passives"]; onChange: (v: Options["passives"]) => void }) {
  const t = useTranslations("Dofus");
  const lang = useLocale() as "fr" | "en";
  const items = Object.keys(PASSIVE_RULES).flatMap((id) => { const it = cat.itemById.get(Number(id)); return it && passiveKind(it) === kind ? [it] : []; }).sort((a, b) => itemName(a, lang).localeCompare(itemName(b, lang)));
  return (
    <ul className="mt-2 max-h-96 space-y-3 overflow-y-auto rounded-lg border border-border bg-background p-3">
      {items.map((it) => {
        const rule = PASSIVE_RULES[it.i];
        const n = stacksOf(it.i, value.stacks);
        const gives = rule.s.slice(0, 2).map(([k, x]) => `${x * n > 0 ? "+" : ""}${x * n}${PERCENT_KEYS.has(k) ? " %" : ""} ${rule.s.length === 5 ? t("allRes") : t(`stat.${k}` as "stat.ap")}`);
        return (
          <li key={it.i} className="space-y-1">
            <div className="flex items-center gap-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={itemIcon(it.ic)} alt="" width={36} height={36} loading="lazy" className="size-9 shrink-0 object-contain" />
              <p className="min-w-0 flex-1 text-sm leading-tight"><b>{itemName(it, lang)}</b><span className="block text-xs text-muted-foreground">{n ? (rule.s.length === 5 ? gives[0] : gives.join(", ")) : t("notCounted")}</span></p>
              {rule.max === 1 ? <Switch on={n === 1} label={itemName(it, lang)} onChange={(v) => onChange({ ...value, stacks: { ...value.stacks, [it.i]: v ? 1 : 0 } })} /> : <Stepper value={n} min={0} max={rule.max} label={itemName(it, lang)} onChange={(v) => onChange({ ...value, stacks: { ...value.stacks, [it.i]: v } })} />}
            </div>
            <p className="text-xs leading-snug text-muted-foreground">{((passives as unknown as Told)[it.i]?.[lang === "en" ? 3 : 2] ?? []).join(" ")}</p>
          </li>
        );
      })}
    </ul>
  );
}

/** How many switches are on: shown on the tab. */
export const optionsOn = ({ mage: m, passives: p }: Options) => [m.transcend, m.over, m.percent && m.transcend, m.exo.ap, m.exo.mp, m.exo.range, m.dracoAttack, m.dracoIvory, p.dofus, p.legendary].filter(Boolean).length;

/** What La Forge may add to the items by itself: runes, exos, dracorunes, and the passives it counts. */
export function ForgeOptions({ options, cat, onChange }: { options: Options; cat: Catalog; onChange: (o: Options) => void }) {
  const t = useTranslations("Dofus");
  const [gear, setGear] = useState<PassiveKind | null>(null);
  const { mage, passives: pass } = options;
  const m = (p: Partial<MageOptions>) => onChange({ ...options, mage: { ...mage, ...p } });
  const x = (p: Partial<MageOptions["exo"]>) => m({ exo: { ...mage.exo, ...p } });
  return (
    <div className="space-y-3">
      <Group title={t("optRunes")}>
        <Line on={mage.transcend} title={t("optTranscend")} text={t("optTranscendText")} onChange={(v) => m({ transcend: v })} />
        <Line on={mage.transcend && mage.percent} title={t("optPercent")} text={t("optPercentText")} onChange={(v) => m({ percent: v, ...(v ? { transcend: true } : {}) })} />
        <Line on={mage.over} title={t("optOver")} text={t("optOverText")} onChange={(v) => m({ over: v })} />
      </Group>
      <Group title={t("optExos")} note={t("optExoNote")}>
        {(["ap", "mp", "range"] as const).map((k) => <Line key={k} on={mage.exo[k]} icon={<StatIcon k={k} />} title={t("optExo", { stat: t(`stat.${k}` as "stat.ap") })} onChange={(v) => x({ [k]: v })} />)}
        <Line on={mage.exo.ring} title={t("optRing")} text={t("optRingText")} onChange={(v) => x({ ring: v })} />
        <div className="flex items-center justify-between gap-2 py-2.5 text-[15px] font-semibold">
          {t("optExoMax")}
          <span role="radiogroup" aria-label={t("optExoMax")} className="flex rounded-lg border border-border p-0.5 text-sm">
            {[1, 2, 3].map((n) => <button key={n} type="button" role="radio" aria-checked={mage.exo.max === n} onClick={() => x({ max: n })} className={cn("h-9 w-11 rounded-md", mage.exo.max === n ? "bg-info-text font-bold text-background" : "text-muted-foreground")}>{n}</button>)}
          </span>
        </div>
      </Group>
      <Group title={t("optDraco")}>
        <Line on={mage.dracoAttack} title={t("optDracoAttack")} onChange={(v) => m({ dracoAttack: v })}>
          <ul className="grid grid-cols-3 gap-1.5 text-center sm:grid-cols-5 text-xs leading-tight tracking-tight">
            {GOES.map(([kind, to]) => (
              <li key={kind} className="flex min-w-0 flex-col items-center gap-1.5 rounded-lg border border-border bg-background py-2"><DracoGem kind={kind} /><b>{t(`draco.${kind}` as "draco.str")}</b><span className="text-muted-foreground">{t(to as "elEarth")}</span></li>
            ))}
          </ul>
          <p className="mt-1.5 text-[13px] leading-snug text-muted-foreground">{t("optDracoAttackText")}</p>
        </Line>
        <Line on={mage.dracoIvory} icon={<DracoGem kind="ivory" />} title={t("draco.ivory")} text={t("optIvoryText")} onChange={(v) => m({ dracoIvory: v })} />
        <div className="flex items-center justify-between gap-2 py-2.5 text-[15px] font-semibold">{t("optDracoMax")}<Stepper value={mage.dracoMax} min={1} max={9} label={t("optDracoMax")} onChange={(v) => m({ dracoMax: v })} /></div>
      </Group>
      <Group title={t("optPassives")}>
        {(["dofus", "legendary"] as const).map((k) => (
          <Line
            key={k} on={pass[k]} title={t(k === "dofus" ? "optPassDofus" : "optPassLegendary")} text={t(k === "dofus" ? "optPassDofusText" : "optPassLegendaryText")} onChange={(v) => onChange({ ...options, passives: { ...pass, [k]: v } })}
            extra={<button type="button" aria-expanded={gear === k} aria-label={t("optPassTune")} title={t("optPassTune")} onClick={() => setGear(gear === k ? null : k)} className={cn("grid size-10 shrink-0 place-items-center rounded-lg border hover:border-info/60", gear === k ? "border-info" : "border-border")}><SlidersHorizontal className="size-4" aria-hidden /></button>}
          >
            {gear === k && <Stacks kind={k} cat={cat} value={pass} onChange={(v) => onChange({ ...options, passives: v })} />}
          </Line>
        ))}
      </Group>
    </div>
  );
}
