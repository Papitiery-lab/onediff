type Obj = Record<string, unknown>;

/** When a season starts in Europe (ms). 0 when Raider.io gives no readable date. */
const start = (s: Obj): number => {
  const d = Date.parse(String((s.starts as Obj | undefined)?.eu ?? ""));
  return Number.isFinite(d) ? d : 0;
};

/**
 * The seasons that have started, the current one first: main seasons before side events, newest first. Raider.io lists a coming season months
 * ahead, first and already flagged as main, with no run in it: taking it emptied every Mythic+ page. Pure.
 */
export const startedSeasons = <T extends Obj>(seasons: T[], now: number): T[] =>
  seasons.filter((s) => start(s) <= now).sort((a, b) => Number(Boolean(b.is_main_season)) - Number(Boolean(a.is_main_season)) || start(b) - start(a));
