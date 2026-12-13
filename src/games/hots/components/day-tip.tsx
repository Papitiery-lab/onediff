"use client";

import { useSyncExternalStore } from "react";

const noSubscription = () => () => {};

export type DayTipItem = { t: string; v: { id: string; channel: string }[] };

/** Tip of the day: picked in the browser from the date (the page itself stays cached), the same one all day long. */
export function DayTip({ tips, title, note }: { tips: DayTipItem[]; title: string; note: string }) {
  // null on the server and while hydrating, then the day's index: no state set inside an effect.
  const i = useSyncExternalStore(noSubscription, () => Math.floor(Date.now() / 86_400_000) % tips.length, () => null);
  const tip = i === null ? null : tips[i];
  return (
    <section className="min-h-36 rounded-xl border border-info/50 bg-info-surface p-5">
      <p className="text-xs font-semibold tracking-wide text-info-text uppercase">{title}</p>
      {tip && (
        <>
          <p className="mt-1.5 text-lg leading-snug font-semibold">{tip.t}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {note}{" "}
            {tip.v.map((v) => (
              <a key={v.id} href={`https://www.youtube.com/watch?v=${v.id}`} target="_blank" rel="noopener" className="mr-2 font-medium whitespace-nowrap text-info-text hover:underline">
                ▶ {v.channel}
              </a>
            ))}
          </p>
        </>
      )}
    </section>
  );
}
