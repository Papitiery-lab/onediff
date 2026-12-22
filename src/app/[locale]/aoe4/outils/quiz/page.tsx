import { Suspense } from "react";
import { connection } from "next/server";
import { getLocale, getTranslations } from "next-intl/server";
import { useTranslations } from "next-intl";
import { pageTitle } from "@/i18n/page-title";
import { currentUser } from "@/core/account/current";
import { getDb, hasDatabase } from "@/core/db";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import { DATA_CIVS } from "@/games/aoe4/data/civs";
import { QuizGameLazy } from "@/games/aoe4/components/quiz-game-lazy";
import type { QuizLabels } from "@/games/aoe4/components/quiz-game";
import { quizDay } from "@/games/aoe4/quiz/generate";
import { getQuizQuestions } from "@/games/aoe4/quiz/questions";
import { dailyRanking, myDaily } from "@/games/aoe4/quiz/store";

export const generateMetadata = pageTitle("quiz", { path: "/aoe4/outils/quiz" });

const LABELS = [
  "daily", "dailyText", "dailyPlayed", "start", "practice", "practiceText", "level", "levelAll", "level1", "level2", "level3", "civ", "civAll", "go",
  "question", "next", "finish", "right", "wrong", "timeout", "score", "time", "coins", "signIn", "already", "again", "back", "mistakes", "error",
] as const;

const clock = (ms: number) => {
  const s = Math.round(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

/** The game itself: labels and civs from the server, the rest in the browser. */
async function Game() {
  const lang = (await getLocale()) === "en" ? "en" : "fr";
  const t = await getTranslations("Aoe4Quiz");
  const labels = Object.fromEntries(LABELS.map((k) => [k, t.raw(k) as string])) as QuizLabels;
  const civs = Object.keys(DATA_CIVS)
    .map((key) => ({ key, label: civLabel(DATA_CIVS[key], lang) }))
    .sort((a, b) => a.label.localeCompare(b.label, lang));
  return <QuizGameLazy civs={civs} labels={labels} />;
}

/** How many questions the game data gives today (they follow each patch). */
async function Count() {
  const lang = (await getLocale()) === "en" ? "en" : "fr";
  const t = await getTranslations("Aoe4Quiz");
  const n = (await getQuizQuestions(lang).catch(() => [])).length;
  return n ? <p className="text-sm text-muted-foreground">{t("count", { n })}</p> : null;
}

/** The day's ranking, read at each visit (signed-in players only). */
async function Ranking() {
  await connection();
  const t = await getTranslations("Aoe4Quiz");
  const day = quizDay();
  const db = hasDatabase() ? await getDb() : null;
  const [rows, me] = await Promise.all([
    db ? dailyRanking(db, day).catch(() => []) : [],
    currentUser().then((c) => (c ? myDaily(c.db, c.user.id, day).catch(() => null) : null)),
  ]);
  return (
    <section className="space-y-3 rounded-xl border border-border bg-card p-5" aria-labelledby="quiz-ranking">
      <h2 id="quiz-ranking" className="text-lg font-semibold">{t("ranking")}</h2>
      {rows.length ? (
        <ol className="divide-y divide-border text-sm">
          {rows.map((r, i) => (
            <li key={r.userId} className="flex items-center gap-3 py-2">
              <span className="w-6 text-right tabular-nums text-muted-foreground">{i + 1}</span>
              <span className="min-w-0 flex-1 truncate font-medium">{r.name}</span>
              <span className="tabular-nums">{r.score}/10</span>
              <span className="w-12 text-right tabular-nums text-muted-foreground">{clock(r.ms)}</span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-sm text-muted-foreground">{t("rankingEmpty")}</p>
      )}
      {me ? <p className="text-sm">{t("myRank", { rank: me.rank, score: me.score })}</p> : null}
    </section>
  );
}

/** The quiz (Martin, 22/12): reached from the Tools page only, no menu entry. */
export default function QuizPage() {
  const t = useTranslations("Aoe4Quiz");
  return (
    <section className="space-y-5">
      <h1 className="text-4xl font-semibold tracking-tight">{t("title")}</h1>
      <p className="max-w-2xl text-muted-foreground">{t("lead")}</p>
      <Suspense fallback={<div className="h-72 animate-pulse rounded-xl bg-muted/30" aria-hidden />}>
        <Game />
      </Suspense>
      <Suspense fallback={<div className="h-40 animate-pulse rounded-xl bg-muted/30" aria-hidden />}>
        <Ranking />
      </Suspense>
      <Suspense fallback={null}>
        <Count />
      </Suspense>
    </section>
  );
}
