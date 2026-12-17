/**
 * Caps how many requests are in flight to aoe4world at once (all kinds: player, games, summaries, season peaks).
 *
 * Dec 2026: a crawl of the sitemap (the nightly check opens ~1 000 pages) reached the ~60 pro profiles, each of
 * which asks aoe4world for a player, a games list, a season page and five summaries. Everything piled up, the
 * site stalled and answered 502. Here at most MAX_IN_FLIGHT requests run together; a request that cannot get a
 * slot within MAX_WAIT_MS gives up, so a page shows what it has instead of waiting for the others.
 */
const MAX_IN_FLIGHT = 8;
const MAX_WAIT_MS = 6000;

export class RequestLimitReached extends Error {
  constructor() {
    super("aoe4world requests saturated");
  }
}

let inFlight = 0;
const queue: Array<{ wake: () => void; cancelled: boolean }> = [];

function release(): void {
  while (queue.length) {
    const next = queue.shift()!;
    if (!next.cancelled) {
      next.wake(); // the slot passes straight on
      return;
    }
  }
  inFlight--;
}

export async function limitRequests<T>(run: () => Promise<T>, maxWaitMs = MAX_WAIT_MS): Promise<T> {
  if (inFlight < MAX_IN_FLIGHT) {
    inFlight++;
  } else {
    const slot = { wake: () => {}, cancelled: false };
    let timer: ReturnType<typeof setTimeout> | undefined;
    const got = await Promise.race([
      new Promise<true>((resolve) => {
        slot.wake = () => resolve(true);
        queue.push(slot);
      }),
      new Promise<false>((resolve) => {
        timer = setTimeout(() => resolve(false), maxWaitMs);
      }),
    ]);
    clearTimeout(timer);
    if (!got) {
      slot.cancelled = true;
      throw new RequestLimitReached();
    }
  }
  try {
    return await run();
  } finally {
    release();
  }
}

export function resetRequestLimit(): void {
  inFlight = 0;
  queue.length = 0;
}
