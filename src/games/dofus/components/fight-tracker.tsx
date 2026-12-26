"use client";

import { useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "@/components/common/toaster";
import { Sparkline } from "@/components/common/sparkline";
import { SectionTitle } from "@/components/common/section-title";
import { SegmentedButtons } from "./ui";
import { fightStats, MODES, OPPONENTS, rate, type Fight, type Mode, type Tally } from "../fights";
import { LAST_KEY, newId, useBuilds, useFights } from "./my-data";
import { read } from "@/games/pokemon/components/my-data";

export type ClassOption = { slug: string; name: string; img: string };
const FIELD = "h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground";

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
  const [filter, setFilter] = useState<"all" | Mode>("all");
  const byClass = useMemo(() => new Map(classes.map((c) => [c.slug, c])), [classes]);

  useEffect(() => {
    const last = read<{ mode?: Mode; mine?: string }>(LAST_KEY, {});
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (last.mode && MODES.includes(last.mode)) setMode(last.mode);
    if (last.mine) setMine(last.mine);
  }, []);

  const log = (win: boolean) => {
    const n = OPPONENTS[mode];
    const r = Number(rating);
    const fight: Fight = {
      id: newId(), at: new Date().toISOString(), mode, win, mine, opp: opp.slice(0, n), oppName: oppName.trim().slice(0, 40),
      ...(rating.trim() && Number.isFinite(r) && r > 0 ? { rating: Math.round(r) } : {}),
      ...(buildId ? { buildId } : {}),
      note: note.trim().slice(0, 300),
    };
    update((cur) => [fight, ...cur].slice(0, 500));
    try {
      localStorage.setItem(LAST_KEY, JSON.stringify({ mode, mine }));
    } catch {}
    setOpp(["", "", ""]);
    setOppName("");
    setNote("");
    toast(win ? t("fightWin") : t("fightLoss"));
  };

  const shown = filter === "all" ? fights : fights.filter((f) => f.mode === filter);
  const s = useMemo(() => fightStats(shown), [shown]);
  const nm = (slug: string) => byClass.get(slug)?.name ?? "?";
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
  const Row = ({ slug, tally }: { slug: string; tally: Tally }) => (
    <li className="flex items-center justify-between gap-3 text-sm">
      <Class slug={slug} />
      <span className="tabular-nums text-muted-foreground">
        {tally.w}/{tally.n} · <span className="font-semibold text-foreground">{rate(tally)} %</span>
      </span>
    </li>
  );
  const pick = (i: number, v: string) => setOpp((o) => o.map((x, k) => (k === i ? v : x)));
  const classSelect = (value: string, onChange: (v: string) => void, label: string) => (
    <select value={value} onChange={(e) => onChange(e.target.value)} aria-label={label} className={FIELD}>
      <option value="">{label}</option>
      {classes.map((c) => (
        <option key={c.slug} value={c.slug}>
          {c.name}
        </option>
      ))}
    </select>
  );

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
      <section className="space-y-3 self-start rounded-xl border border-border bg-card p-4" aria-label={t("addFight")}>
        <SectionTitle>{t("addFight")}</SectionTitle>
        <SegmentedButtons label={t("mode")} value={mode} onChange={setMode} items={MODES.map((m) => ({ id: m, label: m }))} />
        {classSelect(mine, setMine, t("myClass"))}
        <div className="space-y-2">
          {Array.from({ length: OPPONENTS[mode] }, (_, i) => (
            <div key={i}>{classSelect(opp[i] ?? "", (v) => pick(i, v), OPPONENTS[mode] === 1 ? t("oppClass") : t("oppClassN", { n: i + 1 }))}</div>
          ))}
        </div>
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
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={() => log(true)} className="btn-press h-12 bg-brand font-bold text-on-brand">
            {t("won")}
          </button>
          <button type="button" onClick={() => log(false)} className="h-12 rounded-lg border border-border font-bold hover:bg-muted">
            {t("lost")}
          </button>
        </div>
        <p className="text-xs text-muted-foreground">{t("trackerHelp")}</p>
      </section>

      <div className="min-w-0 space-y-6">
        <SegmentedButtons label={t("mode")} value={filter} onChange={setFilter} className="sm:w-auto" items={[{ id: "all" as const, label: t("allModes") }, ...MODES.map((m) => ({ id: m as "all" | Mode, label: m }))]} />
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
                <span key={i} className={cn("grid size-6 place-items-center rounded text-[11px] font-bold", w ? "bg-brand text-on-brand" : "bg-muted text-muted-foreground")}>
                  {w ? "V" : "D"}
                </span>
              ))}
            </section>
            {s.ratings.length >= 2 && (
              <section className="rounded-xl border border-border bg-card p-4">
                <h3 className="mb-2 text-sm font-semibold">{t("ratingCurve")}</h3>
                <Sparkline points={s.ratings.map((r) => ({ value: r.rating, average: r.rating }))} lowerIsBetter={false} label={t("ratingCurve")} />
              </section>
            )}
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
              <ul className="divide-y divide-border rounded-xl border border-border bg-card">
                {shown.slice(0, 50).map((f) => (
                  <li key={f.id} className="flex items-center gap-3 p-3 text-sm">
                    <span className={cn("grid size-7 shrink-0 place-items-center rounded text-xs font-bold", f.win ? "bg-brand text-on-brand" : "bg-muted text-muted-foreground")}>{f.win ? "V" : "D"}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate">
                        <span className="font-medium">{f.mode}</span> · {f.mine ? nm(f.mine) : "?"} <span className="text-muted-foreground">{t("versus")}</span> {f.opp.filter(Boolean).map(nm).join(", ") || "?"}
                        {f.oppName ? <span className="text-muted-foreground"> ({f.oppName})</span> : null}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {new Date(f.at).toLocaleString(lang === "en" ? "en-GB" : "fr-FR", { dateStyle: "short", timeStyle: "short" })}
                        {f.rating ? ` · ${f.rating}` : ""}
                        {f.note ? ` · ${f.note}` : ""}
                      </p>
                    </div>
                    <button type="button" aria-label={t("delete")} onClick={() => update((cur) => cur.filter((x) => x.id !== f.id))} className="grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-danger/10 hover:text-danger">
                      <Trash2 className="size-4" aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
