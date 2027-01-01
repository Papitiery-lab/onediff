"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Percent, Square, Swords } from "lucide-react";
import { cn } from "@/lib/utils";
import { className as classLabel, type Catalog } from "../catalog-lite";
import { byClass, rateOf, shuffled, teamsOf, type Score } from "../poutch/odds";
import type { OddsAnswer, OddsQuestion } from "../poutch/odds.worker";
import { heroOf, type AnyBuild, type Fighter, type Setup } from "../poutch/setup";
import { rivalsOf } from "../rivals";
import { GLASS } from "./full-screen";

/** Time to think for a turn. Short, so that a round of every duo takes a few minutes; the same for both sides. */
const MS = 100;
/** Fights in a round, at least: under that, the number means little. */
const ROUND = 60;
/** Classes shown before the whole list. */
const FIRST = 6;

/** How often the team of the visitor wins against those of the tournaments: the computer plays both sides, several fights at once, and the number sharpens as they end. */
export function OddsPanel({ setup, cat, builds, onMeet }: { setup: Setup; cat: Catalog; builds: ReadonlyMap<string, AnyBuild>; /** Trains against this class. */ onMeet: (foes: Fighter[]) => void }) {
  const t = useTranslations("Dofus");
  const lang = useLocale() as "fr" | "en";
  const size = setup.seats.length / 2;
  const team = setup.seats.filter((_, i) => i % 2 === 0);
  const [scores, setScores] = useState<Score[]>([]);
  const [goal, setGoal] = useState(0);
  const [running, setRunning] = useState(false);
  const [failed, setFailed] = useState(false);
  const [all, setAll] = useState(false);
  const pool = useRef<Worker[]>([]);
  const stop = () => { pool.current.forEach((w) => w.terminate()); pool.current = []; setRunning(false); };
  useEffect(() => () => { pool.current.forEach((w) => w.terminate()); pool.current = []; }, []);

  /** Without a gear the number only says that one is missing. */
  const bare = team.filter((f) => !builds.get(f.buildId)).map((f) => { const c = cat.classBySlug.get(f.cls); return c ? classLabel(c, lang) : f.cls; });
  const classes = cat.classes.map((c) => c.s);
  /** A gear of the computer for each, drawn from the number of the fight. */
  const dressed = (foes: string[], n: number): Fighter[] => foes.map((cls, k) => { const l = rivalsOf(cls); return { cls, buildId: l[(n + k) % Math.max(1, l.length)]?.id ?? "" }; });
  const start = () => {
    const teams = shuffled(teamsOf(size, classes), size);
    const round = teams.length * Math.ceil(ROUND / teams.length);
    const upTo = (Math.floor(scores.length / round) + 1) * round;
    const mine = team.map((f) => heroOf(f, builds, cat));
    let next = scores.length;
    setGoal(upTo); setFailed(false); setRunning(true);
    const give = (w: Worker) => {
      if (next >= upTo) { w.terminate(); pool.current = pool.current.filter((x) => x !== w); if (!pool.current.length) setRunning(false); return; }
      const n = next++;
      const foes = teams[n % teams.length];
      const theirs = dressed(foes, Math.floor(n / teams.length)).map((f) => heroOf(f, builds, cat, false));
      w.onmessage = ({ data }: MessageEvent<OddsAnswer>) => { if (data.id !== n || !pool.current.includes(w)) return; setScores((l) => [...l, { team: foes, won: data.won }]); give(w); };
      w.postMessage({ id: n, bout: { heroes: mine.flatMap((h, k) => [h, theirs[k]]), arena: n, seed: 7919 * (n + 1), ms: MS } } satisfies OddsQuestion);
    };
    // One core is left to the page.
    const many = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1));
    try {
      pool.current = Array.from({ length: many }, () => {
        const w = new Worker(new URL("../poutch/odds.worker.ts", import.meta.url), { type: "module" });
        w.onerror = () => { if (!pool.current.includes(w)) return; stop(); setFailed(true); };
        return w;
      });
      [...pool.current].forEach(give);
    } catch { stop(); setFailed(true); }
  };

  const { pct, off } = rateOf(scores);
  const rows = byClass(scores);
  const shown = all ? rows : rows.slice(0, FIRST);
  const meet = (cls: string) => {
    const l = scores.filter((x) => x.team.includes(cls));
    const foes = (l.find((x) => !x.won) ?? l[0]).team;
    stop();
    onMeet(dressed(foes, 0));
  };
  return (
    <section aria-label={t("oddsTitle")} className={cn(GLASS, "space-y-3 bg-[#160d12] p-3")}>
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1 basis-52">
          <h3 className="flex items-center gap-2 font-bold"><Percent className="size-5 shrink-0 text-info-text" aria-hidden />{t("oddsTitle")}</h3>
          <p className="text-sm leading-snug text-foreground/80">{t(`oddsText_${size as 1 | 2 | 3}`)}</p>
        </div>
        {running ? <button type="button" onClick={stop} className="flex h-11 items-center justify-center gap-2 rounded-lg border border-white/25 px-4 text-sm font-semibold hover:border-white/50 max-sm:w-full"><Square className="size-4" aria-hidden />{t("oddsStop")}</button>
          : <button type="button" onClick={start} className="h-11 rounded-lg border-2 border-brand px-4 text-sm font-bold hover:bg-brand/15 max-sm:w-full">{t(!scores.length ? "oddsStart" : scores.length < goal ? "oddsGoOn" : "oddsMore")}</button>}
      </div>
      {bare.length > 0 && <p className="rounded-lg bg-mustard/15 px-3 py-2 text-sm">{t("oddsBare", { names: bare.join(", ") })}</p>}
      {failed && <p role="alert" className="text-sm">{t("oddsFailed")}</p>}
      {(running || scores.length > 0) && (
        <>
          <div className="space-y-1.5">
            <p className="flex flex-wrap items-baseline gap-x-3">
              {scores.length > 0 && <b className="text-4xl leading-none font-extrabold tabular-nums">{pct} %</b>}
              <span className="text-sm text-foreground/80">{!scores.length ? t("oddsFirst") : t("oddsWon", { off, n: scores.length })}</span>
            </p>
            <div role="progressbar" aria-label={t("oddsTitle")} aria-valuemin={0} aria-valuemax={goal} aria-valuenow={scores.length} className="h-2 overflow-hidden rounded-full bg-white/15"><span className="block h-full rounded-full bg-info transition-[width]" style={{ width: `${(100 * scores.length) / Math.max(1, goal)}%` }} /></div>
            {running && <p className="text-xs text-muted-foreground">{t("oddsBusy", { n: scores.length, goal })}</p>}
          </div>
          {scores.length >= 10 && (
            <div className="space-y-2">
              <h4 className="text-sm font-semibold">{t("oddsHard")}</h4>
              <ul className="grid gap-1.5 sm:grid-cols-2">
                {shown.map((r) => {
                  const c = cat.classBySlug.get(r.cls);
                  const name = c ? classLabel(c, lang) : r.cls;
                  return (
                    <li key={r.cls}>
                      <button type="button" onClick={() => meet(r.cls)} aria-label={`${name}, ${r.pct} %, ${t("oddsMeet")}`} className="flex min-h-12 w-full items-center gap-2 rounded-lg border border-white/15 px-2 text-left hover:border-white/50">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={c?.img} alt="" width={32} height={32} className="size-8 shrink-0 object-contain" />
                        <span className="min-w-0 flex-1">
                          <span className="flex items-baseline justify-between gap-2 text-sm leading-5"><b className="truncate">{name}</b><span className="shrink-0 text-xs text-muted-foreground tabular-nums">{t("oddsFights", { n: r.n })}</span></span>
                          <span className="mt-0.5 block h-1.5 overflow-hidden rounded-full bg-danger/50"><span className="block h-full bg-info" style={{ width: `${r.pct}%` }} /></span>
                        </span>
                        <b className="w-12 shrink-0 text-right tabular-nums">{r.pct} %</b>
                        <Swords className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                      </button>
                    </li>
                  );
                })}
              </ul>
              {rows.length > FIRST && <button type="button" onClick={() => setAll(!all)} aria-expanded={all} className="min-h-11 text-sm underline underline-offset-2">{t(all ? "oddsFewer" : "oddsAll", { n: rows.length })}</button>}
            </div>
          )}
          <p className="text-xs leading-snug text-muted-foreground">{t("oddsNote")}</p>
        </>
      )}
    </section>
  );
}
