"use client";

/* The spells of a build: for each spell, itself or its variant, as in the game. */
import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useLocale, useTranslations } from "next-intl";
import { Check, ChevronRight, Construction, RotateCcw, Sparkles, Trophy } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Catalog } from "../catalog-lite";
import type { Build } from "../model";
import { DECK_CLASSES } from "../poutch/deck";
import { usable } from "../poutch/duel";
import { sheetOf } from "../poutch/sheet";
import { worthIn, type Fight } from "../poutch/order";
import { duelFamiliesOf, spellsOf, type SimSpell } from "../poutch/spells";
import { choicesOf, elementsIn, pick, swapped, takenIn, withDeck } from "../poutch/variants";
import { BestDeck } from "./best-deck";
import { EL_NAME } from "./forge-goals";
import { FamilyTabs, type Tab } from "./spell-bar";
import { SpellCard } from "./spell-card";
import { StatIcon } from "./stat-icon";
import { TipCard, useTip } from "./tip";

const TABS = ["all", "hit", "bonus", "guard", "move", "trap", "summon"] as const;
const CAP = { e: "str", f: "int", w: "cha", a: "agi" } as const;
/** The elements a spell hits in. */
const hitsIn = (s: SimSpell) => [...new Set(s.hits.flatMap((h) => (h.el in CAP ? [CAP[h.el as keyof typeof CAP]] : [])))];

