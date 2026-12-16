import { cacheLife } from "next/cache";
import { getDb } from "@/core/db";
import { backOff, readSnapshot, saveSnapshot, takeSlot } from "@/core/db/gate";
import { parsePlayer, type Player } from "./player";
import { parseTournamentPage, type TournamentPage } from "./tournament";
import { parseTournaments, splitTournaments, type Tournament } from "./tournaments";
import { mergeTournaments, startggTournaments } from "@/esport/startgg/client";
import { parseSc2Tournament, type Sc2TournamentPage } from "./sc2-tournament";
import { parseTftEarners, type TftEarner } from "./tft-players";
import { parseSidebarTournaments, type SidebarTournaments } from "./sidebar";

// Liquipedia API terms: a User-Agent naming the site, gzip, at most one parse request every 30 s, cached results.
const USER_AGENT = "1DIFF/0.1 (https://onediff.app; github.com/Papitiery-lab/onediff)";

// Seconds between two requests, for the whole site (shared through the database).
const PACE = { parse: 30, query: 2 } as const;
const BACK_OFF_S = 600;

/** No slot free under the Liquipedia pace: the page shows its "unavailable" state and asks again in minutes. */
class LiquipediaBusy extends Error {}

/** Logs real failures only: a held request is the pace doing its job. */
const report = (e: unknown) => {
  if (!(e instanceof LiquipediaBusy)) console.error(e);
};

/**
 * A Liquipedia API call within its terms: parse requests at most every 30 s, others every 2 s,
 * for every Vercel instance at once; after a 429, nothing for 10 minutes.
 */
async function liquipedia(kind: keyof typeof PACE, url: string, what: string): Promise<Response> {
  const db = await getDb().catch(() => null);
  if (db && !(await takeSlot(db, `liquipedia:${kind}`, PACE[kind]))) throw new LiquipediaBusy(`Liquipedia busy: ${what}`);
  const res = await fetch(url, { headers: { "User-Agent": USER_AGENT, "Accept-Encoding": "gzip" } });
  if (res.status === 429 && db) await Promise.all(Object.keys(PACE).map((k) => backOff(db, `liquipedia:${k}`, BACK_OFF_S)));
  if (!res.ok) throw new Error(`Liquipedia ${res.status} on ${what}`);
  return res;
}

async function parsePage(wiki: string, page: string): Promise<string> {
  const q = new URLSearchParams({ action: "parse", page, redirects: "1", prop: "text", format: "json", formatversion: "2", disablelimitreport: "1" });
  const res = await liquipedia("parse", `https://liquipedia.net/${wiki}/api.php?${q}`, page);
  const json = (await res.json()) as { parse?: { text: string } };
  if (!json.parse) throw new Error(`Liquipedia: no page ${page}`);
  return json.parse.text;
}

/** The wiki's list plus the start.gg cups it does not have (Martin, 16/12), never twice the same tournament. */
const withStartgg = async (list: Tournament[]) => mergeTournaments(list, await startggTournaments("aoe4").catch(() => []));

export type Aoe4Tournaments = ReturnType<typeof splitTournaments> & { fetchedAt: string };

/**
 * AoE IV tournaments from Liquipedia, refreshed every few hours (one API call).
 * On failure (rate limit, network), returns null and retries a few minutes later instead of hours.
 */
