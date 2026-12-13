import { cacheLife } from "next/cache";

// The "Ladder" statistics of aoe4world (players by rating, pick and win rate across ratings). aoe4world
// has no API route for them: the page carries its charts as JSON, which we read once a day per mode.

export type LadderBucket = { from: number; count: number; share: number; top: number };
export type RatingSeries = { civ: string; values: (number | null)[] };
export type Ladder = {
  /** Players per 50 rating points (the rating shown by the game). */
  players: LadderBucket[];
  /** Rating brackets of the two series below, e.g. "<399", "400-499", ">1400". */
  brackets: string[];
  /** Index of the first cumulative bracket (">700"…): the ones before are single 100-point brackets. */
  split: number;
  games: number[];
  pick: RatingSeries[];
  win: RatingSeries[];
};

export const LADDER_MODES = ["rm_solo", "qm_1v1"] as const;
export type LadderMode = (typeof LADDER_MODES)[number];

type Chart = { labels: string[]; datasets: { label: string; data: (number | null)[] }[] };

/** "Jeanne d'Arc" -> "jeanne_darc", "Zhu Xi's Legacy" -> "zhu_xis_legacy" (aoe4world civilization slug). */
export const civSlug = (name: string) => name.toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");

const num = (s: string) => Number(s.replace(/,/g, ""));

/** Reads the charts of a ladder page: [players, players by Elo, pick rate, win rate, game length]. Null when the page changed. */
export function parseLadder(html: string): Ladder | null {
  const charts: Chart[] = [];
  for (const m of html.matchAll(/<script[^>]*id="[a-f0-9]{32}"[^>]*>([\s\S]*?)<\/script>/g)) {
    try {
      const j = JSON.parse(m[1]) as Chart;
      if (Array.isArray(j.labels) && Array.isArray(j.datasets)) charts.push(j);
    } catch {
      // not a chart
    }
  }
  const [players, , pick, win] = charts;
  if (!players || !pick || !win) return null;
  const buckets: LadderBucket[] = [];
  players.labels.forEach((l, i) => {
    const m = l.match(/^(\d+)-\d+ \(([\d.]+)% \/ top ([\d.]+)%\)/);
    if (m) buckets.push({ from: Number(m[1]), count: players.datasets[0]?.data[i] ?? 0, share: Number(m[2]), top: Number(m[3]) });
  });
  // aoe4world separates the single brackets from the cumulative ones with an empty label: we drop that column.
  const gap = pick.labels.indexOf("");
  const keep = pick.labels.map((_, i) => i).filter((i) => pick.labels[i] !== "");
  const split = gap < 0 ? pick.labels.length : gap;
  const brackets = keep.map((i) => pick.labels[i].replace(/ \(.*$/, ""));
  const games = keep.map((i) => num(pick.labels[i].match(/\(([\d,]+) games\)/)?.[1] ?? "0"));
  const series = (c: Chart): RatingSeries[] => c.datasets.map((d) => ({ civ: civSlug(d.label), values: keep.map((i) => d.data[i] ?? null) }));
  if (!buckets.length || !brackets.length) return null;
  return { players: buckets, brackets, split, games, pick: series(pick), win: series(win) };
}

/** The Ladder statistics of one mode, cached for a day (one request). Null when aoe4world did not answer or the page changed. */
export async function getLadder(mode: LadderMode): Promise<Ladder | null> {
  "use cache: remote";
  cacheLife("days");
  const { AOE4WORLD_USER_AGENT } = await import("./user-agent");
  try {
    const res = await fetch(`https://aoe4world.com/stats/${mode}/ladder`, {
      headers: { "User-Agent": AOE4WORLD_USER_AGENT, Accept: "text/html" },
      signal: AbortSignal.timeout(10_000),
    });
    return res.ok ? parseLadder(await res.text()) : null;
  } catch {
    return null;
  }
}
