import { cacheLife } from "next/cache";
import { pandaEnabled } from "@/esport/pandascore/client";
import type { EsMatch, EsTeam, EsTournament, EsTournamentCard } from "./model";

// LoL pro play from PandaScore (token on the server only): reliable, with team logos, winners and broadcasts.
// Null when the token is missing or the API doesn't answer, so the pages can fall back on Leaguepedia.

type RawTeam = { id?: number; name?: string; acronym?: string | null; image_url?: string | null };
type RawMatch = {
  id?: number;
  name?: string;
  scheduled_at?: string | null;
  begin_at?: string | null;
  status?: string;
  winner_id?: number | null;
  number_of_games?: number | null;
  opponents?: { opponent?: RawTeam }[];
  results?: { score?: number | null; team_id?: number }[];
  streams_list?: { raw_url?: string | null; main?: boolean; language?: string }[];
  tournament?: { id?: number; name?: string; tier?: string | null } | null;
  league?: { name?: string } | null;
  serie?: { full_name?: string; name?: string } | null;
};
type RawTournament = {
  id?: number;
  name?: string;
  tier?: string | null;
  begin_at?: string | null;
  end_at?: string | null;
  winner_id?: number | null;
  winner_type?: string | null;
  league?: { name?: string } | null;
  serie?: { full_name?: string; name?: string } | null;
  teams?: RawTeam[];
  prizepool?: string | null;
};

const TIERS = ["s", "a"];
// Leagues Martin wants whatever PandaScore's tier says (the French LFL, for one, is not tier S or A).
const LEAGUES = /\b(LEC|LCK|LPL|LCS|LTA|CBLOL|LCP|LFL|LJL|VCS|PCS|LLA|MSI|Worlds|First Stand|EMEA Masters|Prime League|Superliga|LVP|NLC|Arabian League|TCL)\b/i;
const https = (u?: string | null) => (u ? (u.startsWith("http://") ? `https://${u.slice(7)}` : u) : null);
const day = (iso?: string | null) => (iso ? iso.slice(0, 10) : "");
const shift = (offset: number) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);

/**
 * `tournaments/{id}` has no LoL-only form: the lists (running, upcoming, past) live under /lol/, a single tournament
 * and its matches under the generic /tournaments/ (a /lol/tournaments/{id} call answers 404, which broke LoL votes).
 */