export async function aoe4Tournaments(): Promise<Aoe4Tournaments | null> {
  "use cache: remote";
  const SNAPSHOT = "liquipedia:aoe4-tournaments";
  const db = await getDb().catch(() => null);
  try {
    const list = parseTournaments(await parsePage("ageofempires", "Age of Empires IV/Tournaments"));
    if (list.length === 0) throw new Error("Liquipedia: empty tournament list");
    cacheLife("hours");
    const now = new Date();
    const result = { ...splitTournaments(await withStartgg(list), now.toISOString().slice(0, 10)), fetchedAt: now.toISOString() };
    // The last good list, for the times Liquipedia is busy (pace) or down.
    if (db) await saveSnapshot(db, SNAPSHOT, list).catch(report);
    return result;
  } catch (e) {
    report(e);
    cacheLife("minutes");
    // Busy or down: show the last good list, re-split for today, rather than an empty block.
    const last = db ? await readSnapshot<Parameters<typeof splitTournaments>[0]>(db, SNAPSHOT).catch(() => null) : null;
    if (!last?.length) return null;
    const now = new Date();
    return { ...splitTournaments(await withStartgg(last), now.toISOString().slice(0, 10)), fetchedAt: now.toISOString() };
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
  const res = await liquipedia("query", `https://liquipedia.net/${wiki}/api.php?${q}`, title);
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
    report(e);
    cacheLife("minutes");
    return null;
  }
}

/** A tournament page of any wiki, parsed from its wikitext. "missing" when the page does not exist. */
export async function wikiTournament(wiki: string, page: string): Promise<TournamentPage | "missing" | null> {
  "use cache: remote";
  try {
    const raw = await wikitext(wiki, page.replace(/_/g, " "));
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
    report(e);
    cacheLife("minutes");
    return null;
  }
}

/** A player page (rendered HTML: the results and matches tables are computed by Liquipedia). Refreshed every few hours. */
export async function aoe4Player(page: string): Promise<Player | "missing" | null> {
  "use cache: remote";
  const db = await getDb().catch(() => null);
  const snap = `liquipedia:aoe4-player:${page.replace(/_/g, " ").toLowerCase().slice(0, 80)}`;
  try {
    const html = await parsePage("ageofempires", page.replace(/_/g, " "));
    cacheLife("hours");
    const player = parsePlayer(page, html);
    // The last good sheet, for the times Liquipedia is busy or down.
    if (db) await saveSnapshot(db, snap, player).catch(report);
    return player;
  } catch (e) {
    if (e instanceof Error && e.message.startsWith("Liquipedia: no page")) {
      cacheLife("hours");
      return "missing";
    }
    report(e);
    cacheLife("minutes");
    return db ? await readSnapshot<Player>(db, snap).catch(() => null) : null;
  }
}

export type Sc2Tournaments = SidebarTournaments & { fetchedAt: string };
export type TftTournaments = Sc2Tournaments;

/**
 * Tournaments of a wiki from "Liquipedia:Tournaments", the small data page behind its sidebar
 * (upcoming, ongoing, completed). One light query request, through the site-wide pace; the last good
 * page when Liquipedia is busy. Null when there is nothing to show.
 */
async function sidebarTournaments(wiki: string, snapshot: string): Promise<Sc2Tournaments | null> {
  const db = await getDb().catch(() => null);
  try {
    const raw = await wikitext(wiki, "Liquipedia:Tournaments");
    if (!raw) throw new Error(`Liquipedia: no page Liquipedia:Tournaments on ${wiki}`);
    const list = parseSidebarTournaments(wiki, raw.text, new Date());
    if (list.ongoing.length + list.upcoming.length + list.finished.length === 0) throw new Error(`Liquipedia: empty ${wiki} tournament list`);
    cacheLife("hours");
    if (db) await saveSnapshot(db, snapshot, raw.text).catch(report);
    return { ...list, fetchedAt: new Date().toISOString() };
  } catch (e) {
    report(e);
    cacheLife("minutes");
    // Busy or down: the last good page, read again for today.
    const last = db ? await readSnapshot<string>(db, snapshot).catch(() => null) : null;
    if (!last) return null;
    return { ...parseSidebarTournaments(wiki, last, new Date()), fetchedAt: new Date().toISOString() };
  }
}

/** StarCraft II tournaments (the SC2 wiki has no "S-Tier Tournaments" page: it redirects to a form). */
export async function sc2Tournaments(): Promise<Sc2Tournaments | null> {
  "use cache: remote";
  return sidebarTournaments("starcraft2", "liquipedia:sc2-sidebar");
}

