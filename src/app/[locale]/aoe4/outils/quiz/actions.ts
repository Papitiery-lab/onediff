"use server";

import { getLocale } from "next-intl/server";
import { currentUser } from "@/core/account/current";
import { DATA_CIVS } from "@/games/aoe4/data/civs";
import { dailyQuestions, practiceSeries, quizDay } from "@/games/aoe4/quiz/generate";
import { getQuizQuestions } from "@/games/aoe4/quiz/questions";
import { saveDaily } from "@/games/aoe4/quiz/store";
import type { QuizCard, QuizLevel, QuizQuestion } from "@/games/aoe4/quiz/types";

const lang = async () => ((await getLocale()) === "en" ? "en" : "fr");
const isDay = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d);
/** Today, or yesterday for a quiz started just before midnight. */
const recent = (day: string) => isDay(day) && (day === quizDay() || day === quizDay(new Date(Date.now() - 3 * 3600_000)));

async function daily(day: string): Promise<QuizQuestion[]> {
  return dailyQuestions(await getQuizQuestions(await lang()), day);
}

/** A practice series of 10 questions (answers included: nothing is at stake). */
export async function drawPractice(level: number, civ: string, mistakes: string[]): Promise<QuizQuestion[]> {
  const qs = await getQuizQuestions(await lang());
  const lv = ([0, 1, 2, 3].includes(level) ? level : 0) as QuizLevel | 0;
  return practiceSeries(qs, { level: lv, civ: civ in DATA_CIVS ? civ : null, mistakes: mistakes.slice(0, 50).map(String) });
}

/** The day's quiz, without the right answers: each one is checked by the server. */
export async function startDaily(): Promise<{ day: string; cards: QuizCard[] }> {
  const day = quizDay();
  const cards = (await daily(day)).map((q): QuizCard => ({ id: q.id, level: q.level, civs: q.civs, question: q.question, answers: q.answers, icon: q.icon }));
  return { day, cards };
}

export async function answerDaily(day: string, index: number): Promise<{ correct: number; explain: string } | null> {
  if (!recent(day)) return null;
  const q = (await daily(day))[index];
  return q ? { correct: q.correct, explain: q.explain } : null;
}

/** Ends the day's quiz: the score is counted again here from the choices, then saved for a signed-in player. */
export async function finishDaily(day: string, choices: number[], ms: number): Promise<{ score: number; coins: number | null; signedIn: boolean; already: boolean }> {
  const qs = recent(day) ? await daily(day) : [];
  const score = qs.reduce((s, q, i) => s + (choices[i] === q.correct ? 1 : 0), 0);
  const c = await currentUser();
  if (!c || !qs.length) return { score, coins: null, signedIn: !!c, already: false };
  const saved = await saveDaily(c.db, c.user.id, day, score, Math.min(Math.max(Number(ms) || 0, 0), 3600_000));
  return { score, coins: saved?.coins ?? null, signedIn: true, already: !saved };
}