export function SpellPicker({ build, name, cat, narrow = false, fight = "team", onChange }: { /** Where the spells will be used: the most useful ones there come first. */ fight?: Fight; /** In a panel: one column, the title being that of the panel. */ narrow?: boolean; build: Build; name: string; cat: Catalog; onChange: (picks: Pick<Build, "spells" | "deck">) => void }) {
  const t = useTranslations("Dofus");
  const lang = useLocale() as "fr" | "en";
  const en = lang === "en" ? 1 : 0;
  const tips = useTip();
  const [filter, setFilter] = useState<"all" | "mine" | "changed">("all");
  const [family, setFamily] = useState<Tab>("all");
  const [best, setBest] = useState(false);
  const classId = cat.classBySlug.get(build.cls)?.i ?? 0;
  const choices = useMemo(() => choicesOf(spellsOf(classId)), [classId]);
  const sheet = useMemo(() => sheetOf(build, cat), [build, cat]);
  const el = elementsIn(sheet, build.mode);
  const chosen = choices.map((c) => takenIn(c, build.spells, el, build.level, true, sheet.atk.pushDamage));
  const taken = new Set(chosen.map((s) => s.id));
  const elements = el.map((k) => t(EL_NAME[k])).join(", ");
  const worth = useMemo(() => worthIn(classId, sheet, spellsOf(classId), fight), [classId, sheet, fight]);
  const worthOf = (c: SimSpell[]) => Math.max(...c.map((s) => worth.get(s.id) ?? 0));
  const shown = choices.filter((c, i) => (family === "all" || c.some((s) => duelFamiliesOf(s).includes(family))) && (filter === "mine" ? c.some((s) => hitsIn(s).some((k) => el.includes(k))) : filter === "changed" ? chosen[i] !== c[0] : true)).sort((a, b) => worthOf(b) - worthOf(a));
  const told = tips.tip && choices.flat().find((s) => s.id === tips.tip!.id);
  const action = "flex min-h-11 items-center justify-center gap-1.5 rounded-lg border px-3 text-sm font-semibold";

  const decks = DECK_CLASSES.some((c) => c === build.cls);

  if (best && decks) return <BestDeck key={build.cls} build={build} name={name} cat={cat} narrow={narrow} onBack={() => setBest(false)} onTake={(deck) => onChange(withDeck(choices, taken, deck))} />;
  return (
    <section aria-label={t("spellsTitle")} className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className={narrow ? "hidden" : "min-w-0 flex-1 basis-72"}>
          {!narrow && <h2 className="text-xl leading-tight font-bold">{t("spellsTitle")}<span className="font-medium text-muted-foreground">{lang === "en" ? ": " : " : "}{name}</span></h2>}
          {!narrow && <p className="mt-1 text-sm text-muted-foreground">{t("spellsHelp")}</p>}
        </div>
        <div className="flex flex-wrap gap-2 max-sm:w-full max-sm:flex-col">
          <button type="button" aria-pressed={!build.spells} onClick={() => onChange({ spells: undefined, deck: undefined })} className={cn(action, build.spells ? "border-border hover:border-info/60" : "border-info bg-info/15")}>{build.spells ? <Sparkles className="size-4" aria-hidden /> : <Check className="size-4" aria-hidden />}{elements ? t("spellsAuto", { el: elements }) : t("spellsAutoNone")}</button>
          <button type="button" onClick={() => onChange({ spells: [], deck: undefined })} className={cn(action, "border-border hover:border-info/60")}><RotateCcw className="size-4" aria-hidden />{t("spellsReset")}</button>
        </div>
      </div>
      {decks && (
        <button type="button" onClick={() => setBest(true)} className="flex min-h-14 w-full items-center gap-3 rounded-xl border border-info/60 bg-info/10 p-3 text-left hover:bg-info/15">
          <Trophy className="size-6 shrink-0 text-info-text" aria-hidden />
          <span className="min-w-0 flex-1"><b className="block leading-tight">{t("deckTitle")}</b><span className="block text-sm text-muted-foreground">{t("deckTeaser")}</span></span>
          <ChevronRight className="size-5 shrink-0" aria-hidden />
        </button>
      )}
      <FamilyTabs tabs={TABS} value={family} onChange={setFamily} ground />
      <div className="flex flex-wrap items-center gap-2">
        <div role="group" aria-label={t("spellsFilter")} className="flex flex-wrap gap-2">
          {(["all", "mine", "changed"] as const).map((f) => <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)} className={cn("min-h-10 rounded-full border px-3.5 text-sm font-semibold", filter === f ? "border-info bg-info/15" : "border-border text-muted-foreground hover:text-foreground")}>{t(`spellsFilter_${f}`)}</button>)}
        </div>
        <p className="text-sm text-muted-foreground"><span className="pointer-coarse:hidden">{t("spellsHover")}</span><span className="hidden pointer-coarse:inline">{t("spellsHold")}</span></p>
      </div>
      {shown.some((c) => c.some((s) => !usable(s))) && <p className="flex items-center gap-1.5 text-sm text-muted-foreground"><Construction className="size-4 shrink-0 text-mustard-text" aria-hidden />{t("spellsNotYet")}</p>}
      {!shown.length && <p className="rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">{t(family !== "all" ? "spellsNoneKind" : filter === "changed" ? "spellsNoneChanged" : "spellsNoneMine")}</p>}
      <ul className={cn("grid gap-2.5", !narrow && "md:grid-cols-2")}>
        {shown.map((c) => (
          <li key={c[0].id} role="radiogroup" aria-label={c[0].lineage ? t("spellsLineage") : c.map((s) => s.name[en]).join(t("spellsOr"))} className={cn("grid grid-cols-2 gap-1 rounded-xl border border-border bg-card p-1.5", !narrow && c.length > 2 && "md:col-span-full md:grid-cols-3")}>
            {c[0].lineage && <p className="col-span-full px-1 text-sm text-muted-foreground">{t("spellsLineage")}</p>}
            {c.map((s) => {
              const on = taken.has(s.id);
              const late = s.level > build.level;
              const can = usable(s);
              return (
                <button key={s.id} type="button" role="radio" aria-checked={on} aria-disabled={late || undefined} onClick={() => !late && !on && onChange({ spells: pick(choices, taken, s.id), deck: swapped(choices, build.deck, s.id) })} {...tips.bind(s.id)} className={cn("flex min-h-16 min-w-0 items-center gap-2 rounded-lg border-2 p-1.5 text-left min-[420px]:gap-2.5 select-none [-webkit-touch-callout:none]", on ? "border-info bg-info/15" : "border-transparent hover:border-info/40", late && "opacity-60")}>
                  <span className="relative shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={s.img} alt="" width={44} height={44} loading="lazy" draggable={false} className={cn("size-11 rounded-lg object-cover", !on && "opacity-85 saturate-75")} />
                    {on && <span className="absolute -top-1.5 -right-1.5 grid size-5 place-items-center rounded-full bg-info-text text-background"><Check className="size-3.5" strokeWidth={3.5} aria-hidden /></span>}
                  </span>
                  <span className="min-w-0 leading-tight">
                    <span lang={lang} className={cn("block text-[13px] break-words hyphens-auto min-[420px]:text-sm", on ? "font-bold" : "font-medium")}>{s.name[en]}</span>
                    <span className="mt-0.5 flex flex-wrap items-center gap-x-1 text-xs text-muted-foreground">
                      {hitsIn(s).map((k) => <StatIcon key={k} k={k} className="size-3.5" />)}{hitsIn(s).length === 1 && `${t(EL_NAME[hitsIn(s)[0]])}, `}{s.ap} {t("stat.ap")}
                      {s.common && <span className="rounded border border-border px-1">{t("spellsCommon")}</span>}
                      {late && <span>({t("lvl", { n: s.level })})</span>}
                      {!can && <Construction className="size-3.5 text-mustard-text" role="img" aria-label={t("koliNotYet")} />}
                    </span>
                  </span>
                </button>
              );
            })}
          </li>
        ))}
      </ul>
      {tips.tip && told && createPortal(<div className="dark relative z-[var(--z-modal)] text-foreground"><TipCard tip={tips.tip} label={told.name[en]} onClose={tips.close}>
          <SpellCard spell={told} short now={{ cost: told.ap, max: Math.max(told.range.min, told.range.max + (told.rangeBoost ? sheet.range : 0)), self: false, atk: sheet.atk, crit: sheet.crit, why: null, left: 0, can: usable(told) }} />
        </TipCard></div>, document.body)}
    </section>
  );
}
