import { describe, expect, it } from "vitest";
import { bracketOf, metaBadges, type MetaByMode, type MetaGame } from "./meta";

const meta: MetaByMode = new Map([
  [
    "rm_2v2",
    new Map([
      ["vikings", { tier: "S" as const, pickRate: 15 }],
      ["jin_dynasty", { tier: "S" as const, pickRate: 4 }],
      ["scots", { tier: "D" as const, pickRate: 1.2 }],
      ["french", { tier: "B" as const, pickRate: 8 }],
    ]),
  ],
]);
const g = (civ: string, won: boolean, enemies: string[], mode = "rm_2v2"): MetaGame => ({ mode, civ, won, enemies });
const by = (list: ReturnType<typeof metaBadges>, key: string) => list.find((b) => b.key === key)!;

describe("meta badges", () => {
  it("rewards wins against S-tier civs and spots a meta player", () => {
    const games = [...Array(8)].map((_, i) => g("jin_dynasty", i < 6, ["vikings", "french"])).concat([...Array(3)].map(() => g("jin_dynasty", false, ["french"])));
    const b = metaBadges(games, meta);
    expect(by(b, "killer").earned).toBe(true);
    expect(by(b, "killer").detail.values).toEqual({ wins: 6, games: 8 });
    expect(by(b, "slave").earned).toBe(true);
    expect(by(b, "exotic").earned).toBe(false);
  });
  it("finds exotic and out-of-meta favourites", () => {
    const games = [...Array(6)].map(() => g("scots", true, ["french"])).concat([...Array(6)].map(() => g("french", false, ["french"])));
    const b = metaBadges(games, meta);
    expect(by(b, "exotic").earned).toBe(true);
    expect(by(b, "exotic").detail.values).toEqual({ civ: "scots", pick: 1.2 });
    expect(by(b, "out_meta").earned).toBe(true);
    expect(by(b, "slave").earned).toBe(false);
    expect(by(b, "killer").earned).toBe(false);
  });
});

describe("bracketOf", () => {
  it("picks the most precise bracket", () => {
    expect(bracketOf("rm_2v2", 1050)).toBe("1000-1199");
    expect(bracketOf("rm_solo", 1800)).toBe(">1700");
    expect(bracketOf("rm_solo", 300)).toBe("<499");
    expect(bracketOf("qm_3v3", 1150)).toBe("1100-1199");
    expect(bracketOf("rm_solo", undefined)).toBeUndefined();
  });
});
