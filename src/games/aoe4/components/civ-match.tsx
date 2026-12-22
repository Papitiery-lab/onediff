"use client";

import { useEffect, useMemo, useState } from "react";
import { RotateCcw } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { flagSrc } from "@/games/aoe4/components/civ-flag";
import {
  COMPLEXITY_ANSWERS, LEVELS, matchCivs, MODES, POPULARITY, QUESTIONS, type Answers, type CivNumbers, type Trait,
} from "@/games/aoe4/tools/civ-match";
import { cn } from "@/lib/utils";

export type CivMatchLabels = Record<string, string>;
const KEY = "1diff.aoe4.quelleciv";

type Draft = { style: Record<string, number>; complexity?: number; level?: number; mode?: number; popularity?: number };

const fill = (s: string, vars: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ""));

/** The questionnaire and its result, all in the browser: answers stay on this device. */
export function CivMatch({ labels: L, civNames, stats, lang }: {
  labels: CivMatchLabels; civNames: Record<string, string>; stats: Record<string, Record<string, CivNumbers>>; lang: "fr" | "en";
}) {
  const [d, setD] = useState<Draft>({ style: {} });
  // Answers come back on the next visit (read after the first render, so server and browser render the same page).
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? "null") as Draft | null;
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one read of localStorage after hydration
      if (saved?.style) setD(saved);
    } catch {
      /* nothing saved */
    }
  }, []);
  const update = (next: Draft) => {
    setD(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* private mode */
    }
  };

  // Every question in order: the style ones, then the player.
  const rows: { id: string; count: number; value: number | undefined; set: (i: number) => void }[] = [
    ...QUESTIONS.map((q) => ({ id: q.id, count: q.answers.length, value: d.style[q.id], set: (i: number) => update({ ...d, style: { ...d.style, [q.id]: i } }) })),
    { id: "complexity", count: COMPLEXITY_ANSWERS.length, value: d.complexity, set: (i: number) => update({ ...d, complexity: i }) },
    { id: "level", count: LEVELS.length, value: d.level, set: (i: number) => update({ ...d, level: i }) },
    { id: "mode", count: MODES.length, value: d.mode, set: (i: number) => update({ ...d, mode: i }) },
    { id: "popularity", count: POPULARITY.length, value: d.popularity, set: (i: number) => update({ ...d, popularity: i }) },
  ];
  const answered = rows.filter((r) => r.value !== undefined).length;
  const complete = answered === rows.length;

  const result = useMemo(() => {
    if (!complete) return null;
    const a: Answers = {
      style: d.style, complexity: COMPLEXITY_ANSWERS[d.complexity!], level: LEVELS[d.level!], mode: MODES[d.mode!], popularity: POPULARITY[d.popularity!],
    };
    return { mode: a.mode, list: matchCivs(a, stats[a.mode] ?? {}) };
  }, [complete, d, stats]);

  const pct = (n: number) => `${n.toLocaleString(lang === "en" ? "en-GB" : "fr-FR", { maximumFractionDigits: 1 })}${lang === "en" ? "%" : " %"}`;
  const reason = (t: Trait) => L[`trait_${t}`];

  return (
    <div className="space-y-4">
      <div className="sticky top-2 z-10 flex items-center gap-3 rounded-xl border border-border bg-card/95 px-4 py-2.5 text-sm shadow-sm backdrop-blur">
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted" aria-hidden>
          <div className="h-full rounded-full bg-brand transition-[width]" style={{ width: `${(100 * answered) / rows.length}%` }} />
        </div>
        <span className="font-semibold tabular-nums">{answered} / {rows.length}</span>
        {answered ? (
          <button type="button" onClick={() => update({ style: {} })} className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground" aria-label={L.reset}>
            <RotateCcw className="size-4" aria-hidden />
            <span className="hidden sm:inline">{L.reset}</span>
          </button>
        ) : null}
      </div>

      <ol className="space-y-3">
        {rows.map((r, n) => (
          <li key={r.id} className="space-y-2.5 rounded-xl border border-border bg-card p-4" data-motion="1">
            <p className="font-semibold"><span className="mr-2 text-brand-text tabular-nums">{n + 1}.</span>{L[`q_${r.id}`]}</p>
            <div className="grid gap-2 sm:grid-cols-2" role="group" aria-label={L[`q_${r.id}`]}>
              {Array.from({ length: r.count }, (_, i) => (
                <button
                  key={i}
                  type="button"
                  aria-pressed={r.value === i}
                  onClick={() => r.set(i)}
                  className={cn(
                    "min-h-11 rounded-lg border px-3 py-2 text-left text-sm transition-colors",
                    r.value === i ? "border-brand bg-brand/15 font-semibold" : "border-border hover:border-info",
                  )}
                >
                  {L[`q_${r.id}_${i}`]}
                </button>
              ))}
            </div>
          </li>
        ))}
      </ol>

      <section aria-labelledby="civ-match-result" aria-live="polite" className="space-y-3 rounded-xl border border-border bg-gradient-to-b from-muted/50 to-card p-4 sm:p-5">
        <h2 id="civ-match-result" className="text-xl font-semibold">{L.resultTitle}</h2>
        {!result ? (
          <p className="text-sm text-muted-foreground">{fill(L.missing, { n: rows.length - answered })}</p>
        ) : (
          <>
            <ol className="grid gap-3 md:grid-cols-3">
              {result.list.slice(0, 3).map((m, i) => (
                <li key={m.civ} className={cn("space-y-2.5 rounded-xl border bg-card p-4", i === 0 ? "border-brand" : "border-border")} data-motion="1">
                  <div className="flex items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element -- static flag */}
                    <img src={flagSrc(m.civ)} alt="" width={104} height={56} className="h-8 w-auto rounded-[3px]" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-muted-foreground">#{i + 1}</p>
                      <p className="truncate text-base font-semibold">{civNames[m.civ] ?? m.civ}</p>
                    </div>
                    <span className="text-2xl font-bold tabular-nums text-brand-text">{m.score}</span>
                  </div>
                  {m.reasons.length ? (
                    <ul className="flex flex-wrap gap-1.5">
                      {m.reasons.map((t) => <li key={t} className="rounded-md bg-muted px-2 py-0.5 text-xs">{reason(t)}</li>)}
                    </ul>
                  ) : null}
                  {m.numbers ? (
                    <p className="text-xs text-muted-foreground">{fill(L.numbers, { mode: L[`q_mode_${MODES.indexOf(result.mode)}`], win: pct(m.numbers.winRate), pick: pct(m.numbers.pickRate) })}</p>
                  ) : null}
                  <Link href={`/aoe4/encyclopedie/civilisations/${m.civ}`} className="inline-block text-sm font-semibold text-info-text underline underline-offset-4">{L.open}</Link>
                </li>
              ))}
            </ol>
            <details className="text-sm">
              <summary className="cursor-pointer font-semibold">{L.others}</summary>
              <ol className="mt-2 divide-y divide-border">
                {result.list.slice(3).map((m, i) => (
                  <li key={m.civ}>
                    <Link href={`/aoe4/encyclopedie/civilisations/${m.civ}`} className="flex items-center gap-2.5 py-1.5 hover:text-brand-text">
                      <span className="w-6 text-right text-xs text-muted-foreground tabular-nums">{i + 4}</span>
                      {/* eslint-disable-next-line @next/next/no-img-element -- static flag */}
                      <img src={flagSrc(m.civ)} alt="" width={104} height={56} loading="lazy" className="h-5 w-auto rounded-[2px]" />
                      <span className="min-w-0 flex-1 truncate">{civNames[m.civ] ?? m.civ}</span>
                      <span className="font-semibold tabular-nums">{m.score}</span>
                    </Link>
                  </li>
                ))}
              </ol>
            </details>
            <p className="text-xs text-muted-foreground">{L.how}</p>
          </>
        )}
      </section>
    </div>
  );
}
