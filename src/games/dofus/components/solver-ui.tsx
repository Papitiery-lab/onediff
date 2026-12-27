"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Lock, Plus, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "@/components/common/toaster";
import { Sparkline } from "@/components/common/sparkline";
import { SectionTitle } from "@/components/common/section-title";
import { Link, useRouter } from "@/i18n/navigation";
import { ClassChip, ClassPicker, SegmentedButtons } from "./ui";
import { className as classLabel, itemName } from "../catalog-lite";
import { PERCENT_KEYS, SLOT_IDS, STAT_GROUPS, itemIcon, newBuild, type Build, type SlotId } from "../model";
import { distributePoints, solve, type Objective, type PointsPlan, type SolvedBuild } from "../solver";
import { noFilters, type ItemFilters } from "../item-search";
import { addLock, conditionText, dropLock, fromBuild, lockIssues, type Locked } from "../locks";
import { LockPanel } from "./lock-panel";
import { newId, useBuilds } from "./my-data";
import { useCatalog } from "./use-catalog";
import { StatIcon, StatText } from "./stat-icon";

type Lang = "fr" | "en";
const KEY = "1diff:dofus:solver";
const FIELD = "h-11 rounded-lg border border-border bg-background px-3 text-sm text-foreground";
const EFFORT = { fast: [80, 60], normal: [150, 120], deep: [300, 200] } as const;
type Effort = keyof typeof EFFORT;

type Config = { cls: string; level: number; roll: Build["roll"]; scrolls: boolean; plan: PointsPlan; objectives: Objective[]; locked: Locked; exo?: Build["exo"]; banned: number[]; effort: Effort };

const goal = (stat: string, value: number, strict = true): Objective => ({ stat, mode: "atLeast", value, weight: 1, strict });
const best = (stat: string, weight: number): Objective => ({ stat, mode: "maximize", value: 0, weight, strict: false });
/** Starting points for the usual PvP goals: a player edits them. */
const PRESETS: Record<"mobile" | "tank" | "damage", Objective[]> = {
  mobile: [goal("ap", 11), goal("mp", 5), best("surv", 1)],
  tank: [goal("ap", 9), goal("mp", 4), best("surv", 3)],
  damage: [goal("ap", 11), goal("mp", 4), best("dmg", 3), best("power", 1)],
};
const DEFAULT: Config = { cls: "", level: 200, roll: "max", scrolls: true, plan: { element: "int", vit: 100 }, objectives: PRESETS.mobile, locked: {}, banned: [], effort: "normal" };
const STAT_CHOICES = ["surv", ...STAT_GROUPS.flatMap((g) => g.keys)];

function load(): Config {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...DEFAULT, ...(JSON.parse(raw) as Partial<Config>) } : DEFAULT;
  } catch {
    return DEFAULT;
  }
}

