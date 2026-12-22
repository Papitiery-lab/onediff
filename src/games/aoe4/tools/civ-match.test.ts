import { describe, expect, it } from "vitest";
import { DATA_CIVS } from "@/games/aoe4/data/civs";
import { CIV_STYLES, matchCivs, QUESTIONS, TRAITS, type Answers } from "./civ-match";

const base: Answers = { style: {}, complexity: 2, level: "good", mode: "rm_solo", popularity: "neutral" };

describe("which civ is for me", () => {
  it("has a style for every civilization of the game, every trait from 0 to 3", () => {
    expect(Object.keys(CIV_STYLES).sort()).toEqual(Object.values(DATA_CIVS).sort());
    for (const s of Object.values(CIV_STYLES)) for (const t of TRAITS) expect([0, 1, 2, 3]).toContain(s[t]);
  });

  it("sends a raiding cavalry player to cavalry civs, a turtle to defensive ones", () => {
    const cav = matchCivs({ ...base, style: { length: 0, opening: 0, unit: 0, raid: 0, defense: 0, water: 1, fight: 0 } }, {});
    expect(cav.slice(0, 3).map((m) => m.civ)).toEqual(expect.arrayContaining(["mongols"]));
    expect(cav[0].reasons[0]).toMatch(/cav|mobile|early/);
    const turtle = matchCivs({ ...base, style: { length: 3, opening: 3, unit: 2, raid: 3, defense: 3, water: 1, fight: 3 } }, {});
    expect(["english", "scots", "knights_templar", "chinese", "zhu_xis_legacy"]).toContain(turtle[0].civ);
  });

  it("keeps a new player away from the hardest civs, and avoids the popular ones when asked", () => {
    const style = Object.fromEntries(QUESTIONS.map((q) => [q.id, 0]));
    const fresh = matchCivs({ ...base, style, level: "new", complexity: 3 }, {});
    expect(CIV_STYLES[fresh[0].civ].cx).toBe(1);
    const stats = Object.fromEntries(Object.keys(CIV_STYLES).map((c) => [c, { winRate: 50, pickRate: c === "french" ? 15 : 3 }]));
    const avoid = matchCivs({ ...base, style, level: "new", popularity: "avoid" }, stats);
    expect(avoid.findIndex((m) => m.civ === "french")).toBeGreaterThan(fresh.findIndex((m) => m.civ === "french"));
  });
});
