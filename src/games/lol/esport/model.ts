import { col, type Row } from "@/games/lol/leaguepedia/cargo";

// LoL e-sport as 1DIFF shows it, built from Leaguepedia Cargo rows. Pure functions: the pages and the tests share them.

export type EsTeam = { name: string; short: string | null; logo: string | null };

export type EsMatch = {
  id: string;
  /** Wiki page of the tournament. */
  tournament: string;
  /** "Finals", "Week 3", "Round 2"… as the wiki writes it. */
  stage: string;
  /** Order of the match in the whole tournament. */
  n: number;
  /** ISO date-time in UTC. */
  date: string;
  hasTime: boolean;
  teams: [string | null, string | null];
  score: [number | null, number | null];
  winner: 0 | 1 | 2;
  bestOf: number | null;
  /** Twitch or YouTube address of the broadcast. */
  stream: string | null;
  /** Highlights video, when the wiki has one. */
  replay: string | null;
};

export type EsTournament = {
  page: string;
  name: string;
  league: string;
  region: string;
  country: string | null;
  /** YYYY-MM-DD. */
  start: string;
  end: string;
  prize: string | null;
  playoffs: boolean;
};

export type EsTournamentCard = EsTournament & { winner: string | null; runnerUp: string | null; finalScore: [number, number] | null };

const num = (v: string) => (v !== "" && Number.isFinite(Number(v)) ? Number(v) : null);
const team = (v: string) => (v && v.toLowerCase() !== "tbd" ? v : null);
const web = (v: string) => (/^https:\/\//.test(v) ? v : v.startsWith("http://") ? `https://${v.slice(7)}` : null);

export function parseTournament(r: Row): EsTournament {
  return {
    page: r.OverviewPage,
    name: r.Name,
    league: r.League,
    region: r.Region,
    country: r.Country || null,
    start: r.DateStart,
    end: r.Date || r.DateStart,
    prize: r.Prizepool || null,
    playoffs: r.IsPlayoffs === "1",
  };
}

/** A MatchSchedule row, or null when it is cancelled or has no date. */
export function parseMatch(r: Row): EsMatch | null {
  const raw = col(r, "DateTime_UTC");
  if (!raw || r.IsNullified === "1") return null;
  const teams: [string | null, string | null] = [team(r.Team1), team(r.Team2)];
  const score: [number | null, number | null] = [num(r.Team1Score), num(r.Team2Score)];
  const bestOf = num(r.BestOf);
  let winner: 0 | 1 | 2 = r.Winner === "1" ? 1 : r.Winner === "2" ? 2 : 0;
  // A winner is only real when both teams are known (the wiki pre-fills "Winner" on empty brackets).
  if (!teams[0] || !teams[1]) winner = 0;
  return {
    id: r.MatchId,
    tournament: r.OverviewPage,
    stage: r.Tab || "",
    n: num(col(r, "N_MatchInPage")) ?? 0,
    date: `${raw.replace(" ", "T")}Z`,
    hasTime: r.HasTime !== "0",
    teams,
    score,
    winner,
    bestOf,
    stream: web(r.Stream ?? ""),
    replay: web(r.VodHighlights ?? ""),
  };
}

export const parseMatches = (rows: Row[]) => rows.map(parseMatch).filter((m): m is EsMatch => m !== null);

/** The last match played of a tournament, when it is a final: "Finals", "Grand Final". */
export function finalOf(matches: EsMatch[]): EsMatch | null {
  const played = matches.filter((m) => m.winner !== 0);
  if (played.length === 0) return null;
  const last = played.reduce((a, b) => (b.n > a.n ? b : a));
  return /final/i.test(last.stage) && !/semi|quarter/i.test(last.stage) ? last : null;
}

export function withWinner(t: EsTournament, matches: EsMatch[]): EsTournamentCard {
  const f = finalOf(matches);
  if (!f) return { ...t, winner: null, runnerUp: null, finalScore: null };
  const w = f.winner === 1 ? 0 : 1;
  return {
    ...t,
    winner: f.teams[f.winner - 1],
    runnerUp: f.teams[w === 0 ? 1 : 0],
    finalScore: [f.score[f.winner - 1] ?? 0, f.score[w === 0 ? 1 : 0] ?? 0],
  };
}

export type Status = "ongoing" | "upcoming" | "finished";

/** Where a tournament stands on a given day (YYYY-MM-DD, Paris time). */
export function statusOn(t: Pick<EsTournament, "start" | "end">, today: string): Status {
  if (today < t.start) return "upcoming";
  return today > t.end ? "finished" : "ongoing";
}

/** Paris-time day of an ISO date-time. */
export const parisDay = (iso: string) => new Date(iso).toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });

/** From its start until it has a winner, at most six hours (best-of-fives run long). */
export function isLive(m: EsMatch, now: number): boolean {
  if (m.winner !== 0 || !m.teams[0] || !m.teams[1] || !m.hasTime) return false;
  const t = Date.parse(m.date);
  return t <= now && now < t + 6 * 3600_000;
}

