import { describe, expect, it } from "vitest";
import matchRows from "./__fixtures__/matches.json";
import tournamentRows from "./__fixtures__/tournaments.json";
import { finalOf, isLive, matchLists, parseMatch, parseMatches, parseTournament, predictionTournaments, stageKey, stages, standings, statusOn, teamsOf, withWinner } from "./model";

const WORLDS = "2026 Season World Championship/Main Event";
const all = parseMatches(matchRows as never);
const worlds = all.filter((m) => m.tournament === WORLDS);
const lec = all.filter((m) => m.tournament === "LEC/2026 Season/Summer Season");

describe("matches", () => {
  it("reads a Leaguepedia row", () => {
    const final = worlds.find((m) => m.stage === "Finals")!;
    expect(final).toMatchObject({
      teams: ["Bilibili Gaming", "Gen.G"],
      score: [3, 1],
      winner: 1,
      bestOf: 5,
      date: "2026-11-14T19:00:00Z",
      stream: "https://www.twitch.tv/riotgames",
      replay: "https://youtu.be/DPAay3UOWsc",
    });
  });

  it("drops cancelled matches and ignores a winner when a team is still unknown", () => {
    const base = { DateTime_UTC: "2026-11-14 19:00:00", MatchId: "x", OverviewPage: "p", Team1: "T1", Team2: "TBD", Winner: "1" };
    expect(parseMatch({ ...base, IsNullified: "1" })).toBeNull();
    expect(parseMatch(base)).toMatchObject({ teams: ["T1", null], winner: 0 });
  });
});

describe("tournaments", () => {
  it("finds the winner of a tournament from its final, and none for a regular season", () => {
    const t = parseTournament(tournamentRows.find((r) => r.OverviewPage === WORLDS) as never);
    expect(t).toMatchObject({ name: "Worlds 2026 Main Event", start: "2026-10-23", end: "2026-11-14", region: "International" });
    expect(finalOf(worlds)?.stage).toBe("Finals");
    expect(withWinner(t, worlds)).toMatchObject({ winner: "Bilibili Gaming", runnerUp: "Gen.G", finalScore: [3, 1] });
    expect(withWinner(t, lec).winner).toBeNull();
  });

  it("tells ongoing from upcoming and finished", () => {
    const t = { start: "2026-10-23", end: "2026-11-14" };
    expect(statusOn(t, "2026-10-01")).toBe("upcoming");
    expect(statusOn(t, "2026-11-14")).toBe("ongoing");
    expect(statusOn(t, "2026-11-15")).toBe("finished");
  });
});

describe("stages and standings", () => {
  it("puts the finals first, and the latest match first inside a stage", () => {
    const s = stages(worlds);
    expect(s[0].name).toBe("Finals");
    expect(s.map((x) => x.name).slice(0, 3)).toEqual(["Finals", "Semifinals", "Quarterfinals"]);
    const dates = s.find((x) => x.name === "Round 1")!.matches.map((m) => m.date);
    expect([...dates].sort().reverse()).toEqual(dates);
  });

  it("translates the wiki's tab names", () => {
    expect(stageKey("Finals")).toEqual({ key: "final" });
    expect(stageKey("Week 3")).toEqual({ key: "week", n: "3" });
    expect(stageKey("Lower Bracket Round 2")).toEqual({ key: "raw", text: "Lower Bracket Round 2" });
  });

  it("builds a league table from the weeks, wins first", () => {
    const table = standings(lec);
    expect(table.length).toBeGreaterThanOrEqual(8);
    const games = lec.filter((m) => m.winner !== 0).length;
    expect(table.reduce((s, r) => s + r.wins, 0)).toBe(games);
    expect(table.reduce((s, r) => s + r.losses, 0)).toBe(games);
    for (let i = 1; i < table.length; i++) expect(table[i - 1].wins).toBeGreaterThanOrEqual(table[i].wins);
    expect(standings(worlds)).toEqual([]);
  });

  it("lists every team once", () => {
    const names = teamsOf(worlds);
    expect(new Set(names).size).toBe(names.length);
    expect(names).toContain("T1");
  });
});

describe("live and upcoming", () => {
  const base = parseMatch({ DateTime_UTC: "2026-12-10 18:00:00", MatchId: "m", OverviewPage: "p", Team1: "T1", Team2: "Gen.G", HasTime: "1", Tab: "Week 1", N_MatchInPage: "1" })!;
  it("is live from the start until a winner is known, for at most six hours", () => {
    const start = Date.parse(base.date);
    expect(isLive(base, start - 60_000)).toBe(false);
    expect(isLive(base, start + 3600_000)).toBe(true);
    expect(isLive(base, start + 7 * 3600_000)).toBe(false);
    expect(isLive({ ...base, winner: 1 }, start + 3600_000)).toBe(false);
  });

  it("separates live, next and finished matches", () => {
    const now = Date.parse(base.date) + 1800_000;
    const later = { ...base, id: "later", date: "2026-12-11T18:00:00Z" };
    const done = { ...base, id: "done", date: "2026-12-09T18:00:00Z", winner: 2 as const };
    const l = matchLists([done, base, later], now);
    expect(l.live.map((m) => m.id)).toEqual(["m"]);
    expect(l.upcoming.map((m) => m.id)).toEqual(["later"]);
    expect(l.results.map((m) => m.id)).toEqual(["done"]);
  });
});

describe("predictionTournaments", () => {
  const m = (id: string, tournament: string, date: string) =>
    ({ id, tournament, stage: "", n: 0, date, hasTime: true, teams: ["A", "B"], score: [null, null], winner: 0, bestOf: 3, stream: null, replay: null }) as never;
  const now = Date.parse("2026-12-08T12:00:00Z");

  it("lists the tournaments of upcoming matches even when their dates say they are over", () => {
    const o = {
      // PandaScore with no end date: the tournament looks like a one-day event that ended long ago.
      tournaments: [{ page: "111", start: "2026-11-01", end: "2026-11-01" }],
      matches: [m("1", "111", "2026-12-09T15:00:00Z"), m("2", "222", "2026-12-08T18:00:00Z"), m("3", "111", "2026-12-10T15:00:00Z")],
    };
    expect(predictionTournaments(o, now)).toEqual(["222", "111"]);
  });

  it("keeps ongoing tournaments by date and caps the list", () => {
    const o = { tournaments: [{ page: "9", start: "2026-12-01", end: "2026-12-20" }], matches: [] };
    expect(predictionTournaments(o, now)).toEqual(["9"]);
    const many = Array.from({ length: 12 }, (_, i) => m(String(i), `t${i}`, "2026-12-09T15:00:00Z"));
    expect(predictionTournaments({ tournaments: [], matches: many }, now)).toHaveLength(8);
  });
});
