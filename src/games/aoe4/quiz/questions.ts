import { cacheLife } from "next/cache";
import { getQuizFacts } from "./facts";
import { generateQuestions, type Lang } from "./generate";
import type { QuizQuestion } from "./types";

/** Every question in one language, generated once from the cached game data. */
export async function getQuizQuestions(lang: Lang): Promise<QuizQuestion[]> {
  "use cache: remote";
  cacheLife("days");
  return generateQuestions(await getQuizFacts(), lang);
}
