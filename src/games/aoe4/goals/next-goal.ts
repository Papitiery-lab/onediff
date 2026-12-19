"use client";

import { useSyncExternalStore } from "react";

/**
 * "One thing for the next game" (Martin, 18/12, idea from Age Up Coach): a Top 3 point of a game, kept in
 * this browser only (no account, no request), shown in the overlay during the next game and checked on the
 * analysis of the next game. Kept apart from server modules so the overlay can import it.
 */
export type NextGoal = {
  /** The Top 3 point id (priorities.ts), to check whether it comes back in the next game. */
  id: string;
  title: string;
  fix?: string;
  /** The game it was picked on, and the player whose game it was. */
  gameId: number;
  profileId: number;
  savedAt: number;
};

const KEY = "1diff.aoe4.objectif";
const EVENT = "1diff-next-goal";

export function readNextGoal(): NextGoal | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const g = JSON.parse(raw) as NextGoal;
    return typeof g?.title === "string" && typeof g.id === "string" ? g : null;
  } catch {
    return null;
  }
}

export function saveNextGoal(goal: NextGoal | null) {
  try {
    if (goal) window.localStorage.setItem(KEY, JSON.stringify(goal));
    else window.localStorage.removeItem(KEY);
  } catch {
    // Private mode or storage full: the button simply does nothing.
  }
  window.dispatchEvent(new Event(EVENT));
}

let cache: { raw: string | null; goal: NextGoal | null } = { raw: null, goal: null };
function snapshot(): NextGoal | null {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(KEY);
  } catch {
    raw = null;
  }
  if (raw !== cache.raw) cache = { raw, goal: readNextGoal() };
  return cache.goal;
}

function subscribe(cb: () => void) {
  const onStorage = (e: StorageEvent) => e.key === KEY && cb();
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", onStorage);
  };
}

/** The goal kept in this browser, or null (always null on the server). */
export function useNextGoal(): NextGoal | null {
  return useSyncExternalStore(subscribe, snapshot, () => null);
}
