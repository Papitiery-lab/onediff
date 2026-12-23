import { describe, expect, it } from "vitest";
import { tierList } from "./forever-tier";

const ranks = (n: number, amount: number) => Array.from({ length: n }, () => ({ name: "x", amount, guild: null, server: null, region: null, ilvl: null }));

describe("tierList", () => {
  it("tiers specs by their median against the best one", () => {
    const r = tierList([
      { cls: "Mage", spec: "Fire", ranks: ranks(20, 1000) },
      { cls: "Rogue", spec: "Combat", ranks: ranks(20, 900) },
      { cls: "Warrior", spec: "Arms", ranks: ranks(20, 750) },
      { cls: "Hunter", spec: "Survival", ranks: ranks(20, 500) },
    ]);
    expect(r.map((x) => x.tier)).toEqual(["S", "A", "B", "C"]);
    expect(r[0].spec).toBe("Fire");
  });
  it("leaves out specs without enough parses", () => {
    expect(tierList([{ cls: "Mage", spec: "Fire", ranks: ranks(3, 1000) }, { cls: "Mage", spec: "Arcane", ranks: null }])).toEqual([]);
  });
});
