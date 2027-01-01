"use client";

import { useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { CalendarDays, Minus, Plus, Target } from "lucide-react";
import { cn } from "@/lib/utils";
import { read } from "@/games/pokemon/components/my-data";
import { calendarOf, MOMENTS, momentsOf, rate, weekOf, type Fight } from "../fights";

const GOAL_KEY = "1diff:dofus:objectif";
const WEEKS = 26;
/** Below this, a win rate says nothing. */
const ENOUGH = 3;
const SHADE = ["bg-muted", "bg-info/35", "bg-info/65", "bg-info"];
const shade = (n: number) => SHADE[n === 0 ? 0 : n < 3 ? 1 : n < 6 ? 2 : 3];

/** When the player plays: the goal of the week, six months of fights day by day, and their best moment of the day. */
export function FightRhythm({ fights, all }: { /** The fights shown. */ fights: Fight[]; /** Every fight: the goal does not depend on the filters. */ all: Fight[] }) {
  const t = useTranslations("Dofus");
  const lang = useLocale();
  const [opened] = useState(() => Date.now());
  const [goal, setGoal] = useState(10);
  useEffect(() => {
    const g = Number(read<unknown>(GOAL_KEY, 10));
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (Number.isInteger(g) && g >= 1 && g <= 99) setGoal(g);
  }, []);
  // A fight saved after the page was opened moves the clock.
  const now = Math.max(opened, ...all.slice(0, 1).map((f) => Date.parse(f.at)));
  const { weeks, week, moments, days, best } = useMemo(() => {
    const weeks = calendarOf(fights, now, WEEKS), flat = weeks.flat();
    return { weeks, week: weekOf(all, now), moments: momentsOf(fights), days: flat.filter((d) => d.n).length, best: Math.max(0, ...flat.map((d) => d.n)) };
  }, [fights, all, now]);
  const change = (by: number) => {
    const g = Math.min(99, Math.max(1, goal + by));
    setGoal(g);
    try { localStorage.setItem(GOAL_KEY, JSON.stringify(g)); } catch {}
  };
  const date = (at: number) => new Date(at).toLocaleDateString(lang === "en" ? "en-GB" : "fr-FR", { day: "numeric", month: "long" });
  const month = (at: number) => new Date(at).toLocaleDateString(lang === "en" ? "en-GB" : "fr-FR", { month: "short" });
  const step = "grid size-10 place-items-center rounded-lg border border-border hover:bg-muted disabled:opacity-40";
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <section className="space-y-3 rounded-xl border border-border bg-card p-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-sm font-semibold"><Target className="size-4 shrink-0" aria-hidden />{t("goalTitle")}</h3>
          <div className="flex shrink-0 items-center gap-1.5">
            <button type="button" onClick={() => change(-1)} disabled={goal <= 1} aria-label={t("goalLess")} className={step}><Minus className="size-4" aria-hidden /></button>
            <span className="w-7 text-center font-bold tabular-nums" aria-live="polite">{goal}</span>
            <button type="button" onClick={() => change(1)} disabled={goal >= 99} aria-label={t("goalMore")} className={step}><Plus className="size-4" aria-hidden /></button>
          </div>
        </div>
        <div role="progressbar" aria-valuemin={0} aria-valuemax={goal} aria-valuenow={Math.min(goal, week.n)} aria-label={t("goalTitle")} className="h-2.5 overflow-hidden rounded-full bg-muted">
          <div className="h-full rounded-full bg-info transition-[width]" style={{ width: `${Math.min(100, (week.n / goal) * 100)}%` }} />
        </div>
        <p className="text-sm">{week.n >= goal ? t("goalDone", { n: week.n, w: week.w }) : t("goalLeft", { n: week.n, w: week.w, left: goal - week.n })}</p>
      </section>
      <section className="space-y-2 rounded-xl border border-border bg-card p-4">
        <h3 className="text-sm font-semibold">{t("momentTitle")}</h3>
        <ul className="space-y-1.5">
          {MOMENTS.map((m) => (
            <li key={m} className="flex justify-between gap-2 text-sm">
              <span>{t(`moment_${m}`)}</span>
              <span className="tabular-nums text-muted-foreground">{moments[m].w}/{moments[m].n}{moments[m].n >= ENOUGH && <> · <span className="font-semibold text-foreground">{rate(moments[m])} %</span></>}</span>
            </li>
          ))}
        </ul>
      </section>
      <section className="min-w-0 space-y-3 rounded-xl border border-border bg-card p-4 md:col-span-2">
        <h3 className="flex items-center gap-2 text-sm font-semibold"><CalendarDays className="size-4 shrink-0" aria-hidden />{t("calTitle")}</h3>
        <div role="img" aria-label={t("calSummary", { days, best })} className="grid gap-[2px] sm:gap-1" style={{ gridTemplateColumns: `repeat(${WEEKS}, minmax(0, 1fr))` }}>
          {weeks.map((w, k) => (
            <div key={w[0].at} className="min-w-0 space-y-[2px] sm:space-y-1">
              {/* The name of a month over its first full week. */}
              <p className="h-4 overflow-visible text-xs whitespace-nowrap text-muted-foreground">{k < WEEKS - 2 && new Date(w[0].at).getDate() <= 7 ? month(w[0].at) : ""}</p>
              {w.map((d) => <div key={d.at} title={d.n ? t("calDay", { date: date(d.at), n: d.n, w: d.w }) : date(d.at)} className={cn("aspect-square rounded-[2px] sm:rounded", shade(d.n))} />)}
            </div>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <p>{t("calSummary", { days, best })}</p>
          <p className="flex items-center gap-1" aria-hidden>{["0", "1-2", "3-5", "6+"].map((x, i) => <span key={x} className="ml-1.5 inline-flex items-center gap-1"><span className={cn("size-3 rounded-[2px]", SHADE[i])} />{x}</span>)}</p>
        </div>
      </section>
    </div>
  );
}
