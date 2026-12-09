import { describe, expect, it } from "vitest";
import search from "./__fixtures__/search.json";
import teams from "./__fixtures__/character-teams.json";
import matches from "./__fixtures__/character-matches.json";
import ladder from "./__fixtures__/ladder.json";
import {
  characterName,
  currentSeason,
  leagueOf,
  matchupRecord,
  matchupTable,
  mainRace,
  raceFromLegacyId,
  raceShare,
  rankSearchHits,
  toLadderRows,
  toMatchLines,
  toSearchHits,
  toSeasonTeams,
  winRate,
  type MatchLine,
  type RawDistinctCharacter,
  type RawMatch,
  type RawTeam,
} from "./model";

describe("SC2 Pulse helpers", () => {
  it("reads races, leagues and names", () => {
    expect(raceFromLegacyId("1.8318104.3")).toBe("zerg");
    expect(raceFromLegacyId("1.11373278.2")).toBe("protoss");
    expect(raceFromLegacyId("weird")).toBeNull();
    expect(mainRace({ ZERG: 979, TERRAN: 856 })).toBe("zerg");
    expect(leagueOf(6)).toBe("grandmaster");
    expect(leagueOf("0")).toBe("bronze");
    expect(leagueOf(9)).toBeNull();
    expect(characterName("SepeSusi#442")).toBe("SepeSusi");
  });

  it("turns a search into hits, the pro first", () => {
    const hits = rankSearchHits(toSearchHits(search as unknown as RawDistinctCharacter[]), "serral");
    expect(hits.length).toBeGreaterThan(0);
    expect(hits[0].pro?.nickname).toBe("Serral");
    expect(hits[0].race).toBe("zerg");
    expect(hits[0].league).toBe("grandmaster");
  });

  it("lists seasons newest first", () => {
    const s = toSeasonTeams(teams as unknown as RawTeam[]);
    expect(s[0].season).toBeGreaterThanOrEqual(s[s.length - 1].season);
    expect(s[0]).toMatchObject({ race: "zerg", league: "grandmaster", region: "EU" });
  });

  it("reads 1v1 games from the player's side", () => {
    const lines = toMatchLines((matches as unknown as { result: RawMatch[] }).result, 5124994);
    expect(lines.length).toBeGreaterThan(0);
    const first = lines[0];
    expect(first.result).toBe("loss");
    expect(first.ratingChange).toBe(-21);
    expect(first.map).toBe("Rainfall LE");
    expect(first.opponent?.race).toBe("protoss");
    expect(first.opponent?.name).toBe("MindelVK");
  });

  it("ranks the ladder and counts races", () => {
    const rows = toLadderRows((ladder as unknown as { result: RawTeam[] }).result);
    expect(rows[0].rating).toBeGreaterThanOrEqual(rows[1].rating);
    expect(rows.find((r) => r.pro?.nickname === "Serral")?.race).toBe("zerg");
    const share = raceShare(rows);
    expect(Math.round(share.reduce((s, r) => s + r.pct, 0))).toBe(100);
  });

  it("finds the running season", () => {
    const seasons = [
      { number: 4, year: 2026, start: "2026-11-09T16:00:00Z", end: "2027-01-04T16:00:00Z", battlenetId: 69, region: "EU" },
      { number: 3, year: 2026, start: "2026-08-01T16:00:00Z", end: "2026-11-09T16:00:00Z", battlenetId: 68, region: "EU" },
      { number: 1, year: 2027, start: "2027-01-04T16:00:00Z", end: "2027-03-04T16:00:00Z", battlenetId: 70, region: "EU" },
    ];
    expect(currentSeason(seasons, "EU", Date.parse("2026-12-06"))).toBe(69);
    expect(currentSeason(seasons, "KR")).toBeNull();
  });

  it("counts the record against each opposing race", () => {
    const line = (result: "win" | "loss" | "other", race: "zerg" | "terran" | null) =>
      ({ result, opponent: race ? { race } : null }) as unknown as MatchLine;
    const rec = matchupRecord([line("win", "zerg"), line("loss", "zerg"), line("win", "zerg"), line("loss", "terran"), line("other", "terran"), line("win", null)]);
    expect(rec).toEqual([
      { race: "terran", wins: 0, losses: 1, rate: 0 },
      { race: "zerg", wins: 2, losses: 1, rate: (2 / 3) * 100 },
    ]);
  });

  it("builds the race against race table, counting each game once", () => {
    const g = (id: number, race: "terran" | "zerg" | "protoss", opponentRace: "terran" | "zerg" | "protoss", result: "win" | "loss") => ({ id, race, opponentRace, result });
    const t = matchupTable([g(1, "terran", "zerg", "win"), g(1, "zerg", "terran", "loss"), g(2, "zerg", "terran", "win"), g(3, "terran", "terran", "win")]);
    expect(t["terran-zerg"]).toMatchObject({ wins: 1, losses: 1, rate: 50 });
    expect(t["zerg-terran"]).toMatchObject({ wins: 1, losses: 1, rate: 50 });
    expect(t["terran-terran"]).toBeUndefined();
  });
});

describe("SC2 Pulse small helpers", () => {
  it("computes a win rate, null without games", () => {
    expect(winRate(3, 1)).toBe(75);
    expect(winRate(0, 0)).toBeNull();
  });
  it("shares races in percent, leaving random out", () => {
    const share = raceShare([{ race: "zerg" }, { race: "zerg" }, { race: "terran" }, { race: "random" }, { race: null }]);
    expect(share.find((s) => s.race === "zerg")).toMatchObject({ count: 2 });
    expect(share.find((s) => s.race === "zerg")!.pct).toBeCloseTo(66.67, 1);
    expect(raceShare([]).every((s) => s.pct === 0)).toBe(true);
  });
  it("reads the main race and the legacy id race", () => {
    expect(mainRace({ ZERG: 5, TERRAN: 20 })).toBe("terran");
    expect(mainRace(null)).toBeNull();
    expect(raceFromLegacyId("1.8318104.3")).toBe("zerg");
    expect(raceFromLegacyId(undefined)).toBeNull();
  });
  it("counts a game seen from both sides once in the matchup table and ignores mirrors", () => {
    const t = matchupTable([
      { id: 1, race: "zerg", opponentRace: "terran", result: "win" },
      { id: 1, race: "terran", opponentRace: "zerg", result: "loss" },
      { id: 2, race: "zerg", opponentRace: "zerg", result: "win" },
    ]);
    expect(t["zerg-terran"]).toMatchObject({ wins: 1, losses: 0, rate: 100 });
    expect(t["terran-zerg"]).toMatchObject({ wins: 0, losses: 1, rate: 0 });
    expect(Object.keys(t)).toHaveLength(2);
  });
});
