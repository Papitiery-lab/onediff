"use client";

import { useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { isNew } from "@/core/site/is-new";

const subscribe = () => () => {};
/** Today at hydration: null on the server and during hydration (no tag, no mismatch), then the real time. */
export function useNow(): number | null {
  return useSyncExternalStore(subscribe, () => Math.floor(Date.now() / 3_600_000) * 3_600_000, () => null);
}

/**
 * The "New" tag, for two weeks after `since`. `dot`: only a 6 px dot with an aria-label (phones, main tabs).
 * `word`: the word, on desktop menus and cards; on phones it turns into the dot.
 */
export function NewTag({ since, mode = "word", className }: { since?: string; mode?: "word" | "dot" | "card"; className?: string }) {
  const t = useTranslations("Nav");
  const now = useNow();
  if (now === null || !isNew(since, now)) return null;
  const dot = <span role="img" aria-label={t("new")} className={cn("inline-block size-1.5 shrink-0 rounded-full bg-pink", className)} />;
  if (mode === "dot") return dot;
  // Cards: the word on every screen.
  if (mode === "card") return <span className={cn("ml-2 inline-block shrink-0 rounded-full bg-pink/15 px-2 py-px align-middle text-[11px] leading-4 font-bold text-pink-text", className)}>{t("new")}</span>;
  return (
    <>
      <span className={cn("ml-1.5 hidden shrink-0 rounded-full bg-pink/15 px-1.5 py-px text-[11px] leading-4 font-bold text-pink-text sm:inline-block", className)}>{t("new")}</span>
      <span className="ml-1.5 inline-flex sm:hidden">{dot}</span>
    </>
  );
}
