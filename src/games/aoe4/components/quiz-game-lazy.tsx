"use client";

import dynamic from "next/dynamic";

/** The quiz reads this browser's saved mistakes and today's score: drawn in the browser only, with a quiet placeholder meanwhile. */
export const QuizGameLazy = dynamic(() => import("./quiz-game").then((m) => m.QuizGame), {
  ssr: false,
  loading: () => <div className="h-72 animate-pulse rounded-xl bg-muted/30" aria-hidden />,
});
