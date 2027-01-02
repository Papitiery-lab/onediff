"use client";

import { useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Pencil, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "@/components/common/toaster";
import { Sparkline } from "@/components/common/sparkline";
import { SectionTitle } from "@/components/common/section-title";
import { SegmentedButtons } from "./ui";
import { corrected, fightStats, MODES, OPPONENTS, paceOf, rate, type Fight, type Mode, type Pace, type Split, type Tally } from "../fights";
import { DOFUS_ANKAMA_ART } from "@/core/site/features";
import { CaptureBox, clockText, type Shot } from "./capture-box";
import { FIELD, FightEdit } from "./fight-edit";
import { FightRhythm } from "./fight-rhythm";
import { FightSources } from "./fight-sources";
import { activeOf, FightTeams } from "./fight-teams";
import { LAST_KEY, newId, useBuilds, useFights } from "./my-data";
import { read } from "@/games/pokemon/components/my-data";

export type ClassOption = { slug: string; name: string; img: string };

/** Kolizéum log: a two-tap form, the list of fights and the figures that come out of it. Everything is typed by the player. */
export function FightTracker({ classes }: { classes: ClassOption[] }) {
  const t = useTranslations("Dofus");
  const lang = useLocale();
  const [fights, update, ready] = useFights();
  const [builds] = useBuilds();
  const [mode, setMode] = useState<Mode>("1v1");
  const [mine, setMine] = useState("");
  const [opp, setOpp] = useState<string[]>(["", "", ""]);
  const [oppName, setOppName] = useState("");
  const [rating, setRating] = useState("");
  const [buildId, setBuildId] = useState("");
  const [note, setNote] = useState("");
  const [ally, setAlly] = useState<string[]>(["", ""]);
  // The place tapped by the player; null = the first one still empty.
  const [slot, setSlot] = useState<number | null>(null);
  const [filter, setFilter] = useState<"all" | Mode>("all");
  const [hero, setHero] = useState("");
  // What a capture filled in, until the fight is saved.
  const [shot, setShot] = useState<Shot | null>(null);
  // The fight being corrected.
  const [editing, setEditing] = useState("");
  const byClass = useMemo(() => new Map(classes.map((c) => [c.slug, c])), [classes]);

  useEffect(() => {
    const last = read<{ mode?: Mode; mine?: string; ally?: string[] }>(LAST_KEY, {});
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (last.mode && MODES.includes(last.mode)) setMode(last.mode);
    if (last.mine) setMine(last.mine);
    // People often play with the same teammates: they stay from one fight to the next.
    if (Array.isArray(last.ally)) setAlly([last.ally[0] ?? "", last.ally[1] ?? ""]);
  }, []);

  const waiting = shot !== null && !shot.draft;
  const fill = (next: Shot | null) => {
    setShot(next);
    setSlot(null);
    if (!next) { setOpp(["", "", ""]); return; }
    const { draft: d } = next;
    // Not known yet which one the player is: they tap it in the box first.
    if (!d) return;
    setMode(d.mode);
    setMine((cur) => d.mine || cur);
    setAlly([d.ally[0] ?? "", d.ally[1] ?? ""]);
    setOpp([d.opp[0] ?? "", d.opp[1] ?? "", d.opp[2] ?? ""]);
  };

  const addSplit = (id: string, split: Split) => update((cur) => cur.map((f) => (f.id === id ? corrected(f, { facts: { ...f.facts, split } }, Date.now()) : f)));
  const log = (win: boolean) => {
    const n = OPPONENTS[mode];
    const r = Number(rating);
    const fight: Fight = {
      id: newId(), at: shot?.at ?? new Date().toISOString(), mode, win, mine, opp: opp.slice(0, n), ...(ally.slice(0, n - 1).some(Boolean) ? { ally: ally.slice(0, n - 1) } : {}), oppName: oppName.trim().slice(0, 40),
      ...(rating.trim() && Number.isFinite(r) && r > 0 ? { rating: Math.round(r) } : {}),
      ...(buildId ? { buildId } : {}),
      note: note.trim().slice(0, 300),
      ...(shot?.draft && shot.draft.mode === mode ? { facts: shot.draft.facts } : {}),
    };
    update((cur) => [fight, ...cur].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 500));
    try {
      localStorage.setItem(LAST_KEY, JSON.stringify({ mode, mine, ally }));
    } catch {}
    setOpp(["", "", ""]);
    setShot(null);
    setSlot(null);
    setOppName("");
    setNote("");
    // A slip of the finger is put right at once.
    toast(win ? t("fightWin") : t("fightLoss"), { label: t("fightEdit"), run: () => { setFilter("all"); setHero(""); setEditing(fight.id); } });
  };

  /** Deleted at once, with a way back: the fight returns to its place in the list. */
  const drop = (f: Fight) => {
    update((cur) => cur.filter((x) => x.id !== f.id));
    toast(t("fightDeleted"), { label: t("undo"), run: () => update((cur) => [...cur.filter((x) => x.id !== f.id), corrected(f, {}, Date.now())].sort((a, b) => b.at.localeCompare(a.at))) });
  };

  // The player's own classes, most played first: each one is a character to look at alone.
  const own = useMemo(() => fightStats(fights).byMine.map(([c]) => c), [fights]);
  const who = own.includes(hero) ? hero : "";
  const shown = useMemo(() => fights.filter((f) => (filter === "all" || f.mode === filter) && (!who || f.mine === who)), [fights, filter, who]);
  const s = useMemo(() => fightStats(shown), [shown]);
  const pace = useMemo(() => ({ all: paceOf(shown), win: paceOf(shown.filter((f) => f.win)), loss: paceOf(shown.filter((f) => !f.win)) }), [shown]);
  const Class = ({ slug }: { slug: string }) => {
    const c = byClass.get(slug);
    return c ? (
      <span className="inline-flex items-center gap-1.5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={c.img} alt="" width={20} height={20} loading="lazy" className="size-5 rounded bg-muted object-contain" />
        {c.name}
      </span>
    ) : null;
  };
  const Dot = ({ slug }: { slug: string }) => {
    const c = byClass.get(slug);
    return c ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={c.img} alt={c.name} title={c.name} width={24} height={24} loading="lazy" className="size-6 shrink-0 rounded bg-muted object-contain" />
    ) : (
      <span className="grid size-6 place-items-center rounded bg-muted text-xs">?</span>
    );
  };
  const Row = ({ slug, tally }: { slug: string; tally: Tally }) => (
    <li className="flex items-center justify-between gap-3 text-sm">
      <Class slug={slug} />
      <span className="tabular-nums text-muted-foreground">
        {tally.w}/{tally.n} · <span className="font-semibold text-foreground">{rate(tally)} %</span>
      </span>
    </li>
  );
  const active = activeOf({ mode, mine, ally, opp }, slot);
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
      <section data-still className="space-y-3 self-start rounded-xl border border-border bg-card p-4" aria-label={t("addFight")}>
        <SectionTitle>{t("addFight")}</SectionTitle>
        {DOFUS_ANKAMA_ART && ready && <CaptureBox fights={fights} shot={shot} mine={mine} ally={ally} classes={classes} onFill={fill} onMore={addSplit} quiet={Boolean(editing)} />}
        <FightTeams value={{ mode, mine, ally, opp }} slot={slot} setSlot={setSlot} classes={classes} onChange={(v) => { setMode(v.mode); setMine(v.mine); setAlly(v.ally); setOpp(v.opp); }} />
        <details className="rounded-lg border border-border p-3">
          <summary className="cursor-pointer text-sm font-medium">{t("moreDetails")}</summary>
          <div className="mt-3 space-y-2">
            <input value={oppName} onChange={(e) => setOppName(e.target.value)} placeholder={t("oppName")} aria-label={t("oppName")} className={FIELD} />
            <input type="number" min={0} max={99999} value={rating} onChange={(e) => setRating(e.target.value)} placeholder={t("ratingAfter")} aria-label={t("ratingAfter")} className={FIELD} />
            {builds.length > 0 && (
              <select value={buildId} onChange={(e) => setBuildId(e.target.value)} aria-label={t("buildUsed")} className={FIELD}>
                <option value="">{t("buildUsed")}</option>
                {builds.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name || t("untitled")}
                  </option>
                ))}
              </select>
            )}
            <input value={note} onChange={(e) => setNote(e.target.value)} placeholder={t("fightNote")} aria-label={t("fightNote")} maxLength={300} className={FIELD} />
          </div>
        </details>
        <div className={cn("grid grid-cols-2 gap-2", active === null && "sticky bottom-[4.75rem] z-10 -mx-4 border-t border-border bg-card/95 px-4 py-3 backdrop-blur-md [@media(max-height:500px)]:static lg:static lg:mx-0 lg:border-0 lg:bg-transparent lg:p-0")}>
          <button type="button" disabled={waiting} onClick={() => log(true)} className={cn("disabled:opacity-50 h-12 rounded-lg border-2 border-brand font-bold hover:bg-brand/15", shot?.draft?.win && "ring-2 ring-info ring-offset-2 ring-offset-card")}>
            {t("won")}
          </button>
          <button type="button" disabled={waiting} onClick={() => log(false)} className={cn("h-12 disabled:opacity-50 rounded-lg border-2 border-brand font-bold hover:bg-brand/15", shot?.draft?.win === false && "ring-2 ring-info ring-offset-2 ring-offset-card")}>
            {t("lost")}
          </button>
        </div>
        <p className="text-xs text-muted-foreground">{t("trackerHelp")}</p>
      </section>

      <div className="min-w-0 space-y-6">
        <SegmentedButtons label={t("mode")} value={filter} onChange={setFilter} className="sm:w-auto" items={[{ id: "all" as const, label: t("allModes") }, ...MODES.map((m) => ({ id: m as "all" | Mode, label: m }))]} />
        {own.length > 1 && (
          <div role="group" aria-label={t("heroFilter")} className="flex flex-wrap gap-2">
            {["", ...own].map((c) => (
              <button key={c || "all"} type="button" aria-pressed={who === c} onClick={() => setHero(c)} className={cn("flex min-h-10 items-center gap-1.5 rounded-lg border px-3 text-sm", who === c ? "border-info bg-info/15 font-semibold" : "border-border hover:bg-muted")}>
                {c ? <><Dot slug={c} />{byClass.get(c)?.name ?? c}</> : t("heroAll")}
              </button>
            ))}
          </div>
        )}
        {!ready ? (
          <p className="animate-pulse text-muted-foreground">{t("loading")}</p>
        ) : shown.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border p-6 text-sm text-muted-foreground">{t("noFights")}</p>
        ) : (
          <>
            <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                [t("fights"), String(s.total.n)],
                [t("winRate"), `${rate(s.total)} %`],
                [t("streak"), `${s.streak.n} ${s.streak.win ? t("winsShort") : t("lossesShort")}`],
                [t("bestStreak"), `${s.bestWinStreak} ${t("winsShort")}`],
              ].map(([label, value]) => (
                <div key={label} className="rounded-xl border border-border bg-card p-3">
                  <p className="text-xs text-muted-foreground">{label}</p>
                  <p className="text-2xl font-bold tabular-nums">{value}</p>
                </div>
              ))}
            </section>
            <section className="flex items-center gap-1" aria-label={t("form")}>
              <span className="mr-2 text-xs text-muted-foreground">{t("form")}</span>
              {s.form.map((w, i) => (
                <span key={i} className={cn("grid size-6 place-items-center rounded text-xs font-bold", w ? "bg-brand text-on-brand" : "bg-muted text-muted-foreground")}>
                  {w ? t("winsShort") : t("lossesShort")}
                </span>
              ))}
            </section>
            <FightRhythm fights={shown} all={fights} />
            {s.ratings.length >= 2 && (
              <section className="rounded-xl border border-border bg-card p-4">
                <h3 className="mb-2 text-sm font-semibold">{t("ratingCurve")}</h3>
                <Sparkline points={s.ratings.map((r) => ({ value: r.rating, average: r.rating }))} lowerIsBetter={false} label={t("ratingCurve")} />
              </section>
            )}
            {pace.all && (
              <section className="space-y-2 rounded-xl border border-border bg-card p-4">
                <h3 className="text-sm font-semibold">{t("paceTitle", { n: pace.all.n })}</h3>
                <table className="w-full text-sm tabular-nums">
                  <thead><tr className="text-right text-xs text-muted-foreground"><td /><th scope="col" className="py-1 pl-2 font-medium">{t("paceAll")}</th><th scope="col" className="py-1 pl-2 font-medium">{t("paceWins")}</th><th scope="col" className="py-1 pl-2 font-medium">{t("paceLosses")}</th></tr></thead>
                  <tbody>
                    {([["paceSecs", (p) => clockText(p.secs)], ["paceTurns", (p) => p.turns.toLocaleString(lang)], ["pacePerTurn", (p) => p.perTurn.toLocaleString(lang)], ["paceShare", (p) => (p.share === null ? "…" : `${p.share} %`)], ["paceTaken", (p) => p.taken.toLocaleString(lang)]] as ["paceSecs" | "paceTurns" | "pacePerTurn" | "paceShare" | "paceTaken", (p: Pace) => string][]).map(([k, f]) => (
                      <tr key={k} className="border-t border-border text-right"><th scope="row" className="py-1.5 pr-2 text-left font-normal">{t(k)}</th>{[pace.all, pace.win, pace.loss].map((p, i) => <td key={i} className={cn("py-1.5 pl-2", i === 0 && "font-semibold")}>{p ? f(p) : "…"}</td>)}</tr>
                    ))}
                  </tbody>
                </table>
              </section>
            )}
            <FightSources fights={shown} classes={classes} />
            <div className="grid gap-4 md:grid-cols-2">
              <section className="space-y-2 rounded-xl border border-border bg-card p-4">
                <h3 className="text-sm font-semibold">{t("byMode")}</h3>
                <ul className="space-y-1.5">
                  {MODES.filter((m) => s.byMode[m].n).map((m) => (
                    <li key={m} className="flex justify-between text-sm">
                      <span>{m}</span>
                      <span className="tabular-nums text-muted-foreground">
                        {s.byMode[m].w}/{s.byMode[m].n} · <span className="font-semibold text-foreground">{rate(s.byMode[m])} %</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
              <section className="space-y-2 rounded-xl border border-border bg-card p-4">
                <h3 className="text-sm font-semibold">{t("byMyClass")}</h3>
                <ul className="space-y-1.5">{s.byMine.slice(0, 6).map(([c, tl]) => <Row key={c} slug={c} tally={tl} />)}</ul>
              </section>
              {s.byTeam.length > 0 && (
                <section className="space-y-2 rounded-xl border border-border bg-card p-4 md:col-span-2">
                  <h3 className="text-sm font-semibold">{t("byTeam")}</h3>
                  <ul className="grid gap-x-8 gap-y-2 md:grid-cols-2">
                    {s.byTeam.slice(0, 8).map(({ team, tally }) => (
                      <li key={team.join("+")} className="flex items-center justify-between gap-3 text-sm">
                        <span className="flex min-w-0 items-center gap-1.5">{team.map((c, k) => <Dot key={k} slug={c} />)}<span className="truncate">{team.map((c) => byClass.get(c)?.name ?? c).join(", ")}</span></span>
                        <span className="shrink-0 tabular-nums text-muted-foreground">{tally.w}/{tally.n} · <span className="font-semibold text-foreground">{rate(tally)} %</span></span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              <section className="space-y-2 rounded-xl border border-border bg-card p-4">
                <h3 className="text-sm font-semibold">{t("strengths")}</h3>
                <ul className="space-y-1.5">{s.strengths.length ? s.strengths.map(([c, tl]) => <Row key={c} slug={c} tally={tl} />) : <li className="text-sm text-muted-foreground">{t("needMore")}</li>}</ul>
              </section>
              <section className="space-y-2 rounded-xl border border-border bg-card p-4">
                <h3 className="text-sm font-semibold">{t("toWork")}</h3>
                <ul className="space-y-1.5">{s.toWorkOn.length ? s.toWorkOn.map(([c, tl]) => <Row key={c} slug={c} tally={tl} />) : <li className="text-sm text-muted-foreground">{t("needMore")}</li>}</ul>
              </section>
            </div>
            <section className="space-y-2">
              <SectionTitle>{t("history")}</SectionTitle>
              <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
                {shown.slice(0, 50).map((f) => (f.id === editing ? (
                  <li key={f.id}>
                    <FightEdit fight={f} others={fights.filter((x) => x.id !== f.id)} classes={classes} builds={builds} onCancel={() => setEditing("")} onSave={(next) => {
                      update((cur) => cur.map((x) => (x.id === f.id ? corrected(x, next, Date.now()) : x)).sort((a, b) => b.at.localeCompare(a.at)));
                      setEditing("");
                      toast(t("fightSaved"), { label: t("undo"), run: () => update((cur) => cur.map((x) => (x.id === f.id ? { ...f, edited: new Date().toISOString() } : x)).sort((a, b) => b.at.localeCompare(a.at))) });
                    }} />
                  </li>
                ) : (
                  <li key={f.id} className="flex items-center gap-3 p-3 text-sm">
                    <span className={cn("grid size-7 shrink-0 place-items-center rounded text-xs font-bold", f.win ? "bg-brand text-on-brand" : "bg-muted text-muted-foreground")}>{f.win ? t("winsShort") : t("lossesShort")}</span>
                    <div className="min-w-0 flex-1">
                      <p className="flex min-w-0 flex-wrap items-center gap-1.5">
                        <span className="font-medium">{f.mode}</span>
                        <Dot slug={f.mine} />
                        {f.ally?.filter(Boolean).map((a, k) => <Dot key={k} slug={a} />)}
                        <span className="text-muted-foreground">{t("versus")}</span>
                        {f.opp.filter(Boolean).length ? f.opp.filter(Boolean).map((o, k) => <Dot key={k} slug={o} />) : <span>?</span>}
                        {f.oppName ? <span className="truncate text-muted-foreground">({f.oppName})</span> : null}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(f.at).toLocaleString(lang === "en" ? "en-GB" : "fr-FR", { dateStyle: "short", timeStyle: "short" })}
                        {f.facts?.turns ? ` · ${t("factTurns", { n: f.facts.turns })}` : ""}
                        {f.facts?.secs ? ` · ${clockText(f.facts.secs)}` : ""}
                        {f.facts?.dealt?.[0] != null ? ` · ${t("factDealt", { n: f.facts.dealt[0] })}` : ""}
                        {f.rating ? ` · ${f.rating}` : ""}
                        {f.note ? ` · ${f.note}` : ""}
                      </p>
                    </div>
                    <button type="button" aria-label={t("fightEdit")} title={t("fightEdit")} onClick={() => setEditing(f.id)} className="-mr-2 grid size-10 place-items-center rounded-lg text-muted-foreground hover:bg-info/10 hover:text-info">
                      <Pencil className="size-4" aria-hidden />
                    </button>
                    <button type="button" aria-label={t("delete")} title={t("delete")} onClick={() => drop(f)} className="grid size-10 place-items-center rounded-lg text-muted-foreground hover:bg-danger/10 hover:text-danger">
                      <Trash2 className="size-4" aria-hidden />
                    </button>
                  </li>
                )))}
              </ul>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
