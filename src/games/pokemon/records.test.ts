import { describe, expect, it } from "vitest";
import type { Battle } from "./components/my-data";
import { kindOf, seasonAt, seasonOf, teamRecords } from "./records";

const b = (id: string, at: string, win: boolean, teamId: string, extra: Partial<Battle> = {}): Battle => ({ id, at, mode: "double", win, teamId, picks: [], lead: [], opp: [], oppLead: [], oppName: "", timeline: [], lesson: "", ...extra });

describe("team records", () => {
  const list = [
    b("1", "2026-12-20T10:00:00Z", true, "froslass"),
    b("2", "2026-12-21T10:00:00Z", true, "froslass"),
    b("3", "2026-11-28T10:00:00Z", false, "froslass"),
    b("4", "2026-12-22T10:00:00Z", false, "rain"),
    b("5", "2026-12-22T11:00:00Z", true, "rain", { training: true }),
    b("6", "2026-12-23T11:00:00Z", true, "rain", { season: "M-7" }),
  ];
  it("counts the current season and the total of each team", () => {
    const r = teamRecords(list, "M-9");
    const fro = r.find((x) => x.teamId === "froslass")!;
    expect(fro.season).toMatchObject({ wins: 2, losses: 0, games: 2, rate: 100 });
    expect(fro.total).toMatchObject({ wins: 2, losses: 1, games: 3 });
    expect(fro.total.rate).toBeCloseTo(66.7, 1);
    expect(fro.bySeason.map((s) => s.season)).toEqual(["M-9", "M-8"]);
  });
  it("uses the real season dates, and the calendar month after the last known season", () => {
    expect(seasonAt("2026-12-02T00:00:00Z")).toBe("M-9");
    expect(seasonAt("2026-12-01T23:59:59Z")).toBe("M-8");
    expect(seasonAt("2027-01-05T12:00:00Z")).toBe("M-9");
    expect(seasonAt("2027-01-06T00:00:00Z")).toBe("2027-01");
  });
  it("leaves out training battles and honours a season written on a battle", () => {
    const rain = teamRecords(list, "M-9").find((x) => x.teamId === "rain")!;
    expect(rain.total.games).toBe(2);
    expect(rain.season.games).toBe(1); // the M-7 battle is not in M-9
    expect(seasonOf(list[5])).toBe("M-7");
  });
  it("keeps ranked, training and duel results apart", () => {
    const mixed = [b("a", "2026-12-20T10:00:00Z", true, "t"), b("b", "2026-12-20T11:00:00Z", false, "t", { training: true }), b("c", "2026-12-20T12:00:00Z", true, "t", { duel: true })];
    expect(mixed.map(kindOf)).toEqual(["ranked", "training", "duel"]);
    expect(teamRecords(mixed, "M-9", "training")[0].total).toMatchObject({ wins: 0, losses: 1 });
    expect(teamRecords(mixed, "M-9", "duel")[0].total).toMatchObject({ wins: 1, losses: 0 });
    expect(teamRecords(mixed, "M-9")[0].total.games).toBe(1);
  });
});
