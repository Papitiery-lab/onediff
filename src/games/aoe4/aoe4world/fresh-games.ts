/**
 * Games seen in a list with their start time. aoe4world has no summary while a game is being played and for a short
 * while after it: that "none" answer must not be kept for hours, or the row stays without units, title and rating long
 * after the summary exists (Martin, 31/12). A game with no known start keeps the long life (old games, closed histories).
 */
const FRESH_MS = 3 * 3600_000;
const MAX_KNOWN = 5000;
const started = new Map<number, number>();

/** Remembers when a game started. No clock is read here: lists call this while rendering. */
export function noteGameStart(game: { game_id: number; started_at: string }): void {
  const at = Date.parse(game.started_at);
  if (!Number.isFinite(at)) return;
  if (started.size >= MAX_KNOWN && !started.has(game.game_id)) started.clear();
  started.set(game.game_id, at);
}

/** True for a game known to have started less than three hours ago: its summary may still arrive. */
export function startedRecently(gameId: number, now: number): boolean {
  const at = started.get(gameId);
  return at !== undefined && now - at < FRESH_MS;
}

/** How long a "no summary" answer is kept: two minutes for a game just played, the cache's "hours" otherwise. */
export const FRESH_MISSING_LIFE = { stale: 60, revalidate: 120, expire: 600 } as const;
