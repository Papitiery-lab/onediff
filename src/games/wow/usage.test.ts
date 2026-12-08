import { describe, expect, it } from "vitest";
import { compositions, specUsage } from "./raiderio";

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
