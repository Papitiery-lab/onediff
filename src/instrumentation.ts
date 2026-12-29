import { releaseAbortedVisits } from "./core/site/release-aborted";

/**
 * Writes the server's memory use to the log every minute ("[mem] ..."), so a slow site can be explained afterwards:
 * `sudo docker compose logs --tail 200 app | grep "\[mem\]"`. Dec 2026: the site stalled with the container at 2 GB of 2.4 GB.
 * Nothing changes for visitors.
 */
export function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  releaseAbortedVisits();
  watchHeap();
  const mb = (n: number) => Math.round(n / 1048576);
  const timer = setInterval(() => {
    const m = process.memoryUsage();
    console.log(`[mem] rss=${mb(m.rss)}MB heapUsed=${mb(m.heapUsed)}MB heapTotal=${mb(m.heapTotal)}MB external=${mb(m.external)}MB buffers=${mb(m.arrayBuffers)}MB up=${Math.round(process.uptime() / 60)}min`);
  }, 60_000);
  timer.unref();
}

/**
 * Safety net: when the heap stays too full the server logs it and exits cleanly; Docker (restart: unless-stopped) brings a
 * fresh copy back in about 10 seconds. Rules in core/site/heap-watch.ts. Above 80 % a garbage collection is forced first,
 * because the heap figure also counts garbage that was not collected yet (the site refuses pages at 80 %, so little new
 * memory is allocated and the collector may never run by itself).
 */
function watchHeap() {
  let state = { high: 0, stuck: 0 };
  const timer = setInterval(() => {
    // Required here, not imported at the top: this file is also loaded by the edge runtime, which has no node:v8 or node:vm.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const v8 = require("node:v8") as typeof import("node:v8");
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const vm = require("node:vm") as typeof import("node:vm");
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { nextHeapWatch, SHED_LIMIT } = require("./core/site/heap-watch") as typeof import("./core/site/heap-watch");
    const read = () => {
      const h = v8.getHeapStatistics();
      return h.used_heap_size / h.heap_size_limit;
    };
    let ratio = read();
    if (ratio > SHED_LIMIT) {
      try {
        v8.setFlagsFromString("--expose-gc");
        (vm.runInNewContext("gc") as () => void)();
        const after = read();
        console.error(`[mem] heap at ${Math.round(ratio * 100)} %, ${Math.round(after * 100)} % after a forced collection`);
        ratio = after;
      } catch {
        // No forced collection available: judge the heap as it is.
      }
    }
    const next = nextHeapWatch(state, ratio);
    state = next.state;
    if (next.exit) {
      console.error(`[mem] heap at ${Math.round(ratio * 100)} % of its limit after a collection, for too long: exiting so Docker restarts a clean copy`);
      process.exit(1);
    }
  }, 15_000);
  timer.unref();
}
