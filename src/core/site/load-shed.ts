import { getHeapStatistics } from "node:v8";

/**
 * Load shedding: while the server's memory is nearly full, new page requests get "503, try again in 10 s" instead of
 * being rendered. 18/12: a crawler opened ~500 pages a minute, each render held large aoe4world answers in memory, the
 * heap reached its 2 GB limit in 2 minutes, Node died, restarted empty and was flooded again (a crash loop of several hours).
 * Refusing a few pages at 80 % keeps the server alive and lets the pages already running finish and free their memory.
 * The API (cron, warm-up) and the health check (/robots.txt) are never refused.
 */
const LIMIT = 0.8;
let lastCheck = 0;
let lastShed = false;

export function shouldShed(pathname: string): boolean {
  if (pathname === "/api" || pathname.startsWith("/api/")) return false;
  const now = Date.now();
  // The heap reading costs a little: look at most 4 times a second.
  if (now - lastCheck > 250) {
    lastCheck = now;
    const h = getHeapStatistics();
    lastShed = h.used_heap_size / h.heap_size_limit > LIMIT;
  }
  return lastShed;
}

export function busyResponse(): Response {
  return new Response("1DIFF est très sollicité, réessaie dans quelques secondes. / 1DIFF is busy, please retry in a few seconds.", {
    status: 503,
    headers: { "Retry-After": "10", "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
  });
}
