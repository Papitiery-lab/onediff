import { describe, expect, it } from "vitest";
import { bestTeams, CIV_PROFILES, teamModel, teamPlan, winChance, type SampleMode } from "./teams";
import data from "./data/team-sample.json";

const sample: SampleMode = {
  games: 100,
  rating: 1300,
  civs: { french: [60, 100], english: [50, 100], mongols: [50, 100], rus: [40, 100] },
  pairs: { "english+french": [80, 100], "mongols+rus": [20, 100] },
  vs: {},
};

describe("teamModel", () => {
  it("rewards pairs that win more together than apart", () => {
    const m = teamModel(sample, {});
    expect(m.synergy("french", "english").value).toBeGreaterThan(0);
    expect(m.synergy("rus", "mongols").value).toBeLessThan(0);
    expect(m.synergy("rus", "french")).toEqual({ value: 0, games: 0, winRate: null });
  });

  it("keeps a pair's effect bounded", () => {
    const m = teamModel({ ...sample, pairs: { "english+french": [1000, 1000] } }, {});
    expect(m.synergy("english", "french").value).toBeLessThanOrEqual(0.35);
  });

  it("uses aoe4world win rates for the strength of a civ", () => {
    const m = teamModel(sample, { rus: 55 });
    expect(m.strength("rus")).toBeGreaterThan(0);
    expect(m.strength("french")).toBeGreaterThan(0);
  });

  it("estimates a team against another", () => {
    const m = teamModel(sample, {});
    expect(winChance(m, ["english", "french"], ["mongols", "rus"])).toBeGreaterThan(0.5);
    expect(winChance(m, ["mongols", "rus"], ["english", "french"])).toBeLessThan(0.5);
  });
});

describe("bestTeams", () => {
  it("ranks teams that hold the fixed civs, with different civs", () => {
    const m = teamModel(sample, {});
    const teams = bestTeams(m, 2, { fixed: ["english"], civs: ["english", "french", "mongols", "rus"] });
    expect(teams[0].civs).toEqual(["english", "french"]);
    expect(teams.every((t) => t.civs.length === 2 && t.civs[0] === "english" && t.civs[1] !== "english")).toBe(true);
  });

  it("runs on the real sample for every mode", () => {
    for (const mode of ["rm_2v2", "rm_3v3", "rm_4v4"] as const) {
      const m = teamModel((data as unknown as { modes: Record<string, SampleMode> }).modes[mode], {});
      const size = Number(mode[3]);
      const teams = bestTeams(m, size, { limit: 5 });
      expect(teams).toHaveLength(5);
      expect(new Set(teams[0].civs).size).toBe(size);
    }
  });
});

describe("teamPlan", () => {
  it("has a profile for every civ of the sample", () => {
    for (const c of Object.keys((data as unknown as { modes: { rm_2v2: SampleMode } }).modes.rm_2v2.civs)) expect(CIV_PROFILES[c], c).toBeDefined();
  });

  it("gives a protector to a team of boomers, and pockets to the safest civs", () => {
    const plan = teamPlan(teamModel(sample, {}), ["rus", "ottomans", "abbasid_dynasty"]);
    expect(plan.players.filter((p) => p.role === "pressure")).toHaveLength(1);
    expect(plan.players.filter((p) => p.position === "pocket")).toHaveLength(1);
    expect(plan.players.find((p) => p.position === "pocket")?.civ).toBe("abbasid_dynasty");
  });

  it("warns about the enemy plan and names who answers their army", () => {
    const plan = teamPlan(teamModel(sample, {}), ["english", "french"], ["mongols", "golden_horde"]);
    expect(plan.enemy.find((l) => l.key === "rush")?.values?.civs).toEqual(["mongols", "golden_horde"]);
    const answer = plan.enemy.find((l) => l.key === "answer" && l.values?.army === "cav");
    expect(answer?.values?.civs).toEqual(["english"]);
    expect(plan.team.some((l) => l.key === "noFront")).toBe(false);
  });

  it("points out missing unit kinds", () => {
    const plan = teamPlan(teamModel(sample, {}), ["vikings", "byzantines"]);
    expect(plan.team.map((l) => l.key)).toContain("noRanged");
  });
});
