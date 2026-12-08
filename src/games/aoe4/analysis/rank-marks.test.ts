import { describe, expect, it } from "vitest";
import { bracketOf, idleBaseline, rankRows, winnersRange } from "./rank-marks";

describe("rank marks (08/12 audit)", () => {
  it("maps the site's rank groups onto the audit's brackets", () => {
    expect(bracketOf("bronze")).toBe("bronze-argent");
    expect(bracketOf("silver")).toBe("bronze-argent");
    expect(bracketOf("conqueror")).toBe("conquerant");
    expect(bracketOf(null)).toBeNull();
  });
  it("has winners' marks for every mode and rank, and a town-center baseline for every mode", () => {
    for (const kind of ["rm_solo", "rm_2v2", "rm_3v3", "rm_4v4"] as const) {
      expect(idleBaseline(kind)).toBeGreaterThan(0);
      for (const b of ["bronze-argent", "or", "platine", "diamant", "conquerant"] as const) {
        const r = winnersRange(kind, b, "v15");
        expect(r).not.toBeNull();
        expect(r!.p25).toBeLessThanOrEqual(r!.med);
        expect(r!.med).toBeLessThanOrEqual(r!.p75);
      }
    }
  });
  it("reads a bank under the winners' range as ahead and villagers under it as behind", () => {
    const res = rankRows("rm_solo", "gold", { bank: 100, v15: 10 })!;
    expect(res.bracket).toBe("or");
    expect(res.next).toBe("platine");
    expect(res.rows.find((x) => x.key === "bank")!.verdict).toBe("ahead");
    expect(res.rows.find((x) => x.key === "v15")!.verdict).toBe("behind");
    expect(res.rows.find((x) => x.key === "v15")!.above).not.toBeNull();
  });
  it("has no rank above Conqueror", () => {
    expect(rankRows("rm_4v4", "conqueror", { apm: 150 })!.next).toBeNull();
  });
});

describe("myMarks", () => {
  const player = (civilization: string) =>
    ({ civilization, apm: 120, buildOrder: [{ type: "Unit", icon: "icons/races/common/units/villager", finished: [20, 40, 60], constructed: [], destroyed: [] }] }) as never;
  const summary = { duration: 1300 } as never;
  it("counts villagers by 15:00, except for civilizations with slower villagers", async () => {
    const { myMarks } = await import("./rank-marks");
    expect(myMarks(player("english"), summary, 1000, 500).v15).toBe(3);
    expect(myMarks(player("jin_dynasty"), summary, 1000, 500).v15).toBeUndefined();
    expect(myMarks(player("order_of_the_dragon"), summary, 1000, 500).v15).toBeUndefined();
  });
});
