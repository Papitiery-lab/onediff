import { cacheLife } from "next/cache";
import { AOE2CM, parseDraft, type Draft, type RawDraft } from "./draft";

const USER_AGENT = "1DIFF/0.1 (https://onediff.app; github.com/Papitiery-lab/onediff)";

/**
 * A finished draft never changes: cached for good. "gone" when aoe2cm has no such draft (also final, cached for good),
 * null when aoe2cm can't be reached (retried a few minutes later).
 */
export async function civDraft(id: string): Promise<Draft | "gone" | null> {
  "use cache: remote";
  try {
    const res = await fetch(`${AOE2CM}/api/draft/${encodeURIComponent(id)}`, {
      headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
      signal: AbortSignal.timeout(8000),
    });
    if (res.status === 404) {
      cacheLife("max");
      return "gone";
    }
    if (!res.ok) throw new Error(`aoe2cm ${res.status} on ${id}`);
    cacheLife("max");
    return parseDraft(id, (await res.json()) as RawDraft);
  } catch (e) {
    console.error(e);
    cacheLife("minutes");
    return null;
  }
}

/** Most drafts fetched for one tournament page, so a huge open qualifier stays light on aoe2cm. */
export const MAX_DRAFTS = 300;

/** Drafts of played matches, four at a time. Each one is cached, so only new matches cost a request. */
export async function civDrafts(ids: string[], max = MAX_DRAFTS): Promise<{ drafts: Draft[]; missing: number; skipped: number }> {
  const all = [...new Set(ids)];
  const todo = all.slice(0, max);
  const drafts: Draft[] = [];
  let missing = 0;
  for (let i = 0; i < todo.length; i += 4) {
    const batch = await Promise.all(todo.slice(i, i + 4).map(civDraft));
    for (const d of batch) {
      if (d === null) missing++;
      else if (d !== "gone") drafts.push(d);
    }
  }
  return { drafts, missing, skipped: all.length - todo.length };
}
