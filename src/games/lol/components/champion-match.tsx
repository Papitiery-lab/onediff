"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { ArrowLeft, Copy, Crosshair, HeartHandshake, Sword, Trees, Wand2, type LucideIcon } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { toast } from "@/components/common/toaster";
import { cn } from "@/lib/utils";
import { DIMS, DIM_SOURCE, QUESTIONS, bestRoles, matchChampions, rolesOf, traitsOf, wantsOf, weightsOf, type Answers, type Dim, type Observed, type RawChampion, type Role, type Scored, type Source, type Traits, type Weights } from "@/games/lol/tools/champion-match";

export type ChampionMatchLabels = Record<string, string>;
export type ChampionInfo = { name: string; icon: string };
const KEY = "1diff.lol.quelchampion";
const fill = (s: string, vars: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ""));
const ROLE_ICON: Record<Role, LucideIcon> = { TOP: Sword, JUNGLE: Trees, MIDDLE: Wand2, BOTTOM: Crosshair, UTILITY: HeartHandshake };

function normalize(w: Weights, dims: readonly Dim[]): Weights {
  const sum = dims.reduce((s, d) => s + w[d], 0) || 1;
  const out = { ...w };
  let used = 0;
  dims.forEach((d, i) => { out[d] = i === dims.length - 1 ? 100 - used : Math.round((w[d] / sum) * 100); used += out[d]; });
  for (const d of DIMS) if (!dims.includes(d)) out[d] = 0;
  return out;
}

