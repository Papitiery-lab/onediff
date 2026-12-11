// Pure parts of the build timer, safe to import from client components (no data fetching).

export type TimerStep = {
  /** Seconds since the start of the game, null when the author gave no time (manual step). */
  at: number | null;
  /** Plain text of the step (icons become their names), what the voice reads. */
  text: string;
  food: string;
  wood: string;
  gold: string;
  stone: string;
  /** Section: 0 = Dark … (aoe4guides numbering), null when unknown. */
  age: number | null;
};

/** "m:ss" or "m" to seconds, null if not a time. */
export function parseTime(v?: string): number | null {
  const m = /^\s*(\d{1,3}):(\d{2})\s*$/.exec(v ?? "");
  if (m) return Number(m[1]) * 60 + Number(m[2]);
  const n = /^\s*(\d{1,3})\s*$/.exec(v ?? "");
  return n ? Number(n[1]) * 60 : null;
}

/**
 * Index of the step to show at `seconds`: the last timed step reached. Untimed steps stay where the
 * player left them (`current`), so a build with only some times still follows the clock.
 */
export function stepAt(steps: TimerStep[], seconds: number, current: number): number {
  let idx = current;
  for (let i = current + 1; i < steps.length; i++) {
    const at = steps[i].at;
    if (at !== null && at <= seconds) idx = i;
    else if (at !== null) break;
  }
  return idx;
}
