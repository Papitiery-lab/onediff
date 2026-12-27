"use client";

import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { ELEMENT_KEYS, SPREADS, STYLES, modeOf, type ElementKey, type ModeTag, type PlayMode, type Style } from "../modes";
import { StatIcon } from "./stat-icon";

const ICON: Partial<Record<ModeTag, string>> = { str: "str", int: "int", cha: "cha", agi: "agi", summons: "summons", removal: "apLoss", push: "pushDmg", tank: "vit" };
const EL_NAME = { str: "elEarth", int: "elFire", cha: "elWater", agi: "elAir" } as const;
const CHIP = "inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border px-3 text-sm whitespace-nowrap";
const chip = (on: boolean) => cn(CHIP, on ? "border-brand bg-brand/20 font-semibold" : "border-border hover:border-brand/60");

function useTagName() {
  const t = useTranslations("Dofus");
  return (k: ModeTag) => (k in EL_NAME ? t(EL_NAME[k as ElementKey]) : t(`playMode.${k}` as "playMode.mono"));
}

/** The mode of a build on its card: "Mono-élément Air", then its styles. */
export function ModeBadges({ mode, stats }: { mode?: PlayMode; stats: Record<string, number> }) {
  const name = useTagName();
  const m = modeOf(mode, stats);
  if (!m.spread && m.st.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-1.5 text-xs">
      {m.spread && (
        <li className="inline-flex min-h-6 items-center gap-1.5 rounded-full bg-muted px-2.5">
          {name(m.spread)} {m.el.map((k) => <span key={k} className="inline-flex items-center gap-1 font-semibold"><StatIcon k={k} />{name(k)}</span>)}
        </li>
      )}
      {m.st.map((k) => <li key={k} className="inline-flex min-h-6 items-center gap-1 rounded-full bg-muted px-2.5 font-semibold"><StatIcon k={ICON[k]!} />{name(k)}</li>)}
    </ul>
  );
}

/** Filter of a list of builds. Tags add up; mono, bi and multi replace each other. */
export function ModeFilter({ value, onChange }: { value: ModeTag[]; onChange: (v: ModeTag[]) => void }) {
  const t = useTranslations("Dofus");
  const name = useTagName();
  const spreads = SPREADS as readonly ModeTag[];
  const toggle = (k: ModeTag) => onChange(value.includes(k) ? value.filter((x) => x !== k) : [...value.filter((x) => !(spreads.includes(k) && spreads.includes(x))), k]);
  return (
    <div role="group" aria-label={t("playMode.title")} className="flex flex-wrap gap-1.5">
      {[...SPREADS, ...ELEMENT_KEYS, ...STYLES].map((k) => (
        <button key={k} type="button" aria-pressed={value.includes(k)} onClick={() => toggle(k)} className={chip(value.includes(k))}>{ICON[k] && <StatIcon k={ICON[k]} />}{name(k)}</button>
      ))}
    </div>
  );
}

/** On the character sheet: the elements read from the stats, which a tap corrects, and the style. */
export function ModePicker({ mode, stats, onChange }: { mode?: PlayMode; stats: Record<string, number>; onChange: (m: PlayMode | undefined) => void }) {
  const t = useTranslations("Dofus");
  const name = useTagName();
  const m = modeOf(mode, stats);
  const own = !!mode?.el?.length;
  const put = (el: ElementKey[] | undefined, st: Style[]) => onChange(el?.length || st.length ? { ...(el?.length ? { el } : {}), ...(st.length ? { st } : {}) } : undefined);
  const flip = <T,>(l: T[], k: T) => (l.includes(k) ? l.filter((x) => x !== k) : [...l, k]);
  return (
    <div className="space-y-4">
      <div role="group" aria-label={t("elementsTitle")} className="space-y-2">
        <p className="flex flex-wrap items-baseline gap-x-2 text-sm">
          <span className="font-medium">{m.spread ? name(m.spread) : t("elementsTitle")}</span>
          {own ? <button type="button" onClick={() => put(undefined, m.st)} className="min-h-8 underline underline-offset-2">{t("playMode.auto")}</button> : <span className="text-muted-foreground">{t(m.spread ? "playMode.read" : "playMode.none")}</span>}
        </p>
        <div className="flex flex-wrap gap-1.5">
          {ELEMENT_KEYS.map((k) => <button key={k} type="button" aria-pressed={m.el.includes(k)} onClick={() => put(flip(m.el, k), m.st)} className={chip(m.el.includes(k))}><StatIcon k={k} />{name(k)}</button>)}
        </div>
      </div>
      <div role="group" aria-label={t("playMode.style")} className="space-y-2">
        <p className="text-sm font-medium">{t("playMode.style")}</p>
        <div className="flex flex-wrap gap-1.5">
          {STYLES.map((k) => <button key={k} type="button" aria-pressed={m.st.includes(k)} onClick={() => put(mode?.el, flip(m.st, k))} className={chip(m.st.includes(k))}><StatIcon k={ICON[k]!} />{name(k)}</button>)}
        </div>
      </div>
    </div>
  );
}
