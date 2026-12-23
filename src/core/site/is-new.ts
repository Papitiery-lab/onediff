/** How long an entry carries the "New" tag (Martin, 23/12). */
export const NEW_DAYS = 14;
/** At most this many tags are visible per menu or grid, the most recent first. */
export const NEW_MAX = 3;

const DAY = 86_400_000;

/** True while `since` (YYYY-MM-DD, the day the entry went live) is less than 14 days before `now`. */
export function isNew(since: string | undefined, now: number): boolean {
  if (!since) return false;
  const t = Date.parse(`${since}T00:00:00Z`);
  return Number.isFinite(t) && now >= t && now - t < NEW_DAYS * DAY;
}

/** The entries allowed to show the tag: the NEW_MAX most recent `since`, whatever today is (older ones expire first). */
export function taggable<T extends { since?: string }>(items: readonly T[]): Set<T> {
  return new Set(
    items
      .filter((i) => i.since)
      .sort((a, b) => (b.since as string).localeCompare(a.since as string))
      .slice(0, NEW_MAX),
  );
}
