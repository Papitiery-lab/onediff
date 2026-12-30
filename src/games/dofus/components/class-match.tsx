"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { ArrowLeft, Copy } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { toast } from "@/components/common/toaster";
import { cn } from "@/lib/utils";
import { figureUrl } from "../look";
import { ClassFigure } from "./class-figure";
import {
  DIMS, ELEMENTS_SOURCE, ESTIMATES, OPINION_SOURCES, QUESTIONS, SOLO_ELEMENTS, effectiveWeights, matchClasses, profileOf, shares,
  type Answers, type ClassId, type Dim, type Scored, type Weights,
} from "../tools/class-match";

export type ClassMatchLabels = Record<string, string>;
const KEY = "1diff.dofus.quelleclasse";
const OPINION_DIMS: Dim[] = ["koli", "solo", "multi"];
const fill = (s: string, vars: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ""));

/** Moves one weight and rebalances the others in proportion, so the weights always add up to 100. */
function rebalance(w: Weights, dim: Dim, value: number): Weights {
  const rest = DIMS.filter((d) => d !== dim);
  const others = rest.reduce((s, d) => s + w[d], 0);
  const out = { ...w, [dim]: value };
  let used = value;
  rest.forEach((d, i) => {
    const v = i === rest.length - 1 ? 100 - used : Math.round(others ? ((100 - value) * w[d]) / others : (100 - value) / rest.length);
    out[d] = Math.max(0, v);
    used += out[d];
  });
  return out;
}

