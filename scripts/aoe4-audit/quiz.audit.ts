import { it, vi } from "vitest";
vi.mock("next/cache", () => ({ cacheLife: () => {} }));
import { loadQuizFacts } from "@/games/aoe4/quiz/facts";
import { generateQuestions, dailyQuestions, quizDay } from "@/games/aoe4/quiz/generate";
import { writeFileSync } from "node:fs";
it("dump", async () => {
  const f = await loadQuizFacts();
  writeFileSync("/tmp/quizfacts.json", JSON.stringify(f));
  for (const lang of ["fr", "en"] as const) {
    const qs = generateQuestions(f, lang);
    writeFileSync(`/tmp/quiz-${lang}.json`, JSON.stringify(qs, null, 1));
    const by: Record<string, number> = {};
    for (const q of qs) by[q.level] = (by[q.level] ?? 0) + 1;
    console.log(lang, qs.length, by, JSON.stringify(f).length);
    console.log(dailyQuestions(qs, quizDay()).map((q) => `${q.level} ${q.question} -> ${q.answers.join(" | ")} [${q.correct}]`).join("\n"));
  }
}, 60000);
