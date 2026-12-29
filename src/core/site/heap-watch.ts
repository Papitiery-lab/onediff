/**
 * Decision of the memory watchdog (src/instrumentation.ts), one reading every 15 s.
 * - Above 85 % for 3 readings in a row (45 s): exit, Docker restarts a clean copy (the 18/12 crash loop net).
 * - Between 80 % and 85 %, every page is refused with 503 (load-shed.ts) but the old net never fired: 29/12, the site
 *   stayed in "1DIFF est très sollicité" for hours. So 4 readings in a row above 80 % (60 s), AFTER a forced garbage
 *   collection has not brought the heap back under, also exit: a refused site must not stay refused by itself.
 */
export const SHED_LIMIT = 0.8;
export const EXIT_LIMIT = 0.85;

export type HeapWatch = { high: number; stuck: number };

export function nextHeapWatch(state: HeapWatch, ratio: number): { state: HeapWatch; exit: boolean } {
  const high = ratio > EXIT_LIMIT ? state.high + 1 : 0;
  const stuck = ratio > SHED_LIMIT ? state.stuck + 1 : 0;
  return { state: { high, stuck }, exit: high >= 3 || stuck >= 4 };
}
