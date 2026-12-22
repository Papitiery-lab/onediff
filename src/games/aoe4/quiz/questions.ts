import { loadQuizFacts } from "./facts";
import { generateQuestions, type Lang } from "./generate";
import type { QuizQuestion } from "./types";

/**
 * Every question in one language, kept in this server's memory for a day. Not in "use cache": the list weighs
 * ~600 KB per language, the in-memory cache (24 MB, shared with game summaries) evicted it and every call rebuilt
 * it from 6 MB of game data, which overloaded the server on 22/12. One build at a time, whoever asks.
 */
const DAY = 24 * 3600_000;
let facts: { at: number; value: ReturnType<typeof loadQuizFacts> } | null = null;
const questions = new Map<Lang, { at: number; value: Promise<QuizQuestion[]> }>();

function factsOnce() {
  if (!facts || Date.now() - facts.at > DAY) {
    const value = loadQuizFacts();
    facts = { at: Date.now(), value };
    // A failed download is retried at the next call, not kept for a day.
    value.catch(() => {
      if (facts?.value === value) facts = null;
    });
  }
  return facts.value;
}

export function getQuizQuestions(lang: Lang): Promise<QuizQuestion[]> {
  const hit = questions.get(lang);
  if (hit && Date.now() - hit.at < DAY) return hit.value;
  const value = factsOnce().then((f) => generateQuestions(f, lang));
  questions.set(lang, { at: Date.now(), value });
  value.catch(() => {
    if (questions.get(lang)?.value === value) questions.delete(lang);
  });
  return value;
}
