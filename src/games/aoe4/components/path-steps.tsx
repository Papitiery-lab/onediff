"use client";

import { useEffect, useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { TipList, type TipLabels } from "@/games/aoe4/components/tips-browser";
import type { TipView } from "@/games/aoe4/tips";
import { cn } from "@/lib/utils";

export type PathStepView = { key: string; title: string; goal: string; href: string; tips: TipView[] };
const KEY = "1diff.aoe4.parcours";

/** The steps of one path, each ticked as done on this device. */
export function PathSteps({ steps, tipLabels, labels }: { steps: PathStepView[]; tipLabels: TipLabels; labels: { done: string; markDone: string; progress: string; train: string } }) {
  const [done, setDone] = useState<string[]>([]);
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? "[]");
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one read of localStorage after hydration
      if (Array.isArray(saved)) setDone(saved.map(String));
    } catch {
      /* nothing saved */
    }
  }, []);
  const toggle = (key: string) => {
    const next = done.includes(key) ? done.filter((k) => k !== key) : [...done, key];
    setDone(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* private mode */
    }
  };
  const count = steps.filter((s) => done.includes(s.key)).length;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4 rounded-2xl border border-border bg-card px-4 py-3">
        <span className="font-mono text-2xl font-bold tabular-nums">{labels.progress.replace("{n}", String(count)).replace("{total}", String(steps.length))}</span>
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted" aria-hidden>
          <div className="h-full rounded-full bg-teal transition-[width]" style={{ width: `${(100 * count) / steps.length}%` }} />
        </div>
      </div>
      <ol className="space-y-4">
        {steps.map((s, i) => {
          const isDone = done.includes(s.key);
          return (
            <li key={s.key} data-motion="1" className={cn("space-y-3 rounded-xl border bg-card p-4 sm:p-5", isDone ? "border-teal/60" : "border-border")}>
              <div className="flex items-start gap-3">
                <span className={cn("grid size-12 shrink-0 place-items-center rounded-xl font-mono text-xl font-bold tabular-nums", isDone ? "bg-teal text-on-brand" : "bg-game-aoe4 text-on-brand")}>
                  {isDone ? <Check className="size-6" aria-hidden /> : i + 1}
                </span>
                <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-4 gap-y-3">
                  <div className="min-w-0 flex-1 basis-60 space-y-1">
                    <h2 className="text-[22px] font-bold leading-snug tracking-tight">{s.title}</h2>
                    <p className="text-sm text-muted-foreground">{s.goal}</p>
                  </div>
              <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                <Link href={s.href} className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border px-4 text-sm font-semibold hover:border-info">
                  {labels.train}
                  <ArrowRight className="size-4" aria-hidden />
                </Link>
                <button
                  type="button"
                  aria-pressed={isDone}
                  onClick={() => toggle(s.key)}
                  className={cn("inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-sm font-semibold", isDone ? "bg-teal/15 text-teal-text" : "bg-brand text-on-brand hover:opacity-90")}
                >
                  <Check className="size-4" aria-hidden />
                  {isDone ? labels.done : labels.markDone}
                </button>
              </div>
                </div>
              </div>
              <TipList tips={s.tips} labels={tipLabels} shown={2} folded />
            </li>
          );
        })}
      </ol>
    </div>
  );
}
