import { cacheLife } from "next/cache";
import { FORMATS, REGULATION, isCurrentRegulationName } from "../regulation";
import { getTournament, getTournaments } from "../limitless/client";
import { buildMeta, pickFormat, type Meta } from "./smogon";
import { buildTournamentMeta } from "./tournament-meta";
import { buildLeads, searchIds, type Leads } from "./leads";

const BASE = "https://www.smogon.com/stats";
const USER_AGENT = "1DIFF/0.1 (https://onediff.app)";
const CUTOFF = 1630;

const text = async (url: string) => {
  const res = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
  if (!res.ok) throw new Error(`Smogon ${res.status} on ${url}`);
  return res.text();
};

/** Recent tournaments that published team lists: a few requests, cached for hours (Limitless asks for calm). */
const TOURNAMENTS = 14;

/** The metagame read from the team lists of the latest Limitless tournaments (no Smogon needed). Null when none. */
export async function getTournamentMeta(): Promise<Meta | null> {
  "use cache: remote";
  cacheLife("hours");
  try {
    const list = (await getTournaments(60)) ?? [];
    // Limitless's "format" field is unreliable ("M-C" or "CUSTOM" for Reg M-D events): the regulation is in the name.
    const sized = list.filter((t) => t.players >= 16).sort((a, b) => b.date.localeCompare(a.date));
    const current = sized.filter((t) => isCurrentRegulationName(t.name));
    const recent = (current.length >= 5 ? current : sized).slice(0, TOURNAMENTS);
    const pages = await Promise.all(recent.map((t) => getTournament(t.id).catch(() => null)));
    return buildTournamentMeta(pages.flatMap((p) => (p?.hasTeams ? [{ tour: p, standings: p.standings }] : [])));
  } catch (e) {
    console.error(e);
    return null;
  }
}

/**
 * The metagame: the monthly ranked statistics of Smogon when they are reachable (with tournament win rates added),
 * else the tournament sample alone, so the site never loses its statistics when Smogon is down.
 */
export async function getMeta(): Promise<Meta | null> {
  const [ladder, tour] = await Promise.all([getLadderMeta(), getTournamentMeta().catch(() => null)]);
  if (!ladder) return tour;
  if (!tour) return ladder;
  // The newest ranked month may still be the previous regulation (Smogon publishes a month after it ends). Then the
  // current regulation's tournaments lead, and the old ladder only lends the spreads they do not give.
  if (!ladder.format.endsWith(REGULATION.suffix) && (tour.sample?.teams ?? 0) >= 30) {
    const spreads = new Map(ladder.mons.map((m) => [m.name, m.spreads]));
    return { ...tour, mons: tour.mons.map((m) => ({ ...m, spreads: m.spreads.length ? m.spreads : (spreads.get(m.name) ?? []) })) };
  }
  const win = new Map(tour.mons.map((m) => [m.name, m.win]));
  return { ...ladder, mons: ladder.mons.map((m) => ({ ...m, win: win.get(m.name) })) };
}

/** The latest month that has the current Champions VGC regulation (the newest month may still be empty). */
async function getLadderMeta(): Promise<Meta | null> {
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
      const meta = { ...buildMeta(month, format, CUTOFF, usage, moveset), source: "smogon" as const };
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

const REPLAYS = "https://replay.pokemonshowdown.com";
/** Showdown format of the current regulation (Reg M-D): to change with the regulation, like the engine formats. */
const REPLAY_FORMAT = FORMATS.double;
const REPLAY_COUNT = 40;

/** The leads of the latest public replays of the current regulation: two small requests per replay at most, cached. */
export async function getLeads(): Promise<Leads | null> {
  "use cache: remote";
  cacheLife("hours");
  try {
    const res = await fetch(`${REPLAYS}/search.json?format=${REPLAY_FORMAT}`, { headers: { "User-Agent": USER_AGENT } });
    if (!res.ok) return null;
    const ids = searchIds((await res.json()) as { id?: unknown; uploadtime?: unknown }[], REPLAY_COUNT);
    const logs = await Promise.all(
      ids.map((id) =>
        fetch(`${REPLAYS}/${id}.log`, { headers: { "User-Agent": USER_AGENT } })
          .then((r) => (r.ok ? r.text() : ""))
          .catch(() => ""),
      ),
    );
    const leads = buildLeads(logs.filter(Boolean));
    return leads.games >= 5 ? leads : null;
  } catch (e) {
    console.error(e);
    return null;
  }
}
