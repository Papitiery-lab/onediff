import { describe, expect, it } from "vitest";
import { mainCiv, styleBadges, type StyleGame } from "./styles";

const g = (civilization: string, opening: StyleGame["opening"] = null): StyleGame => ({ civilization, opening });
const by = (list: ReturnType<typeof styleBadges>, key: string) => list.find((b) => b.key === key)!;

describe("style badges", () => {
  it("earns 2 TC Boomer on detected openings only", () => {
    const games = [g("english", "boom"), g("english", "boom"), g("french", "standard"), g("french", "boom"), g("rus", "fast_castle"), g("rus")];
    const b = styleBadges(games);
    expect(by(b, "boomer").earned).toBe(true);
    expect(by(b, "boomer").detail).toBe("3 de tes 5 parties analysées");
    expect(by(b, "fast_castle").earned).toBe(false);
  });
  it("needs a minimum sample", () => {
    expect(by(styleBadges([g("malians"), g("malians")]), "cow").earned).toBe(false);
  });
  it("reads civ families and one tricks", () => {
    const games = [...Array(7)].map(() => g("jin_dynasty")).concat([g("french"), g("malians"), g("scots")]);
    const b = styleBadges(games);
    expect(by(b, "cav").earned).toBe(true);
    expect(by(b, "one_trick").earned).toBe(true);
    expect(by(b, "cow").earned).toBe(false);
    expect(mainCiv(games)).toBe("jin_dynasty");
  });
  it("earns Setup & Strike on the games whose summary was read", () => {
    const s = (setup?: boolean): StyleGame => ({ civilization: "ottomans", opening: null, setup });
    const b = styleBadges([s(true), s(true), s(false), s(false), s(false), s(), s()]);
    expect(by(b, "setup").earned).toBe(true);
    expect(by(b, "setup").detail).toBe("2 de tes 5 parties analysées");
    expect(by(styleBadges([s(true), s(), s(), s(), s(), s()]), "setup").earned).toBe(false);
  });
});
