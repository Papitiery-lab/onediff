/**
 * The one way the WoW module calls Blizzard, Raider.io and Warcraft Logs.
 *
 * Why: a page such as a dungeon's loot asks Blizzard for dozens of items at once, and a few of those pages opened together went past
 * Blizzard's rate limit: the extra calls came back refused ("item unreadable" in the production logs), so items were missing, pages stayed
 * half empty and every visit re-asked. Here each upstream has a small number of calls in flight per server instance, a refused or briefly
 * failing call is tried again (Retry-After respected, short), and a call that hangs is cut after 12 s instead of holding the whole page.
 */
type Pool = { active: number; max: number; queue: (() => void)[] };

const POOLS: Record<string, Pool> = {
  blizzard: { active: 0, max: 10, queue: [] },
  raiderio: { active: 0, max: 6, queue: [] },
  wcl: { active: 0, max: 4, queue: [] },
  other: { active: 0, max: 8, queue: [] },
};

export const poolOf = (url: string): keyof typeof POOLS => {
  let host = "";
  try {
    host = new URL(url).hostname;
  } catch {
    return "other";
  }
  if (host.endsWith("blizzard.com") || host.endsWith("battle.net")) return "blizzard";
  if (host.endsWith("raider.io") || host.endsWith("raiderio.com")) return "raiderio";
  if (host.endsWith("warcraftlogs.com")) return "wcl";
  return "other";
};

const RETRY_STATUS = new Set([429, 502, 503, 504]);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function acquire(p: Pool) {
  if (p.active < p.max) {
    p.active++;
    return;
  }
  await new Promise<void>((resolve) => p.queue.push(resolve));
}
function release(p: Pool) {
  const next = p.queue.shift();
  if (next) next();
  else p.active--;
}

/** Retry delay: the server's Retry-After (seconds) when it gives one, else 250 ms, 500 ms…, never more than 2.5 s. */
export const retryDelay = (attempt: number, retryAfter: string | null) => {
  const s = retryAfter ? Number(retryAfter) : NaN;
  const base = Number.isFinite(s) && s >= 0 ? s * 1000 : 250 * 2 ** attempt;
  return Math.min(2500, base) + Math.floor(Math.random() * 100);
};

export async function wfetch(url: string, init: RequestInit = {}, opts: { retries?: number; timeoutMs?: number } = {}): Promise<Response> {
  const pool = POOLS[poolOf(url)];
  const retries = opts.retries ?? 2;
  const timeoutMs = opts.timeoutMs ?? 12_000;
  await acquire(pool);
  try {
    for (let attempt = 0; ; attempt++) {
      try {
        const res = await fetch(url, { ...init, signal: init.signal ?? AbortSignal.timeout(timeoutMs) });
        if (!RETRY_STATUS.has(res.status) || attempt >= retries) return res;
        await res.body?.cancel().catch(() => {});
        await sleep(retryDelay(attempt, res.headers.get("retry-after")));
      } catch (e) {
        if (attempt >= retries) throw e;
        await sleep(retryDelay(attempt, null));
      }
    }
  } finally {
    release(pool);
  }
}
