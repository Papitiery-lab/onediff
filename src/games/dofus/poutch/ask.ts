import type { Act } from "./brain";

/** One way to get the turn of the computer, and how long to wait for it, in milliseconds. */
export type Way = { ask: () => Promise<Act[]>; wait: number };

/**
 * The turn of the computer, from the first way that gives one. A way that fails or stays silent (its file is gone after an update of the site, the network is cut)
 * leaves its place to the next one. When none answers, the computer passes: a fight never stays stuck. `way`: which one answered, -1 for none.
 */
export async function firstAnswer(ways: Way[]): Promise<{ acts: Act[]; way: number }> {
  for (const [way, { ask, wait }] of ways.entries()) {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      return { acts: await Promise.race([ask(), new Promise<never>((_, no) => { timer = setTimeout(() => no(new Error("too long")), wait); })]), way };
    } catch {} finally { clearTimeout(timer); }
  }
  return { acts: [], way: -1 };
}
