import { describe, expect, it } from "vitest";
import { endStrip, fightOutcome } from "./end-strip";
import type { Fight } from "./matchup";

const fight = (mine: number, theirs: number, buildings = 0): Fight => ({
  from: 0,
  to: 10,
  kind: "battle",
  mine: { villagers: 0, units: mine, buildings: 0 },
  theirs: { villagers: 0, units: theirs, buildings },
  armies: { mine: 10, theirs: 10 },
});

describe("end strip", () => {
  it("reads a fight as won, lost or even with a 20 % margin", () => {
    expect(fightOutcome(fight(2, 6))).toBe("won");
    expect(fightOutcome(fight(6, 2))).toBe("lost");
    expect(fightOutcome(fight(5, 5))).toBe("even");
    // A building counts twice.
    expect(fightOutcome(fight(4, 1, 2))).toBe("won");
  });

  it("puts the game on one line", () => {
    const s = endStrip({
      ages: { feudalAt: 290, castleAt: 800, imperialAt: null },
      averageBank: 1340.4,
      fights: [fight(2, 6), fight(6, 2), fight(1, 9)],
      villagerDeaths: { mine: [100, 400, 2000], theirs: [300, 500, 600] },
    });
    expect(s.ages.map((a) => a.at)).toEqual([290, 800, null]);
    expect(s.bank).toEqual({ value: 1340, tone: "bad" });
    expect(s.fights).toEqual({ won: 2, lost: 1, even: 0, tone: "good" });
    // The villager lost after 30:00 is left out.
    expect(s.villagersLost).toEqual({ mine: 2, theirs: 3, tone: "good" });
  });

  it("leaves out what the game doesn't tell", () => {
    const s = endStrip({ ages: { feudalAt: null, castleAt: null, imperialAt: null }, averageBank: null, fights: [], villagerDeaths: null });
    expect(s.bank).toBeNull();
    expect(s.fights).toBeNull();
    expect(s.villagersLost).toBeNull();
  });
});
