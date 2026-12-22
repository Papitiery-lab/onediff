"use client";

import { Check, Crosshair } from "lucide-react";
import { saveNextGoal, useNextGoal, type NextGoal } from "@/games/aoe4/goals/next-goal";

export type NextGoalLabels = { keep: string; kept: string; keptHelp: string; previous: string; done: string; again: string; clear: string };

/** "For my next game": keeps this Top 3 point in this browser; the overlay shows it during the next game. */
export function NextGoalButton({ goal, labels }: { goal: Omit<NextGoal, "savedAt">; labels: NextGoalLabels }) {
  const current = useNextGoal();
  const kept = current?.id === goal.id && current.gameId === goal.gameId && current.profileId === goal.profileId;
  return (
    <button
      type="button"
      aria-pressed={kept}
      title={labels.keptHelp}
      onClick={() => saveNextGoal(kept ? null : { ...goal, savedAt: Date.now() })}
      className={`inline-flex items-center gap-1 underline-offset-4 hover:underline ${kept ? "text-teal-text" : "text-brand-text"}`}
    >
      {kept ? <Check className="size-3.5" aria-hidden /> : <Crosshair className="size-3.5" aria-hidden />}
      {kept ? labels.kept : labels.keep}
    </button>
  );
}

/**
 * On the next game of the same player: was the goal kept from an earlier game met? It is met when the same point
 * is not in this game's Top 3 any more. Shows nothing on the game the goal came from, nor on someone else's game.
 */
export function NextGoalCheck({ profileId, gameId, topIds, labels }: { profileId: number; gameId: number; topIds: string[]; labels: NextGoalLabels }) {
  const goal = useNextGoal();
  if (!goal || goal.profileId !== profileId || goal.gameId >= gameId) return null;
  const again = topIds.includes(goal.id);
  return (
    <p className={`mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg border px-2.5 py-1.5 text-sm ${again ? "border-brand/60" : "border-success/60"}`}>
      <span className="font-medium">{labels.previous}</span>
      <span className="min-w-0">{goal.title}</span>
      <span className={`font-semibold ${again ? "text-brand-text" : "text-success"}`}>{again ? labels.again : labels.done}</span>
      <button type="button" onClick={() => saveNextGoal(null)} className="ml-auto text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
        {labels.clear}
      </button>
    </p>
  );
}
