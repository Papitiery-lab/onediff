import { cacheLife } from "next/cache";
import { parseTournaments, splitTournaments } from "./tournaments";

// Liquipedia API terms: a User-Agent naming the site, gzip, at most one parse request every 30 s, cached results.
const USER_AGENT = "1DIFF/0.1 (https://replay-lab-phi.vercel.app; github.com/Papitiery-lab/replay-lab)";

async function parsePage(wiki: string, page: string): Promise<string> {
  const q = new URLSearchParams({ action: "parse", page, prop: "text", format: "json", formatversion: "2", disablelimitreport: "1" });
  const res = await fetch(`https://liquipedia.net/${wiki}/api.php?${q}`, {
    headers: { "User-Agent": USER_AGENT, "Accept-Encoding": "gzip" },
  });
  if (!res.ok) throw new Error(`Liquipedia ${res.status} on ${page}`);
  const json = (await res.json()) as { parse?: { text: string } };
  if (!json.parse) throw new Error(`Liquipedia: no page ${page}`);
  return json.parse.text;
}

export type Aoe4Tournaments = ReturnType<typeof splitTournaments> & { fetchedAt: string };

/**
 * AoE IV tournaments from Liquipedia, refreshed every few hours (one API call).
 * On failure (rate limit, network), returns null and retries a few minutes later instead of hours.
 */
export async function aoe4Tournaments(): Promise<Aoe4Tournaments | null> {
  "use cache";
  try {
    const list = parseTournaments(await parsePage("ageofempires", "Age of Empires IV/Tournaments"));
    if (list.length === 0) throw new Error("Liquipedia: empty tournament list");
    cacheLife("hours");
    const now = new Date();
    return { ...splitTournaments(list, now.toISOString().slice(0, 10)), fetchedAt: now.toISOString() };
  } catch (e) {
    console.error(e);
    cacheLife("minutes");
    return null;
  }
}
