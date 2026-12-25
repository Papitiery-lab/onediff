import { describe, expect, it } from "vitest";
import type { Battle } from "./components/my-data";
import { seasonOf, teamRecords } from "./records";

const b = (id: string, at: string, win: boolean, teamId: string, extra: Partial<Battle> = {}): Battle => ({ id, at, mode: "double", win, teamId, picks: [], lead: [], opp: [], oppLead: [], oppName: "", timeline: [], lesson: "", ...extra });

describe("team records", () => {
  const list = [
    b("1", "2026-12-20T10:00:00Z", true, "froslass"),
    b("2", "2026-12-21T10:00:00Z", true, "froslass"),
    b("3", "2026-11-28T10:00:00Z", false, "froslass"),
    b("4", "2026-12-22T10:00:00Z", false, "rain"),
    b("5", "2026-12-22T11:00:00Z", true, "rain", { training: true }),
    b("6", "2026-12-23T11:00:00Z", true, "rain", { season: "M-9" }),
  ];
  it("counts the current season and the total of each team", () => {
    const r = teamRecords(list, "2026-12");
    const fro = r.find((x) => x.teamId === "froslass")!;
    expect(fro.season).toMatchObject({ wins: 2, losses: 0, games: 2, rate: 100 });
    expect(fro.total).toMatchObject({ wins: 2, losses: 1, games: 3 });
    expect(fro.total.rate).toBeCloseTo(66.7, 1);
    expect(fro.bySeason.map((s) => s.season)).toEqual(["2026-12", "2026-11"]);
  });
  it("leaves out training battles and honours a season written on a battle", () => {
    const rain = teamRecords(list, "2026-12").find((x) => x.teamId === "rain")!;
    expect(rain.total.games).toBe(2);
    expect(rain.season.games).toBe(1);
    expect(seasonOf(list[5])).toBe("M-9");
  });
});
