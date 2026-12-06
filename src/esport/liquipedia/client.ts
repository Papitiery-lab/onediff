import { cacheLife } from "next/cache";
import { parsePlayer, type Player } from "./player";
import { parseTournamentPage, type TournamentPage } from "./tournament";
import { parseTournaments, splitTournaments } from "./tournaments";

// Liquipedia API terms: a User-Agent naming the site, gzip, at most one parse request every 30 s, cached results.
const USER_AGENT = "1DIFF/0.1 (https://replay-lab-phi.vercel.app; github.com/Papitiery-lab/replay-lab)";

async function parsePage(wiki: string, page: string): Promise<string> {
  const q = new URLSearchParams({ action: "parse", page, redirects: "1", prop: "text", format: "json", formatversion: "2", disablelimitreport: "1" });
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
  "use cache: remote";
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

/** Raw wikitext of a page (action=query, the light endpoint), following redirects. Null when the page doesn't exist. */
async function wikitext(wiki: string, title: string): Promise<{ title: string; text: string } | null> {
  const q = new URLSearchParams({
    action: "query",
    prop: "revisions",
    rvprop: "content",
    rvslots: "main",
    titles: title,
    redirects: "1",
    format: "json",
    formatversion: "2",
  });
  const res = await fetch(`https://liquipedia.net/${wiki}/api.php?${q}`, {
    headers: { "User-Agent": USER_AGENT, "Accept-Encoding": "gzip" },
  });
  if (!res.ok) throw new Error(`Liquipedia ${res.status} on ${title}`);
  const json = (await res.json()) as {
    query?: { pages?: { title: string; missing?: boolean; revisions?: { slots: { main: { content: string } } }[] }[] };
  };
  const page = json.query?.pages?.[0];
  if (!page || page.missing || !page.revisions?.[0]) return null;
  return { title: page.title, text: page.revisions[0].slots.main.content };
}

const RECENT_MS = 3 * 24 * 3600 * 1000;

/**
 * One tournament page. "missing" when Liquipedia has no such page, null when it can't be reached.
 * Running tournaments refresh every quarter of an hour, finished ones daily.
 */
export async function aoe4Tournament(page: string): Promise<TournamentPage | "missing" | null> {
  "use cache: remote";
  try {
    const raw = await wikitext("ageofempires", page.replace(/_/g, " "));
    if (!raw) {
      cacheLife("hours");
      return "missing";
    }
    const t = parseTournamentPage(raw.title.replace(/ /g, "_"), raw.text);
    const end = t.end ? Date.parse(t.end) : NaN;
    const live = !Number.isFinite(end) || end + RECENT_MS > Date.now();
    if (live) cacheLife({ stale: 300, revalidate: 900, expire: 86400 });
    else cacheLife("days");
    return t;
  } catch (e) {
    console.error(e);
    cacheLife("minutes");
    return null;
  }
}

/** A player page (rendered HTML: the results and matches tables are computed by Liquipedia). Refreshed every few hours. */
export async function aoe4Player(page: string): Promise<Player | "missing" | null> {
  "use cache: remote";
  try {
    const html = await parsePage("ageofempires", page.replace(/_/g, " "));
    cacheLife("hours");
    return parsePlayer(page, html);
  } catch (e) {
    if (e instanceof Error && e.message.startsWith("Liquipedia: no page")) {
      cacheLife("hours");
      return "missing";
    }
    console.error(e);
    cacheLife("minutes");
    return null;
  }
}
