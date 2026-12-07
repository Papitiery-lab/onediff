import { describe, expect, it } from "vitest";
import { reviewBattle, reviewPoints } from "./review";

const LOG = [
  "|switch|p1a: Garchomp|Garchomp, M|185/185",
  "|switch|p2a: Rotom|Rotom-Wash|100/100",
  "|turn|1",
  "|move|p1a: Garchomp|Earthquake|p2a: Rotom",
  "|-immune|p2a: Rotom",
  "|move|p2a: Rotom|Hydro Pump|p1a: Garchomp",
  "|-damage|p1a: Garchomp|90/185",
  "|turn|2",
  "|move|p1a: Garchomp|Dragon Claw|p2a: Rotom",
  "|-damage|p2a: Rotom|40/100",
  "|move|p2a: Rotom|Will-O-Wisp|p1a: Garchomp",
  "|-status|p1a: Garchomp|brn",
  "|turn|3",
  "|move|p1a: Garchomp|Dragon Claw|p2a: Rotom",
  "|-damage|p2a: Rotom|0 fnt",
  "|faint|p2a: Rotom",
  "|win|Toi",
];

describe("battle review", () => {
  it("counts what happened from the player's side", () => {
    const r = reviewBattle(LOG, { brought: 4, hadMegaStone: true });
    expect(r).toMatchObject({ turns: 3, ko: 1, lost: 0, firstKo: 3, immune: 1, statusTaken: 1, dealt: 100, taken: 51, megaMissed: true });
  });
  it("turns the counts into points to praise and to work on", () => {
    const { good, work } = reviewPoints(reviewBattle(LOG, { brought: 4, hadMegaStone: true }));
    expect(good.map((p) => p.key)).toContain("kos");
    expect(work.map((p) => p.key)).toEqual(expect.arrayContaining(["immune", "megaMissed"]));
  });
});
