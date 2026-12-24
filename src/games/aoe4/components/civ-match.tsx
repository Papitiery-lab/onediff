"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Copy } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { flagSrc } from "@/games/aoe4/components/civ-flag";
import {
  COMPLEXITY_ANSWERS, LEVELS, matchCivs, MODES, POPULARITY, QUESTIONS, type Answers, type CivNumbers, type Trait,
} from "@/games/aoe4/tools/civ-match";
import { toast } from "@/components/common/toaster";
import { QuizToPlan } from "@/games/aoe4/components/quiz-to-plan";
import { cn } from "@/lib/utils";

export type CivMatchLabels = Record<string, string>;
/** One sentence each, from the civ guide: its set-up (a civ bonus) and its plan (the first sentence of its description). */
export type CivBlurb = { code: string; setup?: string; plan?: string };
const KEY = "1diff.aoe4.quelleciv";

type Draft = { style: Record<string, number>; complexity?: number; level?: number; mode?: number; popularity?: number };

const fill = (s: string, vars: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ""));

/** The questionnaire and its result, all in the browser: answers stay on this device. */
export function CivMatch({ labels: L, civNames, blurbs, stats, lang }: {
  labels: CivMatchLabels; civNames: Record<string, string>; blurbs: Record<string, CivBlurb>; stats: Record<string, Record<string, CivNumbers>>; lang: "fr" | "en";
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
  // One question per screen: the first unanswered one, or the one the player went back to.
  const [at, setAt] = useState<number | null>(null);
  const first = rows.findIndex((r) => r.value === undefined);
  const cur = at ?? (first === -1 ? rows.length : first);

  const result = useMemo(() => {
    if (!complete) return null;
    const a: Answers = {
      style: d.style, complexity: COMPLEXITY_ANSWERS[d.complexity!], level: LEVELS[d.level!], mode: MODES[d.mode!], popularity: POPULARITY[d.popularity!],
    };
    return { mode: a.mode, list: matchCivs(a, stats[a.mode] ?? {}) };
  }, [complete, d, stats]);

  const pct = (n: number) => `${n.toLocaleString(lang === "en" ? "en-GB" : "fr-FR", { maximumFractionDigits: 1 })}${lang === "en" ? "%" : " %"}`;
  const reason = (t: Trait) => L[`trait_${t}`];
  const restart = () => {
    update({ style: {} });
    setAt(null);
  };

  if (cur < rows.length || !result) {
    const r = rows[Math.min(cur, rows.length - 1)];
    return (
      <div className="space-y-5">
        <div className="space-y-2">
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <p className="font-semibold">{fill(L.progress, { n: cur + 1, total: rows.length })}</p>
            {answered ? (
              <button type="button" onClick={restart} className="text-muted-foreground hover:text-foreground">{L.reset}</button>
            ) : null}
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuemin={0} aria-valuemax={rows.length} aria-valuenow={cur} aria-label={fill(L.progress, { n: cur + 1, total: rows.length })}>
            <div className="h-full rounded-full bg-brand transition-[width] duration-300" style={{ width: `${(100 * cur) / rows.length}%` }} />
          </div>
        </div>
        <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">{L[`q_${r.id}`]}</h2>
        <div className="grid gap-2.5 sm:grid-cols-2" role="group" aria-label={L[`q_${r.id}`]}>
          {Array.from({ length: r.count }, (_, i) => (
            <button
              key={`${r.id}-${i}`}
              type="button"
              aria-pressed={r.value === i}
              onClick={() => {
                r.set(i);
                setAt(cur + 1 < rows.length ? cur + 1 : null);
              }}
              className={cn(
                "min-h-[52px] rounded-xl border px-4 py-3 text-left text-base transition-colors",
                r.value === i ? "border-brand bg-brand/15 font-semibold" : "border-border bg-card hover:border-info",
              )}
            >
              {L[`q_${r.id}_${i}`]}
            </button>
          ))}
        </div>
        {cur > 0 ? (
          <button type="button" onClick={() => setAt(cur - 1)} className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-info-text hover:underline">
            <ArrowLeft className="size-4" aria-hidden />
            {L.previous}
          </button>
        ) : null}
      </div>
    );
  }

  const top = result.list[0];
  const podium = result.list.slice(0, 5);
  const blurb = blurbs[top.civ];
  const name = civNames[top.civ] ?? top.civ;
  const copy = async () => {
    const text = `${L.shareText.replace("{civ}", name)} ${window.location.origin}${window.location.pathname}`;
    try {
      await navigator.clipboard.writeText(text);
      toast(L.copied);
    } catch {
      /* clipboard refused */
    }
  };

  return (
    <div className="space-y-8">
      <section aria-labelledby="civ-match-result" aria-live="polite" className="flex flex-col items-center gap-4 text-center">
        <h2 id="civ-match-result" className="text-xl font-semibold">{L.resultTitle}</h2>
        {/* The one strong block of the screen: a ring in the logo's colours turns once, the civ is revealed in the middle. */}
        <div className="relative aspect-square w-[min(260px,70vw)]">
          <span aria-hidden className="civ-wheel-ring absolute inset-0 rounded-full" />
          <Link href={`/aoe4/encyclopedie/civilisations/${top.civ}`} className="civ-wheel-disk absolute inset-3.5 flex flex-col items-center justify-center gap-2 rounded-full bg-card px-4 hover:text-brand-text">
            {/* eslint-disable-next-line @next/next/no-img-element -- static flag */}
            <img src={flagSrc(top.civ)} alt="" width={104} height={56} className="h-12 w-auto rounded-[3px]" />
            <span className="text-xl leading-tight font-bold tracking-tight sm:text-2xl">{name}</span>
          </Link>
        </div>
        {top.reasons.length ? (
          <ul className="flex flex-wrap justify-center gap-1.5">
            {top.reasons.map((t) => <li key={t} className="rounded-md bg-muted px-2 py-0.5 text-xs">{reason(t)}</li>)}
          </ul>
        ) : null}
      </section>

      {blurb?.setup || blurb?.plan ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {blurb.setup ? (
            <section className="rounded-xl border border-border bg-card p-4">
              <h3 className="text-sm font-semibold text-teal-text">{L.setup}</h3>
              <p className="mt-1.5 text-sm">{blurb.setup}</p>
            </section>
          ) : null}
          {blurb.plan ? (
            <section className="rounded-xl border border-border bg-card p-4">
              <h3 className="text-sm font-semibold text-teal-text">{L.plan}</h3>
              <p className="mt-1.5 text-sm">{blurb.plan}</p>
            </section>
          ) : null}
        </div>
      ) : null}

      <section aria-labelledby="civ-podium" className="space-y-3">
        <h3 id="civ-podium" className="text-lg font-semibold">{L.podium}</h3>
        <ol className="space-y-2">
          {podium.map((m, i) => (
            <li key={m.civ}>
              <Link href={`/aoe4/encyclopedie/civilisations/${m.civ}`} className="group flex items-center gap-3 rounded-lg py-1 hover:text-brand-text">
                {/* eslint-disable-next-line @next/next/no-img-element -- static flag */}
                <img src={flagSrc(m.civ)} alt="" width={104} height={56} loading="lazy" className="h-6 w-10 shrink-0 rounded-[2px] object-cover" />
                <span className="w-28 shrink-0 truncate text-sm font-semibold sm:w-40">{civNames[m.civ] ?? m.civ}</span>
                <span className="h-3 flex-1 overflow-hidden rounded-full bg-muted" aria-hidden>
                  <span className={cn("block h-full rounded-full", i === 0 ? "bg-brand" : "bg-info")} style={{ width: `${m.score}%` }} />
                </span>
                <span className="w-12 shrink-0 text-right font-mono text-sm tabular-nums">{m.score} %</span>
              </Link>
            </li>
          ))}
        </ol>
        {top.numbers ? (
          <p className="text-sm text-muted-foreground">{fill(L.numbers, { mode: L[`q_mode_${MODES.indexOf(result.mode)}`], win: pct(top.numbers.winRate), pick: pct(top.numbers.pickRate) })}</p>
        ) : null}
        <details className="text-sm">
          <summary className="cursor-pointer font-semibold">{L.others}</summary>
          <ol className="mt-2 divide-y divide-border">
            {result.list.slice(5).map((m, i) => (
              <li key={m.civ}>
                <Link href={`/aoe4/encyclopedie/civilisations/${m.civ}`} className="flex items-center gap-2.5 py-1.5 hover:text-brand-text">
                  <span className="w-6 text-right text-xs text-muted-foreground tabular-nums">{i + 6}</span>
                  {/* eslint-disable-next-line @next/next/no-img-element -- static flag */}
                  <img src={flagSrc(m.civ)} alt="" width={104} height={56} loading="lazy" className="h-5 w-auto rounded-[2px]" />
                  <span className="min-w-0 flex-1 truncate">{civNames[m.civ] ?? m.civ}</span>
                  <span className="font-mono tabular-nums">{m.score} %</span>
                </Link>
              </li>
            ))}
          </ol>
        </details>
        <p className="text-xs text-muted-foreground">{L.how}</p>
      </section>

      <QuizToPlan civs={podium.map((m) => m.civ)} names={civNames} />

      <div className="flex flex-wrap items-center gap-3">
        {blurb?.code ? (
          <Link href={`/aoe4/builds?civ=${blurb.code}`} className="inline-flex min-h-11 items-center rounded-lg bg-brand px-5 text-sm font-bold text-on-brand hover:opacity-90">{fill(L.build, { civ: name })}</Link>
        ) : null}
        <button type="button" onClick={restart} className="inline-flex min-h-11 items-center rounded-lg border border-border px-5 text-sm font-semibold hover:border-info">{L.retake}</button>
        <button type="button" onClick={copy} className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-info-text hover:underline">
          <Copy className="size-4" aria-hidden />
          {L.copy}
        </button>
      </div>
    </div>
  );
}
