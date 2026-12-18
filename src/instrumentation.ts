/**
 * Writes the server's memory use to the log every minute ("[mem] ..."), so a slow site can be explained afterwards:
 * `sudo docker compose logs --tail 200 app | grep "\[mem\]"`. Dec 2026: the site stalled with the container at 2 GB of 2.4 GB.
 * Nothing changes for visitors.
 */
export function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  watchHeap();
  const mb = (n: number) => Math.round(n / 1048576);
  const timer = setInterval(() => {
    const m = process.memoryUsage();
    console.log(`[mem] rss=${mb(m.rss)}MB heapUsed=${mb(m.heapUsed)}MB heapTotal=${mb(m.heapTotal)}MB external=${mb(m.external)}MB buffers=${mb(m.arrayBuffers)}MB up=${Math.round(process.uptime() / 60)}min`);
  }, 60_000);
  timer.unref();
}

/**
 * Safety net: when the heap stays above 85 % of its limit (Node's garbage collector then spins at 100 % CPU and the site
 * crawls, until Node dies with "heap out of memory" and Docker restarts it in a loop: 18/12 12:08), the server logs it and
 * exits cleanly. Docker (restart: unless-stopped) brings a fresh copy back in about 10 seconds instead of minutes of slowness.
 * Needs 3 checks in a row (45 s) so a short peak never triggers it.
 */
function watchHeap() {
  let high = 0;
  const timer = setInterval(() => {
    // Required here, not imported at the top: this file is also loaded by the edge runtime, which has no node:v8.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { getHeapStatistics } = require("node:v8") as typeof import("node:v8");
    const h = getHeapStatistics();
    const ratio = h.used_heap_size / h.heap_size_limit;
    high = ratio > 0.85 ? high + 1 : 0;
    if (high >= 3) {
      console.error(`[mem] heap at ${Math.round(ratio * 100)} % of its limit for 45 s: exiting so Docker restarts a clean copy`);
      process.exit(1);
    }
  }, 15_000);
  timer.unref();
}