/** The gear solver page: goals in, ten builds out, with locks and bans to steer the next search. */
export function SolverUi() {
  const t = useTranslations("Dofus");
  const lang = useLocale() as Lang;
  const cat = useCatalog();
  const [saved, updateBuilds, savedReady] = useBuilds();
  const [filters, setFilters] = useState<ItemFilters>(() => noFilters());
  const router = useRouter();
  const [savedIds, setSavedIds] = useState<Record<string, string>>({});
  const [cfg, setCfg] = useState<Config>(DEFAULT);
  const [ready, setReady] = useState(false);
  const [classOpen, setClassOpen] = useState(false);
  const [results, setResults] = useState<SolvedBuild[] | null>(null);
  const [which, setWhich] = useState(0);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState({ gen: 0, of: 1 });
  const [curve, setCurve] = useState<number[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCfg(load());
    setReady(true);
    // A search left running when the player went to another page was stopped with it.
    setRunning(false);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);
  useEffect(() => {
    if (ready) localStorage.setItem(KEY, JSON.stringify(cfg));
  }, [cfg, ready]);

  // "Complete with La Forge" on a character sheet: its items come in imposed. A build saved on another device arrives a moment later.
  useEffect(() => {
    if (!ready || !savedReady) return;
    const id = new URLSearchParams(window.location.search).get("b");
    const b = saved.find((x) => x.id === id);
    if (!b) return;
    // Read once: asking again for the same build, changed since, must bring its new items.
    window.history.replaceState(null, "", window.location.pathname);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCfg((c) => ({ ...c, ...fromBuild(b) }));
    setResults(null);
  }, [ready, savedReady, saved]);

  const patch = (p: Partial<Config>) => setCfg((c) => ({ ...c, ...p }));
  const cls = cat?.classBySlug.get(cfg.cls);
  const classOpts = useMemo(() => (cat?.classes ?? []).map((c) => ({ slug: c.s, name: classLabel(c, lang), img: c.img })), [cat, lang]);
  const setObj = (i: number, p: Partial<Objective>) => patch({ objectives: cfg.objectives.map((o, k) => (k === i ? { ...o, ...p } : o)) });

  const issues = useMemo(() => (cat ? lockIssues({ level: cfg.level, cls, plan: cfg.plan, scrolls: cfg.scrolls, locked: cfg.locked, objectives: cfg.objectives }, cat.itemById) : []), [cat, cls, cfg]);
  const count = Object.keys(cfg.locked).length;

  const run = () => {
    if (!cat || running || cfg.objectives.length === 0 || issues.length > 0) return;
    const [gens, pop] = EFFORT[cfg.effort];
    const it = solve({ level: cfg.level, roll: cfg.roll, scrolls: cfg.scrolls, cls, plan: cfg.plan, locked: cfg.locked, exo: cfg.exo, banned: new Set(cfg.banned), objectives: cfg.objectives, items: cat.items, byId: cat.itemById, setsById: cat.setById, generations: gens, population: pop, seed: Date.now() % 100000 });
    setRunning(true);
    setResults(null);
    setCurve([]);
    const hist: number[] = [];
    const tick = () => {
      const t0 = performance.now();
      for (;;) {
        const r = it.next();
        if (r.done) {
          setResults(r.value);
          setWhich(0);
          setRunning(false);
          setCurve(hist.slice());
          return;
        }
        hist.push(r.value.best);
        setProgress({ gen: r.value.gen, of: r.value.of });
        if (performance.now() - t0 > 28) break;
      }
      setCurve(hist.slice());
      timer.current = setTimeout(tick, 0);
    };
    tick();
  };

  if (!cat) return <p className="animate-pulse text-muted-foreground">{t("loading")}</p>;
  const sel = results?.[which];
  const asBuild = (b: SolvedBuild): Build => ({ ...newBuild(newId()), name: t("solverBuildName"), cls: cfg.cls, level: cfg.level, roll: cfg.roll, scrolls: cfg.scrolls, slots: b.slots, exo: Object.fromEntries(Object.entries(cfg.exo ?? {}).filter(([s]) => cfg.locked[s as SlotId] != null && cfg.locked[s as SlotId] === b.slots[s as SlotId])) as Build["exo"], points: distributePoints(cfg.level, cls, cfg.plan), source: "editor" });
  const slotsKey = (b: SolvedBuild) => JSON.stringify(b.slots);
  /** Saves the chosen result to "Mes builds" once (a second tap reuses it) and returns its id. */
  const saveSel = (): string => {
    if (!sel) return "";
    const k = slotsKey(sel);
    if (savedIds[k]) return savedIds[k];
    const b = { ...asBuild(sel), at: new Date().toISOString() };
    b.name = `${b.name} · ${which + 1}`;
    updateBuilds((cur) => [b, ...cur].slice(0, 60));
    setSavedIds((m) => ({ ...m, [k]: b.id }));
    return b.id;
  };
  const statLabel = (k: string) => t(`stat.${k}` as "stat.ap");
  const missed = (k: string) => {
    const o = cfg.objectives.find((x) => x.stat === k && x.mode === "atLeast");
    return o && sel && sel.stats[k] != null ? t("unmetBy", { stat: statLabel(k), have: sel.stats[k], want: o.value }) : statLabel(k);
  };
  const pct = (done: number, of: number) => Math.round((done / of) * 100);

  return (
    <div className="space-y-6">
      <section className="space-y-3 rounded-xl border border-border bg-card p-3 sm:p-4" aria-label={t("solverChar")}>
        <SectionTitle>{t("solverChar")}</SectionTitle>
        <ClassChip cls={cls ? { slug: cls.s, name: classLabel(cls, lang), img: cls.img } : undefined} empty={t("pickClass")} action={cls ? t("changeClass") : t("chooseClass")} expanded={classOpen} onClick={() => setClassOpen((v) => !v)} />
        {classOpen && <ClassPicker label={t("class")} classes={classOpts} value={cfg.cls} allowNone noneLabel={t("anyClass")} onChange={(v) => { patch({ cls: v }); setClassOpen(false); }} />}
        <div className="grid gap-2">
          <input type="number" min={1} max={200} value={cfg.level} aria-label={t("level")} title={t("level")} onChange={(e) => patch({ level: Math.min(200, Math.max(1, Number(e.target.value) || 1)) })} className={cn(FIELD, "w-28 text-center")} />
          <SegmentedButtons label={t("roll")} value={cfg.roll} onChange={(r) => patch({ roll: r })} items={(["max", "avg", "min"] as const).map((r) => ({ id: r, label: t(`rolls.${r}` as "rolls.max") }))} />
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={cfg.scrolls} onChange={(e) => patch({ scrolls: e.target.checked })} /> {t("scrolls")}
        </label>
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground">{t("pointsPlan")}</p>
          <SegmentedButtons label={t("pointsElement")} value={cfg.plan.element} onChange={(element) => patch({ plan: { ...cfg.plan, element } })} items={(["str", "int", "cha", "agi"] as const).map((k) => ({ id: k, label: statLabel(k), icon: <StatIcon k={k} /> }))} />
          <label className="flex items-center gap-3 text-sm">
            <span className="flex items-center gap-1.5 text-muted-foreground"><StatIcon k="vit" />{t("pointsVit")}</span>
            <input type="number" min={0} max={999} value={cfg.plan.vit} onChange={(e) => patch({ plan: { ...cfg.plan, vit: Math.min(999, Math.max(0, Number(e.target.value) || 0)) } })} className={cn(FIELD, "w-24 text-center")} />
          </label>
        </div>
      </section>

      <LockPanel
        cat={cat} level={cfg.level} locked={cfg.locked} exo={cfg.exo} issues={issues} filters={filters} onFilters={setFilters} saved={saved}
        onLocks={(p) => patch({ ...p, ...(p.locked ? { banned: cfg.banned.filter((id) => !Object.values(p.locked!).includes(id)) } : {}) })}
        onLevel={(level) => patch({ level })} onBuild={(b) => patch(fromBuild(b))}
      />

      <section className="space-y-3 rounded-xl border border-border bg-card p-3 sm:p-4" aria-label={t("solverGoals")}>
        <SectionTitle hint={t("solverGoalsHint")}>{t("solverGoals")}</SectionTitle>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">{t("presets")}</span>
          {(["mobile", "tank", "damage"] as const).map((p) => (
            <button key={p} type="button" onClick={() => patch({ objectives: PRESETS[p] })} className="h-9 rounded-full border border-border px-3 text-sm hover:border-brand/60">
              {t(`preset.${p}` as "preset.mobile")}
            </button>
          ))}
        </div>
        <ul className="space-y-2">
          {cfg.objectives.map((o, i) => (
            <li key={i} className="grid grid-cols-[1fr_auto] items-center gap-2 rounded-lg border border-border bg-background p-2 sm:grid-cols-[minmax(0,1.2fr)_auto_auto_auto_auto]">
              <span className="relative min-w-0">
              <StatIcon k={o.stat} className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2" />
              <select value={o.stat} onChange={(e) => setObj(i, { stat: e.target.value })} aria-label={t("goalStat")} className={cn(FIELD, "w-full min-w-0 pl-10")}>
                {STAT_CHOICES.map((k) => (
                  <option key={k} value={k}>
                    {statLabel(k)}
                  </option>
                ))}
              </select>
              </span>
              <button type="button" aria-label={t("delete")} onClick={() => patch({ objectives: cfg.objectives.filter((_, k) => k !== i) })} className="grid size-10 place-items-center justify-self-end rounded-lg text-muted-foreground hover:bg-muted sm:order-last">
                <X className="size-4" aria-hidden />
              </button>
              <SegmentedButtons label={t("goalMode")} value={o.mode} onChange={(mode) => setObj(i, { mode })} items={[{ id: "atLeast" as const, label: t("goalAtLeast") }, { id: "maximize" as const, label: t("goalMax") }]} className="col-span-2 sm:col-span-1 sm:w-56" />
              {o.mode === "atLeast" ? (
                <div className="col-span-2 flex items-center gap-2 sm:col-span-1">
                  <input type="number" value={o.value} onChange={(e) => setObj(i, { value: Number(e.target.value) || 0 })} aria-label={t("goalValue")} className={cn(FIELD, "w-24 text-center")} />
                  {PERCENT_KEYS.has(o.stat) ? <span className="text-sm text-muted-foreground">%</span> : null}
                  <label className="flex items-center gap-1.5 text-sm">
                    <input type="checkbox" checked={o.strict} onChange={(e) => setObj(i, { strict: e.target.checked })} /> {t("goalStrict")}
                  </label>
                </div>
              ) : (
                <label className="col-span-2 flex items-center gap-2 text-sm sm:col-span-1">
                  <span className="text-muted-foreground">{t("goalWeight")}</span>
                  <input type="range" min={1} max={10} value={o.weight} onChange={(e) => setObj(i, { weight: Number(e.target.value) })} aria-label={t("goalWeight")} className="w-32 accent-[var(--brand)]" />
                  <b className="w-5 tabular-nums">{o.weight}</b>
                </label>
              )}
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap items-center gap-2">
          <select value="" onChange={(e) => e.target.value && patch({ objectives: [...cfg.objectives, e.target.value === "surv" || e.target.value === "dmg" || e.target.value === "power" ? best(e.target.value, 2) : goal(e.target.value, 0, false)] })} aria-label={t("goalAdd")} className={cn(FIELD, "min-w-0 flex-1 sm:flex-none")}>
            <option value="">+ {t("goalAdd")}</option>
            {STAT_CHOICES.map((k) => (
              <option key={k} value={k}>
                {statLabel(k)}
              </option>
            ))}
          </select>
          {cfg.objectives.length === 0 && <span className="text-sm text-danger">{t("goalNone")}</span>}
        </div>
        <details className="rounded-lg border border-border p-3">
          <summary className="cursor-pointer text-sm font-medium">{t("effort")}</summary>
          <div className="mt-3">
            <SegmentedButtons label={t("effort")} value={cfg.effort} onChange={(effort) => patch({ effort })} items={(["fast", "normal", "deep"] as const).map((k) => ({ id: k, label: t(`effort_${k}` as "effort_fast") }))} />
          </div>
        </details>
      </section>

      {cfg.banned.length > 0 && (
        <section className="space-y-2" aria-label={t("banned")}>
          <p className="text-xs font-medium text-muted-foreground">{t("banned")}</p>
          <ul className="flex flex-wrap gap-2">
            {cfg.banned.map((id) => {
              const it = cat.itemById.get(id);
              return it ? (
                <li key={id}>
                  <button type="button" onClick={() => patch({ banned: cfg.banned.filter((x) => x !== id) })} className="inline-flex h-9 items-center gap-1.5 rounded-full border border-danger/50 px-3 text-sm text-muted-foreground line-through">
                    {itemName(it, lang)} <X className="size-3.5" aria-hidden />
                  </button>
                </li>
              ) : null;
            })}
          </ul>
        </section>
      )}

      <div className="sticky bottom-[4.75rem] z-10 -mx-4 border-t border-border bg-background/95 px-4 py-3 backdrop-blur-md lg:static lg:mx-0 lg:border-0 lg:bg-transparent lg:p-0">
        <button type="button" onClick={run} disabled={running || cfg.objectives.length === 0 || issues.length > 0} className="btn-press relative h-12 w-full overflow-hidden bg-brand font-bold text-on-brand disabled:opacity-80 sm:w-72">
          {running ? (
            <>
              <span aria-hidden className="absolute inset-y-0 left-0 bg-white/25 transition-[width] duration-150" style={{ width: `${pct(progress.gen, progress.of)}%` }} />
              <span className="relative">{progress.gen >= progress.of ? t("finishing") : `${t("running")} ${pct(progress.gen, progress.of)} %`}</span>
            </>
          ) : (
            count > 0 ? t("runAround", { n: count }) : t("run")
          )}
        </button>
      </div>

      {running && curve.length > 2 && (
        <section className="rounded-xl border border-border bg-card p-4" aria-live="polite">
          <h3 className="mb-2 text-sm font-semibold">{t("curve")}</h3>
          <Sparkline points={curve.map((v) => ({ value: Math.max(v, -50000), average: Math.max(v, -50000) }))} lowerIsBetter={false} label={t("curve")} />
        </section>
      )}

      {results && sel && (
        <section className="space-y-4" aria-label={t("results")}>
          <SectionTitle>{t("results")}</SectionTitle>
          <div role="tablist" aria-label={t("results")} className="flex gap-1.5 overflow-x-auto pb-1">
            {results.map((b, i) => (
              <button key={i} type="button" role="tab" aria-selected={which === i} onClick={() => setWhich(i)} className={cn("h-10 min-w-10 shrink-0 rounded-lg border px-3 text-sm font-semibold tabular-nums", which === i ? "border-brand bg-brand/15" : "border-border", b.unmet.length > 0 && "text-danger")}>
                {i + 1}
              </button>
            ))}
          </div>
          <p className={cn("text-sm", sel.unmet.length ? "text-danger" : "text-muted-foreground")}>
            {sel.unmet.length ? <span className="flex flex-wrap items-center gap-x-3 gap-y-1">{t("unmet")} : {sel.unmet.map((k) => <StatText key={k} k={k}>{missed(k)}</StatText>)}</span> : t("allMet")}
          </p>
          {sel.unmet.length > 0 && Object.keys(cfg.locked).length > 0 && <p className="text-sm text-muted-foreground">{t("unmetLocks")}</p>}
          {sel.blocked.length > 0 && (
            <ul className="space-y-1 text-sm text-danger">
              {sel.blocked.flatMap((id) => cat.itemById.get(id) ?? []).map((it) => <li key={it.i}>{t("lockBlocked", { item: itemName(it, lang), need: it.q ? conditionText(it.q, statLabel, lang) : "" })}</li>)}
            </ul>
          )}
          <p className="rounded-lg border border-danger/40 bg-danger/10 p-3 text-sm">{t("solverUnchecked")}</p>
          <p className="text-xs text-muted-foreground">{t("lockHelp")}</p>
          <div className="grid grid-cols-4 gap-2 md:grid-cols-6 xl:grid-cols-9">
            {SLOT_IDS.map((s) => {
              const id = sel.slots[s];
              const it = id != null ? cat.itemById.get(id) : undefined;
              const locked = cfg.locked[s] != null;
              return (
                <div key={s} className={cn("relative flex min-h-[92px] rounded-xl border bg-card", locked ? "border-brand" : "border-border")}>
                  <button type="button" disabled={!it} onClick={() => it && patch(locked ? dropLock(cfg.locked, cfg.exo, s) : { locked: addLock(cfg.locked, it, s)?.locked ?? cfg.locked })} aria-pressed={locked} className="flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl p-1.5 text-center hover:bg-muted/50">
                    {it ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={itemIcon(it.ic)} alt="" width={44} height={44} loading="lazy" className="size-11 rounded-md bg-muted object-contain" />
                    ) : (
                      <span className="grid size-11 place-items-center rounded-md border border-dashed border-border text-muted-foreground"><Plus className="size-4" aria-hidden /></span>
                    )}
                    <span className="block max-w-full truncate text-[10px] tracking-wide text-muted-foreground uppercase">{t(`slots.${s}` as "slots.amulet")}</span>
                    <span className="line-clamp-2 text-[11px] leading-tight font-medium">{it ? itemName(it, lang) : t("empty")}</span>
                  </button>
                  {it && (
                    <>
                      {locked && <Lock className="absolute top-1.5 left-1.5 size-3.5 text-brand" aria-hidden />}
                      <button type="button" aria-label={t("ban")} title={t("ban")} onClick={() => { patch({ banned: [...new Set([...cfg.banned, it.i])] }); toast(t("banToast")); }} className="absolute top-1 right-1 grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground">
                        <X className="size-3.5" aria-hidden />
                      </button>
                    </>
                  )}
                </div>
              );
            })}
          </div>
          <div className="grid gap-2 rounded-xl border border-border bg-card p-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
            {STAT_GROUPS.slice(0, 3).map((g) => (
              <dl key={g.id} className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1">
                {g.keys.filter((k) => g.id === "main" || (sel.stats[k] ?? 0) !== 0).map((k) => (
                  <div key={k} className="contents">
                    <dt className="flex items-center gap-1.5 text-muted-foreground"><StatIcon k={k} />{statLabel(k)}</dt>
                    <dd className="text-right font-semibold tabular-nums">
                      {sel.stats[k] ?? 0}
                      {PERCENT_KEYS.has(k) ? " %" : ""}
                    </dd>
                  </div>
                ))}
              </dl>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => { const id = saveSel(); router.push(`/dofus/constructeur?b=${id}`); }} className="btn-press inline-flex h-11 items-center bg-brand px-5 font-bold text-on-brand">
              {t("openInBuilder")}
            </button>
            {savedIds[slotsKey(sel)] ? (
              <Link href="/dofus/builds" className="inline-flex h-11 items-center rounded-lg border border-emerald-500/50 px-4 text-sm font-semibold text-emerald-500 hover:bg-muted">
                {t("savedInBuilds")}
              </Link>
            ) : (
              <button type="button" onClick={() => { saveSel(); toast(t("savedInBuildsToast")); }} className="h-11 rounded-lg border border-border px-4 text-sm font-semibold hover:bg-muted">
                {t("save")}
              </button>
            )}
            <button type="button" onClick={run} className="h-11 rounded-lg border border-border px-4 text-sm hover:bg-muted">
              {t("rerun")}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
