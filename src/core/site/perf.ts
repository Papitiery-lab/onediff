/**
 * Where the time of a slow page goes, in the server's log (asked 23/12 for "Ma progression", slower online than in local
 * measures). One line per named step that took long: a name, a duration and optional counters. Never an account, a
 * player or an address. PERF_MIN_MS sets the threshold (default 800 ms; 0 logs every step).
 */
const MIN_MS = Number(process.env.PERF_MIN_MS ?? 800);

export async function timed<T>(name: string, run: () => Promise<T>, note?: (value: T) => string): Promise<T> {
  const start = performance.now();
  let value: T | undefined;
  let failed = false;
  try {
    value = await run();
    return value;
  } catch (e) {
    failed = true;
    throw e;
  } finally {
    const ms = Math.round(performance.now() - start);
    if (ms >= MIN_MS) console.log(`[perf] ${name} ${ms}ms${failed ? " failed" : note && value !== undefined ? ` ${note(value)}` : ""}`);
  }
}
