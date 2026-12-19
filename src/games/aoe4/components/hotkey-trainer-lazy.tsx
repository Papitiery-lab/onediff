"use client";

import dynamic from "next/dynamic";

/** The trainer reads this browser's saved keys: it is drawn in the browser only, with a quiet placeholder meanwhile. */
export const HotkeyTrainerLazy = dynamic(() => import("./hotkey-trainer").then((m) => m.HotkeyTrainer), {
  ssr: false,
  loading: () => <div className="h-72 animate-pulse rounded-xl bg-muted/30" aria-hidden />,
});
