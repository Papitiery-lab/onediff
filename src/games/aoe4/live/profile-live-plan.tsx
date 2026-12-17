"use client";

import { useEffect, useState } from "react";
import { Link } from "@/i18n/navigation";
import type { LiveView } from "./live";
import { LivePlan } from "./live-plan";
import { LIVE_TEXTS } from "./texts";

const EVERY_MS = 30_000;

/** On a player profile: as soon as the player is in a game, its game plan shows at the top. */
export function ProfileLivePlan({ id, lang }: { id: number; lang: "fr" | "en" }) {
  const t = LIVE_TEXTS[lang];
  const [view, setView] = useState<LiveView | null>(null);

  useEffect(() => {
    let stop = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const load = async () => {
      if (document.visibilityState === "visible") {
        try {
          const res = await fetch(`/api/aoe4/partie-en-cours?ids=${id}&scout=0`, { cache: "no-store" });
          if (res.ok && !stop) setView((await res.json()) as LiveView);
        } catch {
          // aoe4world is down: try again later.
        }
      }
      if (!stop) timer = setTimeout(load, EVERY_MS);
    };
    load();
    return () => {
      stop = true;
      clearTimeout(timer);
    };
  }, [id]);

  if (view?.status !== "ongoing" || !view.game) return null;
  return (
    <section className="space-y-3 rounded-2xl border border-info/40 bg-info/5 p-4 sm:p-5">
      <header className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="inline-flex items-center gap-1.5 rounded bg-danger px-2 py-0.5 text-xs font-semibold uppercase text-white">
          <span className="size-2 animate-pulse rounded-full bg-white" aria-hidden />
          {t.live}
        </span>
        <span className="font-semibold">{view.game.map}</span>
        <Link href={`/aoe4/joueurs/${id}/partie-en-cours`} className="text-sm text-info-text hover:underline">
          {t.title} →
        </Link>
      </header>
      <LivePlan view={view} lang={lang} />
    </section>
  );
}
