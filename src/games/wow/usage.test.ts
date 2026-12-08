import { describe, expect, it } from "vitest";
import { compositions, specUsage, toCharacter } from "./raiderio";

const m = (cls: string, spec: string, role: string) => ({ name: "x", realmSlug: "r", region: "eu", cls, spec, role });

describe("specUsage", () => {
  it("counts per role and gives tiers inside each role", () => {
    const runs = [
      { roster: [m("Druid", "Guardian", "tank"), m("Priest", "Holy", "healer"), m("Mage", "Fire", "dps"), m("Mage", "Fire", "dps"), m("Hunter", "Marksmanship", "dps")] },
      { roster: [m("Druid", "Guardian", "tank"), m("Priest", "Holy", "healer"), m("Mage", "Fire", "dps"), m("Rogue", "Outlaw", "dps"), m("Hunter", "Marksmanship", "dps")] },
    ];
    const u = specUsage(runs);
    const fire = u.find((x) => x.spec === "Fire")!;
    expect(fire.runs).toBe(3);
    expect(fire.role).toBe("dps");
    expect(fire.tier).toBe("S");
    expect(u.find((x) => x.spec === "Guardian")!.share).toBe(1);
    expect(u.filter((x) => x.role === "dps")).toHaveLength(3);
  });
  it("ignores members without role or spec", () => {
    expect(specUsage([{ roster: [m("Mage", "", "dps"), m("Mage", "Fire", "")] }])).toEqual([]);
  });
});

describe("compositions", () => {
  const g = (dps: [string, string][]) => ({ roster: [m("Druid", "Guardian", "tank"), m("Priest", "Holy", "healer"), ...dps.map(([c, sp]) => m(c, sp, "dps"))] });
  it("groups the same five specs in any order and ranks them", () => {
    const a = g([["Mage", "Fire"], ["Rogue", "Outlaw"], ["Hunter", "Marksmanship"]]);
    const b = { roster: [...a.roster].reverse() };
    const c = g([["Mage", "Frost"], ["Rogue", "Outlaw"], ["Hunter", "Marksmanship"]]);
    const out = compositions([a, b, c]);
    expect(out[0].runs).toBe(2);
    expect(out[0].share).toBeCloseTo(2 / 3);
    expect(out[0].members.map((x) => x.role)).toEqual(["tank", "healer", "dps", "dps", "dps"]);
    expect(out).toHaveLength(2);
  });
  it("skips groups that are not five players", () => {
    expect(compositions([{ roster: [m("Mage", "Fire", "dps")] }])).toEqual([]);
  });
});

describe("toCharacter score", () => {
  const raw = (seasons: unknown[]) => ({ name: "Zorthar", realm: "Frostmourne", region: "us", mythic_plus_scores_by_season: seasons });
  const sc = (season: string, all: number) => ({ season, scores: { all, dps: all, healer: 0, tank: 0 }, segments: { all: { color: "#f90" } } });
  it("takes the current season wherever it is in the list", () => {
    expect(toCharacter(raw([sc("old", 3000), sc("cur", 4200)]), "cur")?.score.all).toBe(4200);
  });
  it("falls back to the latest season with a score when the current one is empty", () => {
    const c = toCharacter(raw([sc("cur", 0), sc("old", 4200)]), "cur");
    expect(c?.score.all).toBe(4200);
    expect(c?.season).toBe("old");
  });
  it("still returns the character with a zero score when nothing is scored", () => {
    expect(toCharacter(raw([sc("cur", 0)]), "cur")?.score.all).toBe(0);
  });
});