function rebalance(w: Weights, dim: Dim, value: number, dims: readonly Dim[]): Weights {
  const rest = dims.filter((d) => d !== dim);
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

const Face = ({ c, size }: { c: ChampionInfo | undefined; size: number }) => (
  // eslint-disable-next-line @next/next/no-img-element
  c ? <img src={c.icon} alt="" width={size} height={size} className="shrink-0 rounded-xl" /> : <span style={{ width: size, height: size }} className="shrink-0 rounded-xl bg-muted" />
);

const Tag = ({ kind, L }: { kind: Source; L: ChampionMatchLabels }) => (
  <span className={cn("rounded-full px-2 py-0.5 text-xs font-bold", kind === "riot" ? "border border-info/40 bg-info/15 text-info-text" : kind === "mesure" ? "border border-brand/40 bg-brand/15 text-brand-text" : "border border-border bg-muted text-muted-foreground")}>{L[`tag_${kind}`]}</span>
);

/** "Which role and champion should I play?" for LoL: the questionnaire and its result, all in the browser (answers stay on this device). */
export function ChampionMatch({ labels: L, lang, header, raw, champions, observed, patch }: {
  labels: ChampionMatchLabels; lang: "fr" | "en"; header: ReactNode; raw: RawChampion[]; champions: Record<string, ChampionInfo>; observed?: Observed; patch?: string;
}) {
  const num = (n: number, digits = 1) => n.toLocaleString(lang === "en" ? "en-GB" : "fr-FR", { minimumFractionDigits: digits, maximumFractionDigits: digits });
  const name = (id: string) => champions[id]?.name ?? id;
  const traits = useMemo(() => raw.map(traitsOf), [raw]);
  const byId = useMemo(() => new Map(traits.map((t) => [t.id, t])), [traits]);
  const hasMeta = !!observed && Object.keys(observed).length > 0;
  const dims = useMemo(() => DIMS.filter((d) => hasMeta || d !== "meta"), [hasMeta]);

  const [a, setA] = useState<Answers>({});
  const [started, setStarted] = useState(false);
  const [at, setAt] = useState<number | null>(null);
  const [custom, setCustom] = useState<Weights | null>(null);
  const [roleOverride, setRoleOverride] = useState<Role | null>(null);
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
  const restart = () => { save({}); setAt(null); setStarted(false); setCustom(null); setRoleOverride(null); };

  const share = useMemo(() => rolesOf(a), [a]);
  const wants = useMemo(() => wantsOf(a), [a]);
  const base = useMemo(() => normalize(weightsOf(a), dims), [a, dims]);
  const weights = custom ?? base;
  const order = useMemo(() => bestRoles(share), [share]);
  const role = roleOverride ?? order[0];
  const ranked = useMemo(() => (complete ? matchChampions(traits, wants, weights, share, observed, role) : null), [complete, traits, wants, weights, share, observed, role]);
  const backupRole = order.find((r) => r !== role) ?? order[1];
  const backup = useMemo(() => (complete ? matchChampions(traits, wants, weights, share, observed, backupRole)[0] : null), [complete, traits, wants, weights, share, observed, backupRole]);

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

  if (cur < QUESTIONS.length || !ranked || !backup) {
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
              onClick={() => { save({ ...a, [q.id]: i }); setCustom(null); setRoleOverride(null); setAt(cur + 1 < QUESTIONS.length ? cur + 1 : null); }}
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
  const RoleIcon = ROLE_ICON[role];
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${fill(L.shareText, { champ: name(top.id), role: L[`role_${role}`] })} ${window.location.origin}${window.location.pathname}`);
      toast(L.copied);
    } catch {
      /* clipboard refused */
    }
  };

  return (
    <div className="space-y-8">
      <section className="space-y-4 rounded-2xl border-2 border-brand bg-card p-4 sm:p-6" aria-labelledby="cm-role">
        <p className="text-sm font-semibold text-brand-text">{roleOverride ? L.roleChosen : L.yourRole}</p>
        <div className="flex items-center gap-3">
          <span className="grid size-14 shrink-0 place-items-center rounded-xl bg-brand/15 text-brand-text"><RoleIcon className="size-8" aria-hidden /></span>
          <div>
            <h2 id="cm-role" className="text-3xl font-bold tracking-tight sm:text-4xl">{L[`role_${role}`]}</h2>
            <p className="text-sm text-muted-foreground">{fill(L.roleFit, { n: share[role] })}</p>
          </div>
        </div>
        <ul className="space-y-1.5" aria-label={L.rolesTitle}>
          {order.map((r) => {
            const Ic = ROLE_ICON[r];
            return (
              <li key={r}>
                <button type="button" onClick={() => setRoleOverride(r === order[0] ? null : r)} aria-pressed={r === role}
                  className={cn("grid min-h-11 w-full grid-cols-[1.5rem_5.5rem_1fr_2.5rem] items-center gap-2 rounded-lg px-2 text-left text-sm", r === role ? "bg-brand/10 font-semibold" : "hover:bg-muted/50")}>
                  <Ic className="size-4" aria-hidden />
                  <span>{L[`role_${r}`]}</span>
                  <span className="h-2 overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full bg-brand" style={{ width: `${Math.max(4, share[r])}%` }} /></span>
                  <span className="text-right tabular-nums text-muted-foreground">{share[r]} %</span>
                </button>
              </li>
            );
          })}
        </ul>
        <p className="text-xs text-muted-foreground">{L.roleHint}</p>
      </section>

      <Winner s={top} t={byId.get(top.id)!} L={L} name={name} champions={champions} num={num} />

      <section className="space-y-3 rounded-xl border border-border bg-card p-4 sm:p-5" aria-labelledby="cm-backup">
        <h3 id="cm-backup" className="text-sm font-semibold text-muted-foreground">{fill(L.backup, { champ: name(backup.id), role: L[`role_${backup.role}`] })}</h3>
        <div className="flex items-center gap-3">
          <Face c={champions[backup.id]} size={56} />
          <div className="min-w-0 space-y-1">
            <p className="text-lg font-semibold">{name(backup.id)} <span className="text-sm font-normal text-muted-foreground">{fill(L.score, { n: num(backup.score) })}</span></p>
            <p className="text-sm text-muted-foreground">{fill(L.backupText, { role: L[`role_${role}`], champ: name(backup.id), backupRole: L[`role_${backup.role}`] })}</p>
          </div>
        </div>
      </section>

      <section className="space-y-3" aria-labelledby="cm-podium">
        <h3 id="cm-podium" className="text-lg font-semibold">{fill(L.podium, { role: L[`role_${role}`] })}</h3>
        <ol className="grid grid-cols-3 gap-2 sm:gap-3">
          {ranked.slice(0, 3).map((s, i) => (
            <li key={s.id} className={cn("flex flex-col items-center gap-1 rounded-xl border p-2 text-center", i === 0 ? "border-brand bg-brand/10" : "border-border bg-card")}>
              <Face c={champions[s.id]} size={56} />
              <span className="text-sm font-semibold sm:text-base">{i + 1}. {name(s.id)}</span>
              <span className="text-xs text-muted-foreground">{fill(L.score, { n: num(s.score) })}</span>
            </li>
          ))}
        </ol>
        <details className="rounded-xl border border-border bg-card p-3">
          <summary className="min-h-11 cursor-pointer text-sm font-semibold">{L.others}</summary>
          <ol start={4} className="mt-2 space-y-1 text-sm">
            {ranked.slice(3, 20).map((s, i) => (
              <li key={s.id} className="flex justify-between gap-3"><span>{i + 4}. {name(s.id)}</span><span className="text-muted-foreground">{fill(L.score, { n: num(s.score) })}</span></li>
            ))}
          </ol>
        </details>
      </section>

      <Compare ranked={ranked} weights={weights} base={base} dims={dims} setWeights={setCustom} L={L} name={name} num={num} />

      <section className="space-y-3 text-sm" aria-labelledby="cm-how">
        <h3 id="cm-how" className="text-lg font-semibold">{L.howTitle}</h3>
        <p className="text-muted-foreground">{L.howText}</p>
        <ul className="space-y-1.5">
          <li className="flex flex-wrap items-center gap-2"><Tag kind="riot" L={L} />{L.srcRiot}</li>
          <li className="flex flex-wrap items-center gap-2"><Tag kind="mesure" L={L} />{hasMeta ? fill(L.srcMeasured, { patch: patch ?? "" }) : L.srcNoMeasure}</li>
          <li className="flex flex-wrap items-center gap-2"><Tag kind="estime" L={L} />{L.srcEstimate}</li>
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

function Winner({ s, t, L, name, champions, num }: { s: Scored; t: Traits; L: ChampionMatchLabels; name: (id: string) => string; champions: Record<string, ChampionInfo>; num: (n: number, d?: number) => string }) {
  const why = (Object.keys(s.marks) as Dim[]).filter((d) => d !== "meta" && s.marks[d] >= 4.4).slice(0, 3);
  const kindLabel = t.kind === "ad" ? L.kind_ad : t.kind === "ap" ? L.kind_ap : L.kind_mixed;
  return (
    <section aria-labelledby="cm-result" aria-live="polite" className="space-y-4 rounded-2xl border-2 border-brand bg-card p-4 sm:p-6">
      <p className="text-sm font-semibold text-brand-text">{L.yourChampion}</p>
      <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
        <Face c={champions[s.id]} size={112} />
        <div className="space-y-2">
          <h2 id="cm-result" className="text-3xl font-bold tracking-tight sm:text-4xl">{name(s.id)}</h2>
          <p className="text-lg font-semibold text-brand-text">{L[`role_${s.role}`]} · {kindLabel}</p>
          <p className="text-sm text-muted-foreground">{fill(L.score, { n: num(s.score) })}</p>
        </div>
      </div>
      <div className="space-y-2">
        <h3 className="font-semibold">{L.whyTitle}</h3>
        <ul className="space-y-1.5 text-sm">
          {why.length ? why.map((d) => (
            <li key={d} className="flex flex-wrap items-center gap-2"><Tag kind={DIM_SOURCE[d]} L={L} />{L[`why_${d}`]}</li>
          )) : <li className="text-muted-foreground">{L.whyNone}</li>}
        </ul>
        <p className="text-xs text-muted-foreground">{fill(L.traitsLine, { diff: L[`diff_${t.diff}`], reach: t.melee ? L.melee : L.ranged, pace: t.burst ? L.burst : L.steady, mobile: t.mobile ? L.mobileYes : L.mobileNo })}</p>
        {s.stat ? <p className="flex flex-wrap items-center gap-2 text-sm"><Tag kind="mesure" L={L} />{fill(L.metaLine, { wr: num(s.stat.winRate * 100), games: s.stat.games.toLocaleString("fr-FR") })}</p> : null}
      </div>
      <Link href={`/lol/champions/${s.id}`} className="inline-flex min-h-11 items-center rounded-xl bg-brand px-4 text-sm font-semibold text-white hover:opacity-90">{L.openChamp}</Link>
    </section>
  );
}

function Compare({ ranked, weights, base, dims, setWeights, L, name, num }: {
  ranked: Scored[]; weights: Weights; base: Weights; dims: readonly Dim[]; setWeights: (w: Weights | null) => void; L: ChampionMatchLabels; name: (id: string) => string; num: (n: number, d?: number) => string;
}) {
  const [picked, setPicked] = useState<string[] | null>(null);
  const sel = picked ?? ranked.slice(0, 4).map((s) => s.id);
  const rows = sel.map((id) => ranked.find((s) => s.id === id)).filter((s): s is Scored => !!s);
  const toggle = (id: string) => setPicked(sel.includes(id) ? sel.filter((x) => x !== id) : sel.length < 4 ? [...sel, id] : sel);
  return (
    <section className="space-y-4" aria-labelledby="cm-compare">
      <h3 id="cm-compare" className="text-lg font-semibold">{L.compareTitle}</h3>
      <p className="text-sm text-muted-foreground">{L.compareText}</p>
      <div>
        <p className="mb-1 text-sm font-semibold">{L.pickChamps}</p>
        <div className="flex flex-wrap gap-1.5">
          {ranked.slice(0, 16).map((s) => (
            <button key={s.id} type="button" aria-pressed={sel.includes(s.id)} onClick={() => toggle(s.id)}
              className={cn("min-h-9 rounded-full border px-3 text-sm", sel.includes(s.id) ? "border-brand bg-brand/15 font-semibold" : "border-border bg-card")}>{name(s.id)}</button>
          ))}
        </div>
      </div>
      <div className="overflow-x-auto rounded-xl border border-border">
        <table className="w-full min-w-[22rem] text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/40 text-left">
              <th className="p-2 font-semibold">{L.criterion}</th>
              {rows.map((s) => <th key={s.id} className="p-2 text-center font-semibold">{name(s.id)}</th>)}
            </tr>
          </thead>
          <tbody>
            {dims.filter((d) => weights[d] > 0).map((d) => (
              <tr key={d} className="border-b border-border/60">
                <td className="p-2"><span className="mr-1.5">{L[`dim_${d}`]}</span><Tag kind={DIM_SOURCE[d]} L={L} /></td>
                {rows.map((s) => <td key={s.id} className="p-2 text-center tabular-nums">{num(s.marks[d])}</td>)}
              </tr>
            ))}
            <tr className="bg-brand/10 font-semibold">
              <td className="p-2">{L.scoreRow}</td>
              {rows.map((s) => <td key={s.id} className="p-2 text-center tabular-nums">{num(s.score, 2)}</td>)}
            </tr>
          </tbody>
        </table>
      </div>
      <div className="space-y-3 rounded-xl border border-border bg-card p-4">
        <h4 className="font-semibold">{L.weightsTitle}</h4>
        <p className="text-xs text-muted-foreground">{L.weightsNote}</p>
        {dims.map((d) => (
          <label key={d} className="grid grid-cols-[1fr_3rem] items-center gap-x-3 gap-y-1 text-sm">
            <span>{L[`dim_${d}`]}</span>
            <span className="text-right tabular-nums">{weights[d]} %</span>
            <input type="range" min={0} max={100} step={1} value={weights[d]} aria-label={L[`dim_${d}`]} onChange={(e) => setWeights(rebalance(weights, d, Number(e.target.value), dims))} className="col-span-2 h-8 w-full accent-[var(--brand)]" />
          </label>
        ))}
        <p className="text-sm font-semibold tabular-nums">{dims.reduce((s, d) => s + weights[d], 0)} %</p>
        {weights !== base ? <button type="button" onClick={() => setWeights(null)} className="min-h-11 text-sm font-semibold text-info-text hover:underline">{L.weightsReset}</button> : null}
      </div>
    </section>
  );
}
