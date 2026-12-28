"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { ArrowLeft, Copy } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { toast } from "@/components/common/toaster";
import { cn } from "@/lib/utils";
import { IconImg } from "@/games/wow/components/icon-img";
import { classLabel, specHref, specLabel } from "@/games/wow/classes";
import { foreverIconSpec } from "@/games/wow/forever-classes";
import { classIconUrl, initials, specIconUrl } from "@/games/wow/spec-icons";
import { DATASETS, DIMS, OPINION_DIMS, QUESTIONS, effectiveWeights, key, matchSpecs, opinion, profileOf, tierOf, type Answers, type Dataset, type Dim, type Scored, type Weights } from "@/games/wow/tools/spec-match";

export type SpecMatchLabels = Record<string, string>;

const fill = (s: string, vars: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ""));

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

const Icon = ({ cls, spec, size, label }: { cls: string; spec: string; size: number; label: string }) => (
  <IconImg src={specIconUrl(cls, foreverIconSpec(spec)) ?? classIconUrl(cls)} label={label} short={initials(spec, cls)} size={size} className="rounded-xl" />
);

/** "Which class and spec should I play?" for WoW: the questionnaire and its result, all in the browser (answers stay on this device). */
export function SpecMatch({ labels: L, lang, header, game, openHref }: { labels: SpecMatchLabels; lang: "fr" | "en"; header: ReactNode; game: "retail" | "forever"; openHref?: string }) {
  const ds = DATASETS[game];
  const KEY = `1diff.wow.${game === "forever" ? "foreverquellespe" : "quellespe"}`;
  const num = (n: number, digits = 1) => n.toLocaleString(lang === "en" ? "en-GB" : "fr-FR", { minimumFractionDigits: digits, maximumFractionDigits: digits });
  const name = (s: { cls: string; spec: string }) => `${specLabel(s.spec, lang)} ${classLabel(s.cls, lang)}`;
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
  }, [KEY]);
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
  const restart = () => { save({}); setAt(null); setStarted(false); setCustom(null); };

  const profile = useMemo(() => profileOf(a), [a]);
  const base = useMemo(() => effectiveWeights(profile), [profile]);
  const [custom, setCustom] = useState<Weights | null>(null);
  const weights = custom ?? base;
  const ranked = useMemo(() => (complete ? matchSpecs(weights, profile, ds) : null), [complete, weights, profile, ds]);

  if (!started && !answered) {
    return (
      <div className="space-y-5">
        {header}
        <div className="space-y-4 rounded-xl border border-border bg-card p-5">
          <p className="text-base">{L.intro1}</p>
          <button type="button" onClick={() => setStarted(true)} className="inline-flex min-h-12 items-center rounded-xl bg-brand px-6 text-base font-semibold text-white hover:opacity-90">{L.start}</button>
        </div>
      </div>
    );
  }

  if (cur < QUESTIONS.length || !ranked) {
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
            <button key={`${q.id}-${i}`} type="button" aria-pressed={a[q.id] === i}
              onClick={() => { save({ ...a, [q.id]: i }); setCustom(null); setAt(cur + 1 < QUESTIONS.length ? cur + 1 : null); }}
              className={cn("min-h-12 rounded-xl border px-4 py-2.5 text-left text-base transition-colors", a[q.id] === i ? "border-brand bg-brand/15 font-semibold" : "border-border bg-card hover:border-info")}>
              {L[`q_${q.id}_${i}`]}
            </button>
          ))}
        </div>
        {cur > 0 ? (
          <button type="button" onClick={() => setAt(cur - 1)} className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-info-text hover:underline">
            <ArrowLeft className="size-4" aria-hidden />{L.previous}
          </button>
        ) : null}
      </div>
    );
  }

  const [top] = ranked;
  // The backup is the best spec of ANOTHER class when possible, so the player sees a real alternative, not the sister spec.
  const second = ranked.find((s) => s.cls !== top.cls) ?? ranked[1];
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${fill(L.shareText, { spec: name(top), backup: name(second) })} ${window.location.origin}${window.location.pathname}`);
      toast(L.copied);
    } catch {
      /* clipboard refused */
    }
  };

  return (
    <div className="space-y-8">
      <Winner s={top} L={L} name={name} num={num} lang={lang} ds={ds} openHref={openHref} />
      <section className="space-y-3 rounded-xl border border-border bg-card p-4 sm:p-5" aria-labelledby="sm-backup">
        <h3 id="sm-backup" className="text-sm font-semibold text-muted-foreground">{fill(L.backup, { spec: name(second) })}</h3>
        <div className="flex items-center gap-3">
          <Icon cls={second.cls} spec={second.spec} size={56} label={name(second)} />
          <div className="min-w-0 space-y-1">
            <p className="text-lg font-semibold">{name(second)} <span className="text-sm font-normal text-muted-foreground">{fill(L.score, { n: num(second.score) })}</span></p>
            <p className="text-sm text-muted-foreground">{fill(L.backupText, { top: name(top), spec: name(second) })}</p>
          </div>
        </div>
      </section>

      <section className="space-y-3" aria-labelledby="sm-podium">
        <h3 id="sm-podium" className="text-lg font-semibold">{L.podium}</h3>
        <ol className="grid grid-cols-3 gap-2 sm:gap-3">
          {ranked.slice(0, 3).map((s, i) => (
            <li key={key(s)} className={cn("flex flex-col items-center gap-1 rounded-xl border p-2 text-center", i === 0 ? "border-brand bg-brand/10" : "border-border bg-card")}>
              <Icon cls={s.cls} spec={s.spec} size={56} label={name(s)} />
              <span className="text-sm font-semibold sm:text-base">{i + 1}. {specLabel(s.spec, lang)}</span>
              <span className="text-xs text-muted-foreground">{classLabel(s.cls, lang)} · {fill(L.score, { n: num(s.score) })}</span>
            </li>
          ))}
        </ol>
        <details className="rounded-xl border border-border bg-card p-3">
          <summary className="min-h-11 cursor-pointer text-sm font-semibold">{L.others}</summary>
          <ol start={4} className="mt-2 space-y-1 text-sm">
            {ranked.slice(3).map((s, i) => (
              <li key={key(s)} className="flex justify-between gap-3"><span>{i + 4}. {name(s)}</span><span className="text-muted-foreground">{fill(L.score, { n: num(s.score) })}</span></li>
            ))}
          </ol>
        </details>
      </section>

      <Compare ranked={ranked} weights={weights} base={base} setWeights={setCustom} L={L} name={name} num={num} />

      <section className="space-y-3 text-sm" aria-labelledby="sm-how">
        <h3 id="sm-how" className="text-lg font-semibold">{L.howTitle}</h3>
        <p className="text-muted-foreground">{L.howText}</p>
        <ul className="space-y-1">
          {ds.sources.map((s) => (
            <li key={s.id}>
              <a href={s.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-info-text hover:underline">{s.name}</a>
              <span className="text-muted-foreground"> · {s.date} · {fill(L.versionLabel, { v: s.version })}</span>
            </li>
          ))}
        </ul>
        <p className="rounded-xl bg-muted/50 p-3 text-muted-foreground">{L.limits}</p>
      </section>

      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={copy} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-semibold hover:border-info"><Copy className="size-4" aria-hidden />{L.copy}</button>
        <button type="button" onClick={restart} className="inline-flex min-h-11 items-center rounded-xl border border-border bg-card px-4 text-sm font-semibold hover:border-info">{L.retake}</button>
      </div>
    </div>
  );
}

const Tag = ({ kind, L }: { kind: "opinion" | "estimate"; L: SpecMatchLabels }) => (
  <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold", kind === "opinion" ? "bg-info/15 text-info-text" : "bg-muted text-muted-foreground")}>{kind === "opinion" ? L.tagOpinion : L.tagEstimate}</span>
);

function Winner({ s, L, name, num, lang, ds, openHref }: { s: Scored; L: SpecMatchLabels; name: (s: { cls: string; spec: string }) => string; num: (n: number, d?: number) => string; lang: "fr" | "en"; ds: Dataset; openHref?: string }) {
  const e = ds.estimates[key(s)];
  const rated = ds.sources.flatMap((src) => { const t = tierOf(src, key(s)); return t ? [{ src, t }] : []; });
  return (
    <section aria-labelledby="sm-result" aria-live="polite" className="space-y-4 rounded-2xl border-2 border-brand bg-card p-4 sm:p-6">
      <p className="text-sm font-semibold text-brand-text">{L.yourSpec}</p>
      <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
        <Icon cls={s.cls} spec={s.spec} size={112} label={name(s)} />
        <div className="space-y-2">
          <h2 id="sm-result" className="text-3xl font-bold tracking-tight sm:text-4xl">{specLabel(s.spec, lang)}</h2>
          <p className="text-lg font-semibold text-brand-text">{classLabel(s.cls, lang)} · {L[`role_${e.role}`]}</p>
          <p className="text-sm text-muted-foreground">{fill(L.score, { n: num(s.score) })}</p>
        </div>
      </div>

      <div className="space-y-2">
        <h3 className="font-semibold">{L.whyTitle}</h3>
        <ul className="space-y-1.5 text-sm">
          {s.why.map((d) => (
            <li key={d} className="flex flex-wrap items-center gap-2"><Tag kind={OPINION_DIMS.includes(d) ? "opinion" : "estimate"} L={L} />{L[`why_${d}`]}</li>
          ))}
        </ul>
        <p className="text-xs text-muted-foreground">{fill(L.estimatesLine, { cx: L[`cx_${e.cx}`], melee: e.melee, mobility: e.mobility, burst: e.burst })}</p>
      </div>

      <div className="space-y-1">
        <h3 className="font-semibold">{L.listsTitle}</h3>
        {rated.length ? (
          <ul className="space-y-1 text-sm">
            {rated.map(({ src, t }) => (
              <li key={src.id} className="flex flex-wrap items-center gap-2"><Tag kind="opinion" L={L} /><strong>{t}</strong> {L[`kind_${src.kind}`]} · <a href={src.url} target="_blank" rel="noopener noreferrer" className="text-info-text hover:underline">{src.name}</a> · {src.date}</li>
            ))}
          </ul>
        ) : <p className="text-sm text-muted-foreground">{L.noList}</p>}
        {e.role === "tank" && !opinion(key(s), "pvp", ds) ? <p className="text-xs text-muted-foreground">{L.noPvpTank}</p> : null}
      </div>

      <div className="space-y-2">
        <div className="flex flex-wrap gap-3">
          <Link href={openHref ?? specHref(s.cls, s.spec)} className="inline-flex min-h-11 items-center rounded-xl bg-brand px-4 text-sm font-semibold text-white hover:opacity-90">{L.openSpec}</Link>
        </div>
        <p className="text-xs text-muted-foreground">{L.raidNote}</p>
      </div>
    </section>
  );
}

function Compare({ ranked, weights, base, setWeights, L, name, num }: {
  ranked: Scored[]; weights: Weights; base: Weights; setWeights: (w: Weights | null) => void; L: SpecMatchLabels; name: (s: { cls: string; spec: string }) => string; num: (n: number, d?: number) => string;
}) {
  const [picked, setPicked] = useState<string[] | null>(null);
  const sel = picked ?? ranked.slice(0, 4).map(key);
  const rows = sel.map((k) => ranked.find((s) => key(s) === k)).filter((s): s is Scored => !!s);
  const toggle = (k: string) => setPicked(sel.includes(k) ? sel.filter((x) => x !== k) : sel.length < 4 ? [...sel, k] : sel);
  return (
    <section className="space-y-4" aria-labelledby="sm-compare">
      <h3 id="sm-compare" className="text-lg font-semibold">{L.compareTitle}</h3>
      <p className="text-sm text-muted-foreground">{L.compareText}</p>
      <div>
        <p className="mb-1 text-sm font-semibold">{L.pickSpecs}</p>
        <div className="flex flex-wrap gap-1.5">
          {ranked.slice(0, 16).map((s) => (
            <button key={key(s)} type="button" aria-pressed={sel.includes(key(s))} onClick={() => toggle(key(s))}
              className={cn("min-h-9 rounded-full border px-3 text-sm", sel.includes(key(s)) ? "border-brand bg-brand/15 font-semibold" : "border-border bg-card")}>{name(s)}</button>
          ))}
        </div>
      </div>
      <div className="overflow-x-auto rounded-xl border border-border">
        <table className="w-full min-w-[22rem] text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/40 text-left">
              <th className="p-2 font-semibold">{L.criterion}</th>
              {rows.map((s) => <th key={key(s)} className="p-2 text-center font-semibold">{name(s)}</th>)}
            </tr>
          </thead>
          <tbody>
            {DIMS.filter((d) => weights[d] > 0).map((d) => (
              <tr key={d} className="border-b border-border/60">
                <td className="p-2"><span className="mr-1.5">{L[`dim_${d}`]}</span><Tag kind={OPINION_DIMS.includes(d) ? "opinion" : "estimate"} L={L} /></td>
                {rows.map((s) => <td key={key(s)} className="p-2 text-center tabular-nums">{s.detail[d] === null ? "–" : num(s.detail[d]!)}</td>)}
              </tr>
            ))}
            <tr className="bg-brand/10 font-semibold">
              <td className="p-2">{L.scoreRow}</td>
              {rows.map((s) => <td key={key(s)} className="p-2 text-center tabular-nums">{num(s.score, 2)}</td>)}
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
            <input type="range" min={0} max={100} step={1} value={weights[d]} aria-label={L[`dim_${d}`]} onChange={(e) => setWeights(rebalance(weights, d, Number(e.target.value)))} className="col-span-2 h-8 w-full accent-[var(--brand)]" />
          </label>
        ))}
        <p className="text-sm font-semibold tabular-nums">{DIMS.reduce((s, d) => s + weights[d], 0)} %</p>
        {weights !== base ? <button type="button" onClick={() => setWeights(null)} className="min-h-11 text-sm font-semibold text-info-text hover:underline">{L.weightsReset}</button> : null}
      </div>
    </section>
  );
}