// ---------- Stages ----------

export type StageKey =
  | { key: "final" }
  | { key: "thirdPlace" }
  | { key: "semifinal" }
  | { key: "quarterfinal" }
  | { key: "round"; n: string }
  | { key: "week"; n: string }
  | { key: "day"; n: string }
  | { key: "playIn" }
  | { key: "raw"; text: string };

/** The wiki's tab names, as keys the page translates. Anything unknown stays as written. */
export function stageKey(stage: string): StageKey {
  const s = stage.trim();
  let m: RegExpMatchArray | null;
  if (/^(grand )?finals?$/i.test(s)) return { key: "final" };
  if (/^(third|3rd) place/i.test(s)) return { key: "thirdPlace" };
  if (/^semi-?finals?$/i.test(s)) return { key: "semifinal" };
  if (/^quarter-?finals?$/i.test(s)) return { key: "quarterfinal" };
  if ((m = s.match(/^round (\d+)$/i))) return { key: "round", n: m[1] };
  if ((m = s.match(/^week (\d+)$/i))) return { key: "week", n: m[1] };
  if ((m = s.match(/^(?:day|matchday) (\d+)$/i))) return { key: "day", n: m[1] };
  if (/^play-?ins?$/i.test(s)) return { key: "playIn" };
  return { key: "raw", text: s };
}

export type Stage = { name: string; matches: EsMatch[] };

/** Stages with the latest first (finals on top), and the latest match first inside each. */
export function stages(matches: EsMatch[]): Stage[] {
  const by = new Map<string, EsMatch[]>();
  for (const m of matches) by.set(m.stage, [...(by.get(m.stage) ?? []), m]);
  return [...by.entries()]
    .map(([name, ms]) => ({ name, matches: ms.sort((a, b) => b.date.localeCompare(a.date) || b.n - a.n) }))
    .sort((a, b) => Math.max(...b.matches.map((m) => m.n)) - Math.max(...a.matches.map((m) => m.n)));
}

// ---------- Standings ----------

export type Standing = { team: string; wins: number; losses: number; gamesWon: number; gamesLost: number };

/** League table from the regular-season weeks ("Week 3"…), or [] when the tournament has none. */
export function standings(matches: EsMatch[]): Standing[] {
  const rows = new Map<string, Standing>();
  const row = (name: string) => {
    let r = rows.get(name);
    if (!r) rows.set(name, (r = { team: name, wins: 0, losses: 0, gamesWon: 0, gamesLost: 0 }));
    return r;
  };
  for (const m of matches) {
    const k = stageKey(m.stage).key;
    if ((k !== "week" && k !== "day") || m.winner === 0 || !m.teams[0] || !m.teams[1]) continue;
    for (const i of [0, 1] as const) {
      const r = row(m.teams[i]!);
      r.gamesWon += m.score[i] ?? 0;
      r.gamesLost += m.score[1 - i] ?? 0;
      if (m.winner === i + 1) r.wins++;
      else r.losses++;
    }
  }
  return [...rows.values()].sort(
    (a, b) => b.wins - a.wins || a.losses - b.losses || b.gamesWon - b.gamesLost - (a.gamesWon - a.gamesLost) || a.team.localeCompare(b.team),
  );
}

/** Every team that appears in the matches. */
export const teamsOf = (matches: EsMatch[]): string[] => [...new Set(matches.flatMap((m) => m.teams).filter((t): t is string => t !== null))];

/** Live and next matches, then the latest results (newest first), among matches around today. */
export function matchLists(matches: EsMatch[], now: number) {
  const live = matches.filter((m) => isLive(m, now));
  const upcoming = matches.filter((m) => m.winner === 0 && !isLive(m, now) && Date.parse(m.date) > now && m.teams[0] && m.teams[1]);
  const results = matches.filter((m) => m.winner !== 0).sort((a, b) => b.date.localeCompare(a.date));
  return { live, upcoming, results };
}

/**
 * Tournaments to list on the predictions page: the ones the LoL e-sport page itself shows matches for (live or
 * still to come), soonest first, then tournaments whose dates cover today. Matches decide, not tournament dates:
 * PandaScore often has no end date (or a wrong one), which hid tournaments that had matches open for votes.
 */
export function predictionTournaments(
  o: { tournaments: Pick<EsTournament, "page" | "start" | "end">[]; matches: EsMatch[] },
  now: number,
  max = 8,
): string[] {
  const out: string[] = [];
  const add = (page: string) => {
    if (page && !out.includes(page)) out.push(page);
  };
  const { live, upcoming } = matchLists(o.matches, now);
  for (const m of [...live, ...upcoming].sort((a, b) => a.date.localeCompare(b.date))) add(m.tournament);
  const today = new Date(now).toISOString().slice(0, 10);
  const soon = new Date(now + 14 * 86400000).toISOString().slice(0, 10);
  for (const t of o.tournaments) if (t.start <= soon && t.end >= today) add(t.page);
  return out.slice(0, max);
}
