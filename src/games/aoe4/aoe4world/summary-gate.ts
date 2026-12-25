/**
 * Keeps game-summary requests to aoe4world polite and bounded.
 *
 * Dec 2026 incident: after a restart every page asked for many summaries at once, aoe4world
 * answered 504 and timeouts, errors are never cached, so every visit asked again and the server
 * stayed saturated. Here: at most MAX_PARALLEL requests at once, a short queue (the rest is
 * refused at once), and a pause of BREAKER_MS after aoe4world fails, during which callers get
 * "busy" immediately instead of piling up more requests.
 */
const MAX_PARALLEL = 4;
const MAX_QUEUE = 24;
const BREAKER_MS = 60_000;

export class SummaryBusy extends Error {
  constructor() {
    super("aoe4world summaries busy");
  }
}

let active = 0;
let blockedUntil = 0;
const waiters: Array<() => void> = [];

export function summaryGateOpen(now?: number): boolean {
  // Never tripped (the usual case): no clock read, so a page prerendered at request time is not marked as time-dependent.
  if (blockedUntil === 0) return true;
  return (now ?? Date.now()) >= blockedUntil;
}

/** Called when aoe4world fails (5xx, 429, timeout): pause new summary requests for a minute. */
export function tripSummaryBreaker(now = Date.now()): void {
  blockedUntil = now + BREAKER_MS;
}

export function resetSummaryGate(): void {
  active = 0;
  blockedUntil = 0;
  waiters.length = 0;
}

function release(): void {
  const next = waiters.shift();
  if (next) next(); // the slot passes straight to the next waiter
  else active--;
}

export async function throughSummaryGate<T>(run: () => Promise<T>): Promise<T> {
  if (!summaryGateOpen()) throw new SummaryBusy();
  if (active >= MAX_PARALLEL) {
    if (waiters.length >= MAX_QUEUE) throw new SummaryBusy();
    await new Promise<void>((resolve) => waiters.push(resolve));
    if (!summaryGateOpen()) {
      release();
      throw new SummaryBusy();
    }
  } else {
    active++;
  }
  try {
    return await run();
  } finally {
    release();
  }
}
