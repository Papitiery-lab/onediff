import { describe, expect, it } from "vitest";
import { popularGear, popularTalents, toPlayers, rankingRows } from "./builds";

const json = {
  rankings: [
    { name: "A", amount: 100, server: { name: "Hyjal", region: "EU" }, talents: [{ id: 1, name: "Fire", points: 1 }, { id: 2, name: "Ice", points: 1 }], gear: [{ id: 10, name: "Helm", itemLevel: 280 }, null, null, null, { id: 11, name: "Chest", itemLevel: 275 }] },
    { name: "B", amount: 90, server: { name: "Archimonde", region: "EU" }, talents: [{ id: 1, name: "Fire", points: 1 }], gear: [{ id: 10, name: "Helm", itemLevel: 283 }] },
    { name: "C", amount: 80, server: {}, talents: [{ id: 3, name: "Wind", points: 1 }], gear: [{ id: 12, name: "Other helm", itemLevel: 270 }] },
    { amount: 5 },
  ],
};

describe("toPlayers", () => {
  it("keeps the named players and tolerates missing data", () => {
    const p = toPlayers(json);
    expect(p.map((x) => x.name)).toEqual(["A", "B", "C"]);
    expect(p[0].gear[0]).toMatchObject({ name: "Helm", itemLevel: 280 });
    expect(toPlayers(null)).toEqual([]);
  });
});

describe("popular", () => {
  const p = toPlayers(json);
  it("counts talents and their share", () => {
    const t = popularTalents(p);
    expect(t[0]).toMatchObject({ name: "Fire", count: 2 });
    expect(t[0].share).toBeCloseTo(2 / 3);
  });
  it("lists the most worn item of each slot", () => {
    const g = popularGear(p);
    const head = g.find((x) => x.slot === "head")!;
    expect(head.items[0]).toMatchObject({ name: "Helm", count: 2, itemLevel: 283 });
    expect(g.find((x) => x.slot === "chest")!.items[0].name).toBe("Chest");
  });
});

describe("rankingRows", () => {
  it("gives the rows, an empty list included", () => {
    expect(rankingRows({ rankings: [1, 2] })).toEqual([1, 2]);
    expect(rankingRows({ rankings: [] })).toEqual([]);
  });
  it("throws on a refusal, with its reason, instead of reading it as nobody ranked", () => {
    expect(() => rankingRows({ error: "Too many requests" })).toThrow("Too many requests");
    expect(() => rankingRows(null)).toThrow();
  });
});
