"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { CalendarDays, Check, Dumbbell, Timer, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { ScrollRow } from "@/components/common/scroll-row";
import { answerDaily, drawPractice, finishDaily, startDaily } from "@/app/[locale]/aoe4/outils/quiz/actions";
import { quizDay } from "@/games/aoe4/quiz/generate";
import type { QuizCard } from "@/games/aoe4/quiz/types";

/**
 * The AoE IV quiz (Martin, 22/12): series of 10 timed questions with 4 answers. Practice series by level and civ,
 * where earlier mistakes come back; and the day's quiz, the same for everyone, checked by the server for the ranking.
 */
const SECONDS = 20;
const MISTAKES_STORE = "1diff.aoe4.quiz.erreurs";
const DAY_STORE = "1diff.aoe4.quiz.jour";

export type QuizLabels = Record<
  | "daily" | "dailyText" | "dailyPlayed" | "start" | "practice" | "practiceText" | "level" | "levelAll" | "level1" | "level2" | "level3"
  | "civ" | "civAll" | "go" | "question" | "next" | "finish" | "right" | "wrong" | "timeout" | "score" | "time" | "coins"
  | "signIn" | "already" | "again" | "back" | "mistakes" | "error",
  string
>;

type Played = { card: QuizCard; choice: number; correct: number; explain: string };
type Run = { mode: "daily" | "practice"; day?: string; cards: (QuizCard & { correct?: number; explain?: string })[]; index: number; played: Played[]; startedAt: number; questionAt: number };
type Result = { score: number; total: number; ms: number; coins: number | null; signedIn: boolean | null; already: boolean };

const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ""));
const clock = (ms: number) => {
  const s = Math.round(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

function readMistakes(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(MISTAKES_STORE) ?? "[]");
    return Array.isArray(v) ? v.map(String) : [];
  } catch {
    return [];
  }
}
function saveMistakes(ids: string[]) {
  try {
    localStorage.setItem(MISTAKES_STORE, JSON.stringify(ids.slice(0, 50)));
  } catch {
    // Private mode: mistakes hold for this visit only.
  }
}
function readDay(): { day: string; score: number } | null {
  try {
    return JSON.parse(localStorage.getItem(DAY_STORE) ?? "null");
  } catch {
    return null;
  }
}

