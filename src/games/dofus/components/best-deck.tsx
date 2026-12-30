"use client";

/* The twelve best spells of a build for what its player wants, and the turn to play with them. */
import { useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ArrowLeft, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { className as classLabel, type Catalog } from "../catalog-lite";

import { sampleFor } from "../examples";
import { buildName } from "../gallery";
import type { Build, CapKey } from "../model";
import type { BuffStat } from "../spell-damage";
import { DECK_CLASSES, deckOf, GOALS, mainOf, ROLES, type Deck, type Gain, type Goal, type Mate, type Role } from "../poutch/deck";
import type { DeckAnswer, DeckQuestion } from "../poutch/deck.worker";
import type { AnyBuild } from "../poutch/setup";
import { sheetOf, type Sheet } from "../poutch/sheet";
import type { SimSpell } from "../poutch/spells";
import { OFFICIAL, videoGears } from "./fight-builds";
import { EL_NAME } from "./forge-goals";
import { useBuilds } from "./my-data";
import { useBonusText } from "./spell-bar";
import { StatIcon } from "./stat-icon";

const DOT: Record<Role, string> = { hit: "bg-danger", heal: "bg-[#f774b4]", boost: "bg-success", hinder: "bg-[#a78bfa]", move: "bg-info", hold: "bg-[#22b8cf]" };
const ELEMENTS = ["str", "int", "cha", "agi"] as const satisfies readonly CapKey[];
/** Kinds of moves with a word of their own. */
const MOVES = new Set(["jump", "swap", "throw", "carry", "slide", "advance", "back", "push", "pull"]);

/** The deck, worked out away from the page. The last one stays while the next is on its way. */
function useDeck(cls: number, sheet: Sheet, goal: Goal, mate: Mate | null): { deck: Deck | null; busy: boolean } {
  const [got, setGot] = useState<{ key: string; deck: Deck } | null>(null);
  const key = JSON.stringify([cls, sheet, goal, mate]);
  useEffect(() => {
    const [c, s, g, m] = JSON.parse(key) as [number, Sheet, Goal, Mate | null];
    let late: ReturnType<typeof setTimeout> | undefined;
    let done = false;
    const here = () => { late ??= setTimeout(() => { if (!done) setGot({ key, deck: deckOf(c, s, g, m) }); }, 30); };
    let w: Worker | null = null;
    try {
      w = new Worker(new URL("../poutch/deck.worker.ts", import.meta.url), { type: "module" });
      w.onmessage = ({ data }: MessageEvent<DeckAnswer>) => setGot({ key, deck: data.deck });
      w.onerror = here;
      w.postMessage({ id: 0, cls: c, sheet: s, goal: g, mate: m } satisfies DeckQuestion);
    } catch { here(); }
    return () => { done = true; clearTimeout(late); w?.terminate(); };
  }, [key]);
  return { deck: got?.deck ?? null, busy: got?.key !== key };
}

export function BestDeck({ build, name, cat, narrow = false, onBack, onTake }: {
  build: Build; name: string; cat: Catalog; /** In a panel: one column. */ narrow?: boolean; onBack: () => void; onTake: (deck: number[]) => void;
}) {
  const t = useTranslations("Dofus");
  const lang = useLocale() as "fr" | "en";
  const en = lang === "en" ? 1 : 0;
  const { buffText } = useBonusText();
  const [saved] = useBuilds();
  const info = cat.classBySlug.get(build.cls)!;
  // The other one of the pair: these two classes play together.
  const other = cat.classBySlug.get(DECK_CLASSES.find((c) => c !== build.cls)!)!;
  const [goal, setGoal] = useState<Goal>(build.cls === "eniripsa" ? "help" : "strike");
  const gears = useMemo(() => {
    const own: { id: string; label: string; build: AnyBuild; el?: CapKey }[] = saved.filter((b) => b.cls === other.s && Object.values(b.slots).some((x) => x != null)).slice(0, 3).map((b) => ({ id: b.id, label: buildName(b, lang), build: b }));
    const seen = videoGears(other.s);
    return [...own, ...seen.map((b) => ({ id: b.id, label: buildName(b, lang), build: b as AnyBuild, el: b.mode?.el?.[0] })), ...ELEMENTS.filter((el) => !seen.some((b) => b.mode?.el?.[0] === el)).flatMap((el) => { const b = sampleFor(OFFICIAL, other.s, el); return b ? [{ id: el, label: t(EL_NAME[el]), build: b as AnyBuild, el }] : []; })];
  }, [saved, other.s, lang, t]);
  const [chosen, setChosen] = useState("");
  const gear = gears.find((g) => g.id === chosen) ?? gears[0];
  const sheet = useMemo(() => sheetOf(build, cat), [build, cat]);
  const mate = useMemo<Mate | null>(() => (gear && goal === "help" ? { cls: other.i, sheet: sheetOf({ ...gear.build, cls: other.s }, cat) } : null), [gear, goal, other, cat]);
  const { deck, busy } = useDeck(info.i, sheet, goal, mate);
  const num = (n: number) => Math.round(n).toLocaleString(lang);
  const friend = classLabel(other, lang);
  const mateEl = mate && mainOf(mate.sheet);

  const gain = (g: Gain): string => {
    if (g.stat === "hit" || g.stat === "heal") return num(g.value);
    if (g.stat === "full") return t("deckFull");
    if (g.stat === "vial") return g.value && mateEl ? t("deckVialOf", { stat: t(`stat.${mateEl}`) }) : t("deckVial");
    if (MOVES.has(g.stat)) return t(`deckMove_${g.stat}` as "deckMove_jump");
    if (g.stat === "taken" && g.value > 0) return t("deckTaken", { n: num(g.value) });
    // A loss is drawn point by point in game: the most it can take is what the spell says.
    return buffText({ stat: g.stat as BuffStat, value: g.value < 0 ? Math.floor(g.value) : Math.round(g.value) });
  };
  const tile = (s: SimSpell, under: string, n?: number, icon?: string) => (
    <>
      <span className="relative">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={s.img} alt="" width={48} height={48} draggable={false} className="size-12 rounded-lg object-cover" />
        {n !== undefined && <span className="absolute -top-1.5 -left-1.5 grid size-5 place-items-center rounded-full bg-info-text text-xs font-bold text-background">{n}</span>}
        <span className="absolute -right-1 -bottom-1 rounded-md bg-background px-1.5 text-xs leading-5 font-bold tabular-nums" aria-label={`${s.ap} ${t("stat.ap")}`}>{s.ap}</span>
      </span>
      <b lang={lang} className="mt-1 max-w-full text-[13px] leading-tight break-words hyphens-auto">{s.name[en]}</b>
      <span className="flex items-center justify-center gap-1 text-[13px] leading-tight text-muted-foreground tabular-nums">{icon && <StatIcon k={icon} className="size-3.5 shrink-0" />}{under}</span>
    </>
  );
  const own = deck?.own;
  const help = deck?.help;
  const turn = own ?? help;
  const filler = help && deck.picks.find((p) => p.gain.stat === "vial" && p.gain.value)?.spell;
  const loan = turn?.loan ? turn.steps.find((s) => s.gain.stat === "ap" && s.gain.value > 0) : undefined;
  const ids = deck?.picks.map((p) => p.spell.id) ?? [];
  const has = !busy && build.deck?.length === ids.length && ids.every((id) => build.deck!.includes(id));
  const chip = (on: boolean) => cn("inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-sm font-semibold", on ? "border-info bg-info/15" : "border-border text-muted-foreground hover:text-foreground");
  const box = "rounded-xl border border-border bg-card p-3 sm:p-4";
  const onStep = (s: NonNullable<typeof turn>["steps"][number]) => {
    if (s.gain.stat === "vial") return t(s.gain.value ? "deckFills" : "deckVial");
    if (s.on === "ally" && s.gain.stat === "heal") return t("deckHeals", { n: num(s.gain.value) });
    return gain(s.gain);
  };

  return (
    <section aria-label={t("deckTitle")} className="space-y-3">
      <div className="flex items-center gap-3">
        <button type="button" onClick={onBack} aria-label={t("deckBack")} title={t("deckBack")} className="grid size-11 shrink-0 place-items-center rounded-lg border border-border hover:border-info/60"><ArrowLeft className="size-5" aria-hidden /></button>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={info.img} alt="" width={48} height={48} className="size-12 shrink-0 rounded-lg object-cover" />
        <div className="min-w-0">
          <h2 className="text-xl leading-tight font-bold">{t("deckTitle")}</h2>
          <p className="truncate text-sm text-muted-foreground">{[classLabel(info, lang), name, !name.includes(String(build.level)) && t("lvl", { n: build.level })].filter(Boolean).join(", ")}</p>
        </div>
      </div>
      <div role="group" aria-label={t("deckGoal")} className="flex flex-wrap gap-2">
        {GOALS.map((g) => <button key={g} type="button" aria-pressed={goal === g} onClick={() => setGoal(g)} className={chip(goal === g)}>{g === "help" ? t("deckGoal_help", { cls: friend }) : t(`deckGoal_${g}`)}</button>)}
      </div>
      {goal === "help" && (
        <div role="group" aria-label={t("deckMate", { cls: friend })} className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted-foreground">{t("deckMate", { cls: friend })}</span>
          {gears.map((g) => <button key={g.id} type="button" aria-pressed={g === gear} onClick={() => setChosen(g.id)} className={cn(chip(g === gear), "max-w-full px-3")}>{g.el && <StatIcon k={g.el} className="size-4 shrink-0" />}<span className="truncate">{g.label}</span></button>)}
        </div>
      )}
      {!deck || !turn ? <p role="status" className={cn(box, "text-sm text-muted-foreground")}>{t("deckBusy")}</p> : (
        <div aria-busy={busy} className={cn("grid items-start gap-3 transition-opacity", busy && "opacity-50", !narrow && "lg:grid-cols-2")}>
          <div data-motion="1" className="contents">
            <div data-motion="1" className={cn(box, !narrow && "lg:col-start-1")}>
              <p className="text-sm text-muted-foreground">{help ? t("deckTurnFor", { cls: friend }) : t("deckTurn")}</p>
              <p className="text-2xl leading-tight font-bold tabular-nums">{help ? t("deckDamageFor", { n: num(help.after), cls: friend }) : t("deckDamage", { n: num(own!.damage) })}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {own && (loan ? t("deckApLoan", { ap: own.ap - loan.gain.value, more: loan.gain.value, spell: loan.spell.name[en] }) : t("deckAp", { ap: own.ap }))}
                {help && [
                  help.after > help.before && t("deckBefore", { n: num(help.before) }),
                  loan && t("deckMateLoan", { cls: friend }),
                  help.vial && t("deckVialHit", { ap: help.vial.ap, heal: num(help.vial.heal), n: help.vial.value, stat: t(`stat.${help.vial.stat}` as "stat.str") }),
                ].filter(Boolean).join(" ")}
              </p>
              <ol className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(4.5rem,1fr))] gap-x-1 gap-y-3">
                {turn.steps.map((s, i) => <li key={i} data-motion="1" className="flex min-w-0 flex-col items-center text-center">{tile(s.spell, onStep(s), i + 1)}</li>)}
              </ol>
            </div>
            <div data-motion="1" className={cn(box, "space-y-3", !narrow && "lg:col-start-2 lg:row-span-3 lg:row-start-1")}>
              {ROLES.map((r) => {
                const l = deck.picks.filter((p) => p.role === r);
                return l.length > 0 && (
                  <div key={r}>
                    <h3 className="flex items-center gap-2 font-semibold"><i className={cn("size-2.5 rounded-sm", DOT[r])} aria-hidden />{t(`deckRole_${r}`)}<span className="font-normal text-muted-foreground">{l.length}</span></h3>
                    <ul className="mt-2 grid grid-cols-[repeat(auto-fill,minmax(4.5rem,1fr))] gap-x-1 gap-y-3">
                      {l.map((p) => <li key={p.spell.id} data-motion="1" className="flex min-w-0 flex-col items-center text-center">{tile(p.spell, gain(p.gain))}</li>)}
                    </ul>
                  </div>
                );
              })}
            </div>
            <div className={cn("space-y-3", !narrow && "lg:col-start-1")}>
              {own && <p className="text-sm">{own.damage >= own.all ? t("deckSame", { n: deck.among }) : t("deckAll", { n: deck.among, dmg: num(own.all) })}</p>}
              {filler && mateEl && <p className="text-sm">{t("deckFiller", { spell: filler.name[en], el: t(EL_NAME[mateEl]), cls: friend })}</p>}
              <div className="flex gap-2">
                <button type="button" disabled={busy || has} onClick={() => onTake(ids)} className={cn("flex min-h-12 flex-1 items-center justify-center gap-2 rounded-lg px-4 font-bold", has ? "border border-info bg-info/15" : "bg-brand text-on-brand hover:bg-brand/90 disabled:opacity-60")}>{has && <Check className="size-5" aria-hidden />}{t(has ? "deckTaken_on" : "deckTake")}</button>
              </div>
              <p className="text-xs text-muted-foreground">{t("deckNote")}{!narrow && ` ${t("deckArt")}`}</p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
