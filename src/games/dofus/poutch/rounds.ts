import type { Range3 } from "./damage";

export type Round = { turn: number } & Range3;

/** What each turn dealt, pushback included, oldest first and up to the current turn. Only the last `keep` turns. */
export function roundTotals(hits: { turn: number; range: Range3 | null; push: number }[], turn: number, keep = 6): Round[] {
  const first = Math.max(1, turn - keep + 1);
  return Array.from({ length: turn - first + 1 }, (_, i) => hits.filter((h) => h.turn === first + i)
    .reduce((n, h) => ({ turn: n.turn, min: n.min + h.push + (h.range?.min ?? 0), avg: n.avg + h.push + (h.range?.avg ?? 0), max: n.max + h.push + (h.range?.max ?? 0) }), { turn: first + i, min: 0, avg: 0, max: 0 }));
}