/** Teamfight Tactics tournaments (TFT Open Series, Tactician's Crown, regional finals…). */
export async function tftTournaments(): Promise<TftTournaments | null> {
  "use cache: remote";
  return sidebarTournaments("tft", "liquipedia:tft-sidebar");
}

/** Top TFT players by prize money, from the wiki's Statistics portal (a heavy page: read through the site-wide pace, cached a day). Null when it can't be read. */
export async function tftTopEarners(): Promise<TftEarner[] | null> {
  "use cache: remote";
  const db = await getDb().catch(() => null);
  const snap = "liquipedia:tft-earners";
  try {
    const list = parseTftEarners(await parsePage("tft", "Portal:Statistics"));
    if (!list.length) throw new Error("Liquipedia: no TFT earnings table");
    cacheLife("days");
    if (db) await saveSnapshot(db, snap, list).catch(report);
    return list;
  } catch (e) {
    report(e);
    cacheLife("minutes");
    return db ? await readSnapshot<TftEarner[]>(db, snap).catch(() => null) : null;
  }
}

/** Heroes of the Storm tournaments (HGC is over: community events, Heroes Lounge, Nexus Cup…). Page "Liquipedia:Tournaments" of the "heroes" wiki. Wiki slug from liquipedia.net/heroes; the page itself could not be read from the cloud. */
export async function hotsTournaments(): Promise<TftTournaments | null> {
  "use cache: remote";
  return sidebarTournaments("heroes", "liquipedia:hots-sidebar");
}

/** World of Warcraft tournaments (Arena World Championship, Mythic Dungeon International…). Page "Liquipedia:Tournaments" of the "worldofwarcraft" wiki (slug confirmed: liquipedia.net/worldofwarcraft; "wow" is a 404). */
export async function wowTournaments(): Promise<TftTournaments | null> {
  "use cache: remote";
  return sidebarTournaments("worldofwarcraft", "liquipedia:wow-sidebar");
}

/**
 * The matches of a World of Warcraft tournament page. The bracket markup is the same on every Liquipedia wiki, so the StarCraft II
 * reader serves (race and country stay empty). Null when the page can't be read or has no match; never blocks the tournament page.
 */
export async function wowTournamentMatches(page: string): Promise<Sc2TournamentPage["matches"] | null> {
  "use cache: remote";
  try {
    const t = parseSc2Tournament(await parsePage("worldofwarcraft", page.replace(/_/g, " ")));
    const end = t.info.end ? Date.parse(t.info.end) : NaN;
    if (!Number.isFinite(end) || end + RECENT_MS > Date.now()) cacheLife({ stale: 300, revalidate: 900, expire: 86400 });
    else cacheLife("days");
    return t.matches.length > 0 ? t.matches : null;
  } catch (e) {
    report(e);
    cacheLife("minutes");
    return null;
  }
}

/**
 * One StarCraft II tournament page (rendered HTML: infobox and brackets). "missing" when Liquipedia has no such page,
 * null when it can't be reached. Running tournaments refresh every quarter of an hour, finished ones daily.
 */
export async function sc2Tournament(page: string): Promise<Sc2TournamentPage | "missing" | null> {
  "use cache: remote";
  try {
    const html = await parsePage("starcraft2", page.replace(/_/g, " "));
    const t = parseSc2Tournament(html);
    const end = t.info.end ? Date.parse(t.info.end) : NaN;
    if (!Number.isFinite(end) || end + RECENT_MS > Date.now()) cacheLife({ stale: 300, revalidate: 900, expire: 86400 });
    else cacheLife("days");
    return t;
  } catch (e) {
    if (e instanceof Error && e.message.startsWith("Liquipedia: no page")) {
      cacheLife("hours");
      return "missing";
    }
    report(e);
    cacheLife("minutes");
    return null;
  }
}