/** "Which class should I play?": the questionnaire and its result, all in the browser (answers stay on this device). */
export function ClassMatch({ labels: L, classNames, lang, header }: { labels: ClassMatchLabels; classNames: Record<string, string>; lang: "fr" | "en"; header: ReactNode }) {
  const num = (n: number, digits = 1) => n.toLocaleString(lang === "en" ? "en-GB" : "fr-FR", { minimumFractionDigits: digits, maximumFractionDigits: digits });
  const [a, setA] = useState<Answers>({});
  const [started, setStarted] = useState(false);
  const [at, setAt] = useState<number | null>(null);
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? "null") as Answers | null;
      if (saved && typeof saved === "object") {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- one read of localStorage after hydration
        setA(saved);
        if (Object.keys(saved).length) setStarted(true);
      }
    } catch {
      /* nothing saved */
    }
  }, []);
  const save = (next: Answers) => {
    setA(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* private mode */
    }
  };
  const answered = QUESTIONS.filter((q) => a[q.id] !== undefined).length;
  const complete = answered === QUESTIONS.length;
  const first = QUESTIONS.findIndex((q) => a[q.id] === undefined);
  const cur = at ?? (first === -1 ? QUESTIONS.length : first);
  const restart = () => {
    save({});
    setAt(null);
    setStarted(false);
  };

  const profile = useMemo(() => profileOf(a), [a]);
  const base = useMemo(() => shares(effectiveWeights(profile)), [profile]);
  const [custom, setCustom] = useState<Weights | null>(null);
  const weights = custom ?? base;
  const result = useMemo(() => (complete ? matchClasses(weights, profile) : null), [complete, weights, profile]);
  const name = (c: string) => classNames[c] ?? c;

  if (!started && !answered) {
    return (
      <div className="space-y-5">
        {header}
        <div className="space-y-4 rounded-xl border border-border bg-card p-5">
        <button type="button" onClick={() => setStarted(true)} className="inline-flex min-h-12 items-center rounded-xl bg-brand px-6 text-base font-semibold text-white hover:opacity-90">
          {L.start}
        </button>
        <p className="text-sm text-muted-foreground">{L.intro1}</p>
        </div>
      </div>
    );
  }

  if (cur < QUESTIONS.length || !result) {
    const q = QUESTIONS[Math.min(cur, QUESTIONS.length - 1)];
    return (
      <div className="space-y-4">
        <div className="space-y-2">
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <p className="font-semibold">{fill(L.progress, { n: cur + 1, total: QUESTIONS.length })}</p>
            {answered ? <button type="button" onClick={restart} className="text-muted-foreground hover:text-foreground">{L.reset}</button> : null}
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuemin={0} aria-valuemax={QUESTIONS.length} aria-valuenow={cur} aria-label={fill(L.progress, { n: cur + 1, total: QUESTIONS.length })}>
            <div className="h-full rounded-full bg-brand transition-[width] duration-300" style={{ width: `${(100 * cur) / QUESTIONS.length}%` }} />
          </div>
        </div>
        <h2 className="text-xl font-semibold tracking-tight sm:text-3xl">{L[`q_${q.id}`]}</h2>
        <div className="grid gap-2.5 sm:grid-cols-2" role="group" aria-label={L[`q_${q.id}`]}>
          {q.answers.map((_, i) => (
            <button
              key={`${q.id}-${i}`}
              type="button"
              aria-pressed={a[q.id] === i}
              onClick={() => {
                save({ ...a, [q.id]: i });
                setCustom(null);
                setAt(cur + 1 < QUESTIONS.length ? cur + 1 : null);
              }}
              className={cn(
                "min-h-12 rounded-xl border px-4 py-2.5 text-left text-base transition-colors",
                a[q.id] === i ? "border-brand bg-brand/15 font-semibold" : "border-border bg-card hover:border-info",
              )}
            >
              {L[`q_${q.id}_${i}`]}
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

  const [top, second] = result.ranked;
  const copy = async () => {
    const text = `${fill(L.shareText, { cls: name(top.cls), mode: L[`mode_${top.mode}`], backup: name(second.cls) })} ${window.location.origin}${window.location.pathname}`;
    try {
      await navigator.clipboard.writeText(text);
      toast(L.copied);
    } catch {
      /* clipboard refused */
    }
  };

  return (
    <div className="space-y-8">
      <Winner s={top} L={L} name={name} num={num} oneElement={profile.oneElement} />
      <section className="space-y-3 rounded-xl border border-border bg-card p-4 sm:p-5" aria-labelledby="cm-backup">
        <h3 id="cm-backup" className="text-sm font-semibold text-muted-foreground">{fill(L.backup, { cls: name(second.cls) })}</h3>
        <div className="flex items-center gap-3">
          <ClassFigure cls={second.cls} sex="m" icons={{}} label={name(second.cls)} className="h-24 w-20 shrink-0" />
          <div className="min-w-0 space-y-1">
            <p className="text-lg font-semibold">{name(second.cls)} <span className="text-sm font-normal text-muted-foreground">{fill(L.score, { n: num(second.score) })}</span></p>
            <p className="text-sm text-muted-foreground">{fill(L.backupText, { top: name(top.cls), cls: name(second.cls) })}</p>
          </div>
        </div>
      </section>

      <section className="space-y-3" aria-labelledby="cm-podium">
        <h3 id="cm-podium" className="text-lg font-semibold">{L.podium}</h3>
        <ol className="grid grid-cols-3 gap-2 sm:gap-3">
          {result.ranked.slice(0, 3).map((s, i) => (
            <li key={s.cls} className={cn("flex flex-col items-center gap-1 rounded-xl border p-2 text-center", i === 0 ? "border-brand bg-brand/10" : "border-border bg-card")}>
              <ClassFigure cls={s.cls} sex="m" icons={{}} label={name(s.cls)} className="h-24 w-20 sm:h-32 sm:w-28" />
              <span className="text-sm font-semibold sm:text-base">{i + 1}. {name(s.cls)}</span>
              <span className="text-xs text-muted-foreground">{fill(L.score, { n: num(s.score) })}</span>
            </li>
          ))}
        </ol>
        <details className="rounded-xl border border-border bg-card p-3">
          <summary className="min-h-11 cursor-pointer text-sm font-semibold">{L.others}</summary>
          <ol start={4} className="mt-2 space-y-1 text-sm">
            {result.ranked.slice(3).map((s, i) => (
              <li key={s.cls} className="flex justify-between gap-3"><span>{i + 4}. {name(s.cls)}</span><span className="text-muted-foreground">{fill(L.score, { n: num(s.score) })}</span></li>
            ))}
          </ol>
        </details>
        {result.unrated.map((c) => (
          <p key={c} className="rounded-xl border border-dashed border-border p-3 text-sm text-muted-foreground"><strong>{L.unratedTitle} :</strong> {fill(L.unratedText, { cls: name(c) })}</p>
        ))}
      </section>

      <Compare result={result.ranked} weights={weights} base={base} setWeights={setCustom} L={L} name={name} num={num} />

      <section className="space-y-3 text-sm" aria-labelledby="cm-how">
        <h3 id="cm-how" className="text-lg font-semibold">{L.howTitle}</h3>
        <p className="text-muted-foreground">{L.howText}</p>
        <ul className="space-y-1">
          {OPINION_SOURCES.map((s) => (
            <li key={s.id}>
              <a href={s.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-info-text hover:underline">{s.name}</a>
              <span className="text-muted-foreground"> · {s.date} · {s.version ? fill(L.versionLabel, { v: s.version }) : ""} · {L[`kind_${s.kind}`]}</span>
            </li>
          ))}
        </ul>
        <p className="rounded-xl bg-muted/50 p-3 text-muted-foreground">{L.limits}</p>
      </section>

      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={copy} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-semibold hover:border-info">
          <Copy className="size-4" aria-hidden />{L.copy}
        </button>
        <button type="button" onClick={restart} className="inline-flex min-h-11 items-center rounded-xl border border-border bg-card px-4 text-sm font-semibold hover:border-info">{L.retake}</button>
      </div>
    </div>
  );
}

const Tag = ({ kind, L }: { kind: "opinion" | "estimate"; L: ClassMatchLabels }) => (
  <span className={cn("shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-bold", kind === "opinion" ? "border-info/50 bg-info/20 text-info-text" : "border-border bg-muted text-foreground")}>
    {kind === "opinion" ? L.tagOpinion : L.tagEstimate}
  </span>
);

/** The first class: why, how to play it, risks, elements for solo play only, and where to try it. */
function Winner({ s, L, name, num, oneElement }: { s: Scored; L: ClassMatchLabels; name: (c: string) => string; num: (n: number, d?: number) => string; oneElement: boolean }) {
  const e = ESTIMATES[s.cls];
  const els = SOLO_ELEMENTS[s.cls];
  const forgeHref = "/dofus/la-forge";
  return (
    <section aria-labelledby="cm-result" aria-live="polite" className="space-y-4 rounded-2xl border-2 border-brand bg-card p-4 sm:p-6">
      <p className="text-sm font-semibold text-brand-text">{L.yourClass}</p>
      <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
        <ClassFigure cls={s.cls} sex="m" icons={{}} label={name(s.cls)} className="h-40 w-32 shrink-0 sm:h-56 sm:w-48" alive />
        <div className="space-y-2">
          <h2 id="cm-result" className="text-3xl font-bold tracking-tight sm:text-4xl">{name(s.cls)}</h2>
          <p className="text-lg font-semibold text-brand-text">{L[`mode_${s.mode}`]}</p>
          <p className="text-sm text-muted-foreground">{L[`modeDesc_${s.mode}`]} {L.modeNote}</p>
          <p>{L[`blurb_${s.cls}`]}</p>
          {figureUrl(s.cls, "m") && L.figureCredit && <p className="text-xs text-muted-foreground">{L.figureCredit}</p>}
          <p className="text-sm text-muted-foreground">{fill(L.score, { n: num(s.score) })} · {fill(L.opinionsCount, { n: s.opinions.n, of: s.opinions.of })}</p>
        </div>
      </div>

      <div className="space-y-2">
        <h3 className="font-semibold">{L.whyTitle}</h3>
        <ul className="space-y-1.5 text-sm">
          {s.why.map((d) => (
            <li key={d} className="flex flex-wrap items-center gap-2"><Tag kind={OPINION_DIMS.includes(d) ? "opinion" : "estimate"} L={L} />{L[`why_${d}`]}</li>
          ))}
        </ul>
        <p className="text-xs text-muted-foreground">{fill(L.estimatesLine, { cx: L[`cx_${e.cx}`], melee: e.melee, punch: e.punch, pace: e.pace })}</p>
      </div>

      <div className="space-y-1">
        <h3 className="font-semibold">{L.riskTitle}</h3>
        <p className="flex flex-wrap items-center gap-2 text-sm"><Tag kind="opinion" L={L} />{L[`risk_${s.cls}`]}</p>
      </div>

      <div className="space-y-1 rounded-xl bg-muted/50 p-3 text-sm">
        <h3 className="font-semibold">{L.elementsTitle}</h3>
        {oneElement ? <p>{L.oneElement}</p> : null}
        <p>
          {els ? fill(L.elementsKnown, { list: els.map((x) => L[`element_${x}`]).join(" / "), source: ELEMENTS_SOURCE.name }) : L.elementsUnknown}
        </p>
        <p className="text-muted-foreground">{L.elementsKoli}</p>
      </div>

      <div className="space-y-2">
        <div className="flex flex-wrap gap-3">
          <Link href={forgeHref} className="inline-flex min-h-11 items-center rounded-xl bg-brand px-4 text-sm font-semibold text-white hover:opacity-90">{L.tryForge}</Link>
          <Link href="/dofus/poutch" className="inline-flex min-h-11 items-center rounded-xl border border-border bg-card px-4 text-sm font-semibold hover:border-info">{L.tryPoutch}</Link>
        </div>
        <p className="text-xs text-muted-foreground">{L.tryNote}</p>
      </div>
    </section>
  );
}

/** Compares up to four classes and lets the player move the weights; everything is recomputed in the browser. */
function Compare({ result, weights, base, setWeights, L, name, num }: {
  result: Scored[]; weights: Weights; base: Weights; setWeights: (w: Weights | null) => void; L: ClassMatchLabels; name: (c: string) => string; num: (n: number, d?: number) => string;
}) {
  const [picked, setPicked] = useState<ClassId[] | null>(null);
  const sel = picked ?? result.slice(0, 4).map((s) => s.cls);
  const rows = sel.map((c) => result.find((s) => s.cls === c)).filter((s): s is Scored => !!s);
  const toggle = (c: ClassId) => setPicked(sel.includes(c) ? sel.filter((x) => x !== c) : sel.length < 4 ? [...sel, c] : sel);
  return (
    <section className="space-y-4" aria-labelledby="cm-compare">
      <h3 id="cm-compare" className="text-lg font-semibold">{L.compareTitle}</h3>
      <p className="text-sm text-muted-foreground">{L.compareText}</p>
      <div>
        <p className="mb-1 text-sm font-semibold">{L.pickClasses}</p>
        <div className="flex flex-wrap gap-1.5">
          {result.map((s) => (
            <button key={s.cls} type="button" aria-pressed={sel.includes(s.cls)} onClick={() => toggle(s.cls)}
              className={cn("min-h-9 rounded-full border px-3 text-sm", sel.includes(s.cls) ? "border-brand bg-brand/15 font-semibold" : "border-border bg-card")}>
              {name(s.cls)}
            </button>
          ))}
        </div>
      </div>
      <div className="overflow-x-auto rounded-xl border border-border">
        <table className="w-full min-w-[22rem] text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/40 text-left">
              <th className="p-2 font-semibold">{L.criterion}</th>
              {rows.map((s) => <th key={s.cls} className="p-2 text-center font-semibold">{name(s.cls)}</th>)}
            </tr>
          </thead>
          <tbody>
            {DIMS.filter((d) => weights[d] > 0 || rows.some((s) => s.detail[d] !== null)).map((d) => (
              <tr key={d} className="border-b border-border/60">
                <td className="p-2"><span className="mr-1.5">{L[`dim_${d}`]}</span><Tag kind={OPINION_DIMS.includes(d) ? "opinion" : "estimate"} L={L} /></td>
                {rows.map((s) => <td key={s.cls} className="p-2 text-center tabular-nums">{s.detail[d] === null ? "–" : num(s.detail[d]!)}</td>)}
              </tr>
            ))}
            <tr className="bg-brand/10 font-semibold">
              <td className="p-2">{L.scoreRow}</td>
              {rows.map((s) => <td key={s.cls} className="p-2 text-center tabular-nums">{num(s.score, 2)}</td>)}
            </tr>
          </tbody>
        </table>
      </div>
      <div className="space-y-3 rounded-xl border border-border bg-card p-4">
        <h4 className="font-semibold">{L.weightsTitle}</h4>
        <p className="text-xs text-muted-foreground">{L.weightsNote}</p>
        {DIMS.map((d) => (
          <label key={d} className="grid grid-cols-[1fr_3rem] items-center gap-x-3 gap-y-1 text-sm">
            <span>{L[`dim_${d}`]}</span>
            <span className="text-right tabular-nums">{weights[d]} %</span>
            <input type="range" min={0} max={100} step={1} value={weights[d]} aria-label={L[`dim_${d}`]}
              onChange={(e) => setWeights(rebalance(weights, d, Number(e.target.value)))} className="col-span-2 h-8 w-full accent-[var(--brand)]" />
          </label>
        ))}
        <p className="text-sm font-semibold tabular-nums">{DIMS.reduce((s, d) => s + weights[d], 0)} %</p>
        {weights !== base ? <button type="button" onClick={() => setWeights(null)} className="min-h-11 text-sm font-semibold text-info-text hover:underline">{L.weightsReset}</button> : null}
      </div>
    </section>
  );
}
