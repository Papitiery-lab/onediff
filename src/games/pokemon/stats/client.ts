import { cacheLife } from "next/cache";
import { buildMeta, pickFormat, type Meta } from "./smogon";

const BASE = "https://www.smogon.com/stats";
const USER_AGENT = "1DIFF/0.1 (https://onediff.app)";
const CUTOFF = 1630;

const text = async (url: string) => {
  const res = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
  if (!res.ok) throw new Error(`Smogon ${res.status} on ${url}`);
  return res.text();
};

/** The latest month that has the current Champions VGC regulation (the newest month may still be empty). */
export async function getMeta(): Promise<Meta | null> {
  "use cache: remote";
  try {
    const index = await text(`${BASE}/`);
    const months = [...index.matchAll(/href="(\d{4}-\d{2})\/"/g)].map((m) => m[1]).sort().reverse().slice(0, 3);
    for (const month of months) {
      const format = pickFormat(await text(`${BASE}/${month}/`), CUTOFF);
      if (!format) continue;
      const [usage, moveset] = await Promise.all([
        text(`${BASE}/${month}/${format}-${CUTOFF}.txt`),
        text(`${BASE}/${month}/moveset/${format}-${CUTOFF}.txt`),
      ]);
      const meta = buildMeta(month, format, CUTOFF, usage, moveset);
      if (meta.mons.length === 0) continue;
      cacheLife("days");
      return meta;
    }
    cacheLife("hours");
    return null;
  } catch (e) {
    console.error(e);
    cacheLife("minutes");
    return null;
  }
}