export function QuizGame({ civs, labels }: { civs: { key: string; slug: string; label: string }[]; labels: QuizLabels }) {
  const [level, setLevel] = useState(0);
  const [civ, setCiv] = useState("");
  const [run, setRun] = useState<Run | null>(null);
  const [answer, setAnswer] = useState<Played | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState(false);
  const [pending, start] = useTransition();
  const [now, setNow] = useState(() => Date.now());
  const [dayDone, setDayDone] = useState(() => {
    const d = readDay();
    return d && d.day === quizDay() ? d.score : null;
  });
  const [mistakeCount, setMistakeCount] = useState(() => readMistakes().length);
  const topRef = useRef<HTMLDivElement>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);

  const card = run && !result ? run.cards[run.index] : null;
  const left = card && !answer ? Math.max(0, SECONDS - (now - run!.questionAt) / 1000) : SECONDS;

  // The countdown: a tick every 200 ms while a question waits for its answer.
  useEffect(() => {
    if (!card || answer) return;
    const id = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(id);
  }, [card, answer]);

  const choose = (choice: number) => {
    if (!run || !card || answer || pending) return;
    start(async () => {
      let correct = card.correct;
      let explain = card.explain ?? "";
      if (run.mode === "daily") {
        const r = await answerDaily(run.day!, run.index).catch(() => null);
        if (!r) return setError(true);
        correct = r.correct;
        explain = r.explain;
      }
      const played = { card, choice, correct: correct!, explain };
      setAnswer(played);
      setRun({ ...run, played: [...run.played, played] });
    });
  };

  // On a phone the explanation and the next button sit below the fold: bring them up once answered, then the question back.
  useEffect(() => {
    (answer ? feedbackRef : topRef).current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [answer, run?.index]);

  // Time is up: counted as a wrong answer.
  useEffect(() => {
    if (card && !answer && left <= 0) choose(-1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left <= 0]);

  const next = () => {
    if (!run) return;
    setAnswer(null);
    if (run.index + 1 < run.cards.length) {
      const t = Date.now();
      setNow(t);
      setRun({ ...run, index: run.index + 1, questionAt: t });
      return;
    }
    const ms = Date.now() - run.startedAt;
    const score = run.played.filter((p) => p.choice === p.correct).length;
    // Mistakes come back in the next practice series; a right answer takes one off the list.
    const wrongIds = run.played.filter((p) => p.choice !== p.correct).map((p) => p.card.id);
    const rightIds = new Set(run.played.filter((p) => p.choice === p.correct).map((p) => p.card.id));
    const list = [...new Set([...wrongIds, ...readMistakes().filter((id) => !rightIds.has(id))])];
    saveMistakes(list);
    setMistakeCount(list.length);
    if (run.mode === "practice") return setResult({ score, total: run.cards.length, ms, coins: null, signedIn: null, already: false });
    start(async () => {
      const r = await finishDaily(run.day!, run.played.map((p) => p.choice), ms).catch(() => null);
      try {
        localStorage.setItem(DAY_STORE, JSON.stringify({ day: run.day, score: r?.score ?? score }));
      } catch {}
      setDayDone(r?.score ?? score);
      setResult({ score: r?.score ?? score, total: run.cards.length, ms, coins: r?.coins ?? null, signedIn: r?.signedIn ?? null, already: !!r?.already });
    });
  };

  const begin = (mode: Run["mode"]) =>
    start(async () => {
      setError(false);
      const t = Date.now();
      try {
        if (mode === "daily") {
          const d = await startDaily();
          setRun({ mode, day: d.day, cards: d.cards, index: 0, played: [], startedAt: t, questionAt: t });
        } else {
          const cards = await drawPractice(level, civ, readMistakes());
          if (!cards.length) return setError(true);
          setRun({ mode, cards, index: 0, played: [], startedAt: t, questionAt: t });
        }
        setNow(Date.now());
        setResult(null);
        setAnswer(null);
        topRef.current?.scrollIntoView({ block: "nearest" });
      } catch {
        setError(true);
      }
    });

  const quit = () => {
    setRun(null);
    setResult(null);
    setAnswer(null);
  };

  if (result && run) {
    return (
      <div ref={topRef} className="space-y-4 rounded-xl border border-border bg-card p-5">
        <p className="text-sm text-muted-foreground">{run.mode === "daily" ? labels.daily : labels.practice}</p>
        <p className="text-5xl font-semibold tabular-nums">{fill(labels.score, { score: result.score, total: result.total })}</p>
        <p className="text-sm text-muted-foreground">{fill(labels.time, { time: clock(result.ms) })}</p>
        {result.coins ? <p className="font-medium text-success">{fill(labels.coins, { n: result.coins })}</p> : null}
        {run.mode === "daily" && result.signedIn === false ? <p className="text-sm">{labels.signIn}</p> : null}
        {run.mode === "daily" && result.already ? <p className="text-sm text-muted-foreground">{labels.already}</p> : null}
        {mistakeCount ? <p className="text-sm text-muted-foreground">{fill(labels.mistakes, { n: mistakeCount })}</p> : null}
        <ol className="space-y-2 text-sm">
          {run.played.map((p, i) => (
            <li key={p.card.id} className="flex gap-2">
              {p.choice === p.correct ? <Check className="mt-0.5 size-4 shrink-0 text-success" aria-label={labels.right} /> : <X className="mt-0.5 size-4 shrink-0 text-danger" aria-label={labels.wrong} />}
              <span>
                <span className="text-muted-foreground">{i + 1}. </span>
                {p.card.question} <strong className="font-medium">{p.card.answers[p.correct]}</strong>
              </span>
            </li>
          ))}
        </ol>
        <div className="flex flex-wrap gap-2">
          {run.mode === "practice" ? (
            <button type="button" onClick={() => begin("practice")} disabled={pending} className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-on-brand disabled:opacity-60">
              {labels.again}
            </button>
          ) : null}
          <button type="button" onClick={quit} className="rounded-lg border border-border px-4 py-2 text-sm font-medium">
            {labels.back}
          </button>
        </div>
      </div>
    );
  }

  if (run && card) {
    const total = run.cards.length;
    const late = left <= 5;
    return (
      <div ref={topRef} className="scroll-mt-20 space-y-4 rounded-xl border border-border bg-card p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3 text-sm text-muted-foreground">
          <span>{fill(labels.question, { n: run.index + 1, total })}</span>
          <span className={cn("inline-flex items-center gap-1 tabular-nums", late && !answer && "text-danger")}>
            <Timer className="size-4" aria-hidden />
            {Math.ceil(left)} s
          </span>
        </div>
        <div className="h-1 overflow-hidden rounded-full bg-muted" aria-hidden>
          <div className={cn("h-full transition-[width] duration-200 ease-linear", late ? "bg-danger" : "bg-brand")} style={{ width: `${(left / SECONDS) * 100}%` }} />
        </div>
        <div className="flex items-start gap-3">
          {card.icon ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={card.icon} alt="" width={48} height={48} className="size-12 shrink-0 rounded-lg bg-muted" />
          ) : null}
          <h2 className="text-lg font-semibold leading-snug text-balance">{card.question}</h2>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {card.answers.map((a, i) => {
            const isRight = answer && i === answer.correct;
            const isWrongPick = answer && i === answer.choice && answer.choice !== answer.correct;
            return (
              <button
                key={i}
                type="button"
                onClick={() => choose(i)}
                disabled={!!answer || pending}
                className={cn(
                  "min-h-12 rounded-lg border px-3 py-2 text-left text-sm font-medium transition-colors",
                  !answer && "border-border hover:border-info hover:bg-muted/50",
                  isRight && "border-success bg-success/12",
                  isWrongPick && "border-danger bg-danger/12",
                  answer && !isRight && !isWrongPick && "border-border opacity-60",
                )}
              >
                {a}
              </button>
            );
          })}
        </div>
        {answer ? (
          <div ref={feedbackRef} className="scroll-mb-24 space-y-3" aria-live="polite">
            <p className={cn("text-sm font-medium", answer.choice === answer.correct ? "text-success" : "text-danger")}>
              {answer.choice === answer.correct ? labels.right : answer.choice < 0 ? labels.timeout : labels.wrong}
            </p>
            <p className="text-sm text-muted-foreground">{answer.explain}</p>
            <button type="button" onClick={next} disabled={pending} className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-on-brand disabled:opacity-60">
              {run.index + 1 < total ? labels.next : labels.finish}
            </button>
          </div>
        ) : null}
        {error ? <p className="text-sm text-danger">{labels.error}</p> : null}
      </div>
    );
  }

  return (
    <div ref={topRef} className="grid gap-4">
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-xl bg-mustard/12 text-mustard-text">
            <CalendarDays className="size-5" aria-hidden />
          </span>
          <h2 className="text-lg font-semibold">{labels.daily}</h2>
        </div>
        <p className="flex-1 text-sm text-muted-foreground">{labels.dailyText}</p>
        {dayDone !== null ? <p className="text-sm font-medium">{fill(labels.dailyPlayed, { score: dayDone })}</p> : null}
        <button type="button" onClick={() => begin("daily")} disabled={pending} className="self-start rounded-lg bg-brand px-4 py-2 text-sm font-medium text-on-brand disabled:opacity-60">
          {labels.start}
        </button>
      </div>
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-xl bg-teal/12 text-teal-text">
            <Dumbbell className="size-5" aria-hidden />
          </span>
          <h2 className="text-lg font-semibold">{labels.practice}</h2>
        </div>
        <p className="text-sm text-muted-foreground">{labels.practiceText}</p>
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">{labels.level}</legend>
          <div className="flex flex-wrap gap-2">
            {[0, 1, 2, 3].map((lv) => (
              <button
                key={lv}
                type="button"
                aria-pressed={level === lv}
                onClick={() => setLevel(lv)}
                className={cn("rounded-full border px-3 py-1.5 text-sm", level === lv ? "border-brand bg-brand/12 font-medium text-brand-text" : "border-border text-muted-foreground hover:text-foreground")}
              >
                {[labels.levelAll, labels.level1, labels.level2, labels.level3][lv]}
              </button>
            ))}
          </div>
        </fieldset>
        <div className="space-y-2">
          <p className="text-sm font-medium" id="quiz-civ">{labels.civ}</p>
          {/* Flags like everywhere else on the site (Martin, 22/12): a row that scrolls on phones, a grid from sm up. */}
          <ScrollRow aria-labelledby="quiz-civ" className="-mx-5 flex gap-1 px-5 pb-1 sm:flex-wrap">
            {[{ key: "", slug: "", label: labels.civAll }, ...civs].map((c) => (
              <button
                key={c.key || "all"}
                type="button"
                aria-pressed={civ === c.key}
                onClick={() => setCiv(c.key)}
                className={cn(
                  "group flex w-[4.75rem] shrink-0 flex-col items-center gap-1 rounded-xl border p-1.5 text-center transition-[border-color,background-color] duration-150",
                  civ === c.key ? "border-info bg-info/15 text-foreground" : "border-transparent text-muted-foreground hover:border-border hover:bg-muted/60 hover:text-foreground",
                )}
              >
                {c.slug ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={`/aoe4/flags/${c.slug}.png`} alt="" width={104} height={56} loading="lazy" className="h-7 w-auto rounded-[3px] shadow-sm" />
                ) : (
                  <span className="grid h-7 place-items-center text-xs font-semibold" aria-hidden>★</span>
                )}
                <span className="w-full truncate text-xs leading-tight">{c.label}</span>
              </button>
            ))}
          </ScrollRow>
        </div>
        {mistakeCount ? <p className="text-xs text-muted-foreground">{fill(labels.mistakes, { n: mistakeCount })}</p> : null}
        <button type="button" onClick={() => begin("practice")} disabled={pending} className="self-start rounded-lg bg-brand px-4 py-2 text-sm font-medium text-on-brand disabled:opacity-60">
          {labels.go}
        </button>
      </div>
      {error ? <p className="text-sm text-danger">{labels.error}</p> : null}
    </div>
  );
}
