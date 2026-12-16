import { cacheLife } from "next/cache";
import type { Tournament } from "@/esport/liquipedia/tournaments";

/**
 * start.gg, a second source of tournaments next to Liquipedia (Martin, 16/12): the community cups that the wiki
 * does not list. Official GraphQL API, with a personal access token (developer settings of a start.gg account)
 * in STARTGG_TOKEN; without it, nothing is read and the site shows Liquipedia alone.
 * Terms: 80 requests a minute at most; one or two calls every few hours here, cached.
 */
export const STARTGG = "https://www.start.gg";
const API = "https://api.start.gg/gql/alpha";
/** Shown in place of a Liquipedia tier, so these rows sort after the S, A and B tiers. */
export const STARTGG_TIER = "start.gg";

/** start.gg's name of each game we follow there. Add a game here to read its tournaments. */
export const STARTGG_GAMES = { aoe4: "Age of Empires IV", sc2: "StarCraft II" } as const;
export type StartggGame = keyof typeof STARTGG_GAMES;

/** Smaller cups are left out: a bracket of friends is not a tournament to follow. */
const MIN_ENTRANTS = 8;

export const startggEnabled = () => Boolean(process.env.STARTGG_TOKEN);

async function gql<T>(query: string, variables: Record<string, unknown>): Promise<T> {
  const res = await fetch(API, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.STARTGG_TOKEN}`, "User-Agent": "1DIFF/0.1 (+https://onediff.app)" },
    body: JSON.stringify({ query, variables }),
  });
  if (!res.ok) throw new Error(`start.gg ${res.status}`);
  const json = (await res.json()) as { data?: T; errors?: { message: string }[] };
  if (!json.data) throw new Error(`start.gg: ${json.errors?.[0]?.message ?? "no data"}`);
  return json.data;
}

const VIDEOGAME = `query Game($name: String) { videogames(query: { filter: { name: $name }, perPage: 5 }) { nodes { id name } } }`;

const TOURNAMENTS = `query Tournaments($game: ID!, $after: Timestamp, $before: Timestamp) {
  tournaments(query: { perPage: 60, page: 1, sortBy: "startAt asc", filter: { videogameIds: [$game], afterDate: $after, beforeDate: $before } }) {
    nodes {
      name slug startAt endAt isOnline city countryCode
      events(filter: { videogameId: [$game] }) {
        numEntrants
        standings(query: { perPage: 2, page: 1 }) { nodes { placement entrant { name } } }
      }
    }
  }
}`;

export type StartggNode = {
  name: string;
  slug: string;
  startAt: number | null;
  endAt: number | null;
  isOnline: boolean | null;
  city: string | null;
  countryCode: string | null;
  events: { numEntrants: number | null; standings: { nodes: { placement: number; entrant: { name: string } | null }[] } | null }[] | null;
};

const day = (s: number | null) => (s ? new Date(s * 1000).toISOString().slice(0, 10) : null);

/** A start.gg tournament as a row of the same list as Liquipedia's (biggest event of the game for entrants and podium). */
export function toTournament(n: StartggNode, today: string): Tournament | null {
  const events = (n.events ?? []).filter((e) => (e.numEntrants ?? 0) > 0).sort((a, b) => (b.numEntrants ?? 0) - (a.numEntrants ?? 0));
  const main = events[0];
  if (!main || (main.numEntrants ?? 0) < MIN_ENTRANTS) return null;
  const start = day(n.startAt);
  const end = day(n.endAt) ?? start;
  const podium = main.standings?.nodes ?? [];
  const finished = !!end && end < today;
  const place = (p: number) => (finished ? (podium.find((x) => x.placement === p)?.entrant?.name ?? null) : null);
  return {
    name: n.name.trim(),
    url: `${STARTGG}/${n.slug.replace(/^\/+/, "")}`,
    tier: STARTGG_TIER,
    dates: start && end && start !== end ? `${start} – ${end}` : (start ?? ""),
    start,
    end,
    prize: null,
    location: n.isOnline ? "Online" : [n.city, n.countryCode].filter(Boolean).join(", ") || null,
    participants: main.numEntrants,
    winner: place(1),
    runnerUp: place(2),
  };
}

/** Lower case, no accents, no punctuation; "#2", "2" and "II" read alike. */
export function normalizeName(name: string): string[] {
  const roman: Record<string, string> = { i: "1", ii: "2", iii: "3", iv: "4", v: "5", vi: "6", vii: "7", viii: "8", ix: "9", x: "10" };
  return name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/age of empires (iv|4)|aoe ?(iv|4)/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(" ")
    .filter((w) => w && !["the", "a", "of", "season", "edition", "tournament", "cup"].includes(w))
    .map((w) => roman[w] ?? w);
}

/** Two dates spans that meet, with one day of slack (time zones, a final the day after). */
const overlap = (a: Tournament, b: Tournament) => {
  if (!a.start || !b.start) return false;
  const shift = (d: string, n: number) => new Date(Date.parse(d) + n * 86_400_000).toISOString().slice(0, 10);
  return shift(a.start, -1) <= (b.end ?? b.start) && shift(b.start, -1) <= (a.end ?? a.start);
};

/** The same tournament: dates that meet and names that share most of their words, numbers included. */
export function sameTournament(a: Tournament, b: Tournament): boolean {
  if (!overlap(a, b)) return false;
  const x = normalizeName(a.name);
  const y = normalizeName(b.name);
  const nums = (w: string[]) => w.filter((v) => /^\d+$/.test(v)).join(" ");
  // "VES Arena 2" and "VES Arena 3" are two tournaments.
  if (nums(x) && nums(y) && nums(x) !== nums(y)) return false;
  const words = (w: string[]) => new Set(w.filter((v) => !/^\d+$/.test(v)));
  const sx = words(x);
  const sy = words(y);
  if (!sx.size || !sy.size) return false;
  const shared = [...sx].filter((w) => sy.has(w)).length;
  return shared / Math.min(sx.size, sy.size) >= 0.75;
}

/** Liquipedia's list plus the start.gg tournaments it does not have: the wiki row wins (tier, prize, its own page). */
export function mergeTournaments(wiki: Tournament[], startgg: Tournament[]): Tournament[] {
  const extra = startgg.filter((s) => !wiki.some((w) => sameTournament(w, s)));
  return [...wiki, ...extra];
}

/** The tournaments of a game on start.gg, from 60 days back to 60 days ahead. Empty without a token or on error. */
export async function startggTournaments(game: StartggGame): Promise<Tournament[]> {
  "use cache: remote";
  if (!startggEnabled()) {
    cacheLife("hours");
    return [];
  }
  try {
    const games = await gql<{ videogames: { nodes: { id: string; name: string }[] } | null }>(VIDEOGAME, { name: STARTGG_GAMES[game] });
    const id = games.videogames?.nodes.find((g) => g.name.toLowerCase() === STARTGG_GAMES[game].toLowerCase())?.id;
    if (!id) throw new Error(`start.gg: no videogame ${STARTGG_GAMES[game]}`);
    const now = Math.floor(Date.now() / 1000);
    const data = await gql<{ tournaments: { nodes: StartggNode[] } | null }>(TOURNAMENTS, { game: id, after: now - 60 * 86_400, before: now + 60 * 86_400 });
    const today = new Date().toISOString().slice(0, 10);
    cacheLife("hours");
    return (data.tournaments?.nodes ?? []).flatMap((n) => toTournament(n, today) ?? []);
  } catch (e) {
    console.error(e);
    cacheLife("minutes");
    return [];
  }
}