async function get<T>(path: string, query: Record<string, string>, generic = false): Promise<T[]> {
  const url = new URL(`https://api.pandascore.co/${generic ? "" : "lol/"}${path}`);
  for (const [k, v] of Object.entries(query)) url.searchParams.set(k, v);
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${process.env.PANDASCORE_TOKEN}`, Accept: "application/json" },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`PandaScore ${generic ? "" : "lol/"}${path} ${res.status}`);
  const j: unknown = await res.json();
  return Array.isArray(j) ? (j as T[]) : [j as T];
}

export function parsePandaTournament(r: RawTournament): { t: EsTournamentCard; teams: EsTeam[] } | null {
  if (!r.id) return null;
  const league = r.league?.name ?? "";
  const serie = r.serie?.full_name ?? r.serie?.name ?? "";
  const teams: EsTeam[] = (r.teams ?? []).flatMap((x) => (x.name ? [{ name: x.name, short: x.acronym ?? null, logo: https(x.image_url) }] : []));
  const winner = r.winner_type === "Team" && r.winner_id ? ((r.teams ?? []).find((x) => x.id === r.winner_id)?.name ?? null) : null;
  const t: EsTournament = {
    page: String(r.id),
    name: [league, serie, r.name].filter(Boolean).join(" "),
    league,
    region: "",
    country: null,
    start: day(r.begin_at),
    end: day(r.end_at) || day(r.begin_at),
    prize: r.prizepool ?? null,
    playoffs: /playoff|final|knockout/i.test(r.name ?? ""),
  };
  return { t: { ...t, winner, runnerUp: null, finalScore: null }, teams };
}

export function parsePandaMatch(r: RawMatch): { m: EsMatch; teams: EsTeam[] } | null {
  const date = r.scheduled_at ?? r.begin_at;
  if (!r.id || !date || r.status === "canceled") return null;
  const opp = (r.opponents ?? []).map((o) => o.opponent ?? {});
  const known = opp.length === 2 && opp.every((o) => o.name);
  const side = (i: number) => (known ? (opp[i].name ?? null) : (opp[i]?.name ?? null));
  const score = (i: number): number | null => {
    const id = opp[i]?.id;
    const v = (r.results ?? []).find((x) => x.team_id === id)?.score;
    return typeof v === "number" ? v : null;
  };
  const w = known && r.winner_id != null ? opp.findIndex((o) => o.id === r.winner_id) : -1;
  const streams = r.streams_list ?? [];
  const stream = (streams.find((s) => s.main) ?? streams[0])?.raw_url ?? null;
  const stage = (r.name ?? "").split(":")[0].trim();
  return {
    m: {
      id: String(r.id),
      tournament: String(r.tournament?.id ?? ""),
      stage: /^match \d+$/i.test(stage) ? "" : stage,
      n: Date.parse(date) / 60_000,
      date: new Date(date).toISOString(),
      hasTime: true,
      teams: [side(0), side(1)],
      score: [score(0), score(1)],
      winner: w === 0 ? 1 : w === 1 ? 2 : 0,
      bestOf: r.number_of_games ?? null,
      stream: https(stream),
      replay: null,
    },
    teams: opp.flatMap((o) => (o.name ? [{ name: o.name, short: o.acronym ?? null, logo: https(o.image_url) }] : [])),
  };
}

const keep = (tier?: string | null, league?: string | null) => tier == null || TIERS.includes(tier.toLowerCase()) || LEAGUES.test(league ?? "");

/** Several pages: with every tier mixed in a date-sorted list, one page of 50 held mostly small leagues and cut the big ones. */
async function pages<T>(path: string, query: Record<string, string>, count = 4): Promise<T[]> {
  const out: T[] = [];
  for (let page = 1; page <= count; page++) {
    const rows = await get<T>(path, { ...query, "page[size]": "100", "page[number]": String(page) });
    out.push(...rows);
    if (rows.length < 100) break;
  }
  return out;
}

function teamMap(list: EsTeam[]): Record<string, EsTeam> {
  const out: Record<string, EsTeam> = {};
  for (const t of list) if (!out[t.name] || (!out[t.name].logo && t.logo)) out[t.name] = t;
  return out;
}

export async function pandaOverview() {
  "use cache: remote";
  if (!pandaEnabled()) return null;
  try {
    const q = {};
    const [running, upcoming, past, mRun, mUp, mPast] = await Promise.all([
      pages<RawTournament>("tournaments/running", q, 2),
      pages<RawTournament>("tournaments/upcoming", { ...q, sort: "begin_at" }, 3),
      pages<RawTournament>("tournaments/past", { ...q, sort: "-end_at" }, 2),
      pages<RawMatch>("matches/running", q, 2),
      pages<RawMatch>("matches/upcoming", { ...q, sort: "scheduled_at" }, 4),
      pages<RawMatch>("matches/past", { ...q, sort: "-scheduled_at" }, 3),
    ]);
    const since = shift(-120);
    const until = shift(60);
    const parsed = [...running, ...upcoming, ...past]
      .filter((r) => keep(r.tier, r.league?.name))
      .map(parsePandaTournament)
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .filter((x) => x.t.end >= since && x.t.start <= until);
    const seen = new Set<string>();
    const tournaments = parsed
      .filter((x) => (seen.has(x.t.page) ? false : (seen.add(x.t.page), true)))
      .map((x) => x.t)
      .sort((a, b) => b.start.localeCompare(a.start));
    const matches: { m: EsMatch; teams: EsTeam[] }[] = [...mRun, ...mUp, ...mPast]
      .filter((r) => keep(r.tournament?.tier, r.league?.name))
      .map(parsePandaMatch)
      .filter((x): x is NonNullable<typeof x> => x !== null);
    const ids = new Set<string>();
    const unique = matches.filter((x) => (ids.has(x.m.id) ? false : (ids.add(x.m.id), true)));
    unique.sort((a, b) => a.m.date.localeCompare(b.m.date));
    cacheLife({ stale: 120, revalidate: 300, expire: 3600 });
    return {
      tournaments,
      matches: unique.map((x) => x.m),
      teams: teamMap([...parsed.flatMap((x) => x.teams), ...unique.flatMap((x) => x.teams)]),
    };
  } catch (e) {
    console.error(e);
    cacheLife("minutes");
    return null;
  }
}

export async function pandaTournament(id: string) {
  "use cache: remote";
  if (!pandaEnabled()) return null;
  try {
    const [[raw], rows] = await Promise.all([
      get<RawTournament>(`tournaments/${id}`, {}, true),
      get<RawMatch>(`tournaments/${id}/matches`, { "page[size]": "100", sort: "scheduled_at" }, true),
    ]);
    const p = parsePandaTournament(raw);
    if (!p) {
      cacheLife("hours");
      return "missing" as const;
    }
    const ms = rows.map(parsePandaMatch).filter((x): x is NonNullable<typeof x> => x !== null);
    // The runner-up and the score come from the last played match of a decided tournament.
    const last = [...ms].reverse().find((x) => x.m.winner !== 0);
    const card: EsTournamentCard = { ...p.t };
    if (last && card.winner && last.m.teams.includes(card.winner)) {
      const wi = last.m.teams.indexOf(card.winner);
      card.runnerUp = last.m.teams[wi === 0 ? 1 : 0];
      card.finalScore = [last.m.score[wi] ?? 0, last.m.score[wi === 0 ? 1 : 0] ?? 0];
    }
    cacheLife({ stale: 120, revalidate: 300, expire: 3600 });
    return { tournament: card, matches: ms.map((x) => x.m), teams: teamMap([...p.teams, ...ms.flatMap((x) => x.teams)]) };
  } catch (e) {
    console.error(e);
    cacheLife("minutes");
    return null;
  }
}
