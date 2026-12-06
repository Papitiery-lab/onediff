import { describe, expect, it } from "vitest";
import { ageTracks, keyFigures } from "./synthesis";
import type { EconomyReport } from "./economy";

const eco = (rows: { team: number; income10: number; lostValue: number }[]) =>
  ({ players: rows.map((r, i) => ({ profileId: i, name: `p${i}`, ...r })), income: [], readings: [], holy: {}, idle: null }) as unknown as EconomyReport;

describe("synthesis", () => {
  it("compares income, army peak and destroyed resources side by side", () => {
    const figs = keyFigures(
      1,
      eco([
        { team: 1, income10: 1000, lostValue: 500 },
        { team: 2, income10: 800, lostValue: 2000 },
      ]),
      { timestamps: [0, 20], players: [{ profileId: 0, name: "a", team: 1, army: [100, 900] }, { profileId: 1, name: "b", team: 2, army: [300, 1000] }] as never },
      null,
    );
    expect(figs.map((f) => [f.id, f.mine, f.theirs, f.tone])).toEqual([
      ["income10", 1000, 800, "good"],
      ["armyPeak", 900, 1000, "bad"],
      ["destroyed", 2000, 500, "good"],
    ]);
  });

  it("calls close figures even", () => {
    const [f] = keyFigures(1, eco([{ team: 1, income10: 1000, lostValue: 0 }, { team: 2, income10: 960, lostValue: 0 }]), { timestamps: [], players: [] }, null);
    expect(f.tone).toBe("even");
  });

  it("takes the first player of each side to reach each age", () => {
    const race = [
      { age: "Féodal", entries: [{ profileId: 1, name: "a", team: 1, at: 300 }, { profileId: 2, name: "b", team: 2, at: 280 }, { profileId: 3, name: "c", team: 1, at: 270 }] },
      { age: "Château", entries: [{ profileId: 1, name: "a", team: 1, at: 700 }] },
    ];
    expect(ageTracks(race, 1)).toEqual([
      { side: "mine", ages: [{ age: "II", at: 270 }, { age: "III", at: 700 }] },
      { side: "theirs", ages: [{ age: "II", at: 280 }] },
    ]);
  });
});
