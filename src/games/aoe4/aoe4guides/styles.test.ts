import { describe, expect, it } from "vitest";
import { buildStyle } from "./styles";

const at = (s: number) => ({ t: s });

describe("buildStyle", () => {
  it("maps aoe4guides strategies", () => {
    expect(buildStyle({ strategy: "Tower Rush" })).toBe("rush");
    expect(buildStyle({ strategy: "Timing Attack" })).toBe("pression");
    expect(buildStyle({ strategy: "Fast Castle", ageTimings: { castle: at(500) } })).toBe("chateau");
    expect(buildStyle({ strategy: "Boom" })).toBe("boom");
    expect(buildStyle({ strategy: "Defensive" })).toBe("economie");
  });
  it("puts a fast imperial first", () => {
    expect(buildStyle({ strategy: "Boom", ageTimings: { imperial: at(17 * 60) } })).toBe("imperial");
    expect(buildStyle({ strategy: "Boom", ageTimings: { imperial: at(22 * 60) } })).toBe("boom");
  });
  it("guesses from timings without a strategy", () => {
    expect(buildStyle({ ageTimings: { castle: at(540) } })).toBe("chateau");
    expect(buildStyle({ ageTimings: { feudal: at(300) } })).toBe("pression");
    expect(buildStyle({})).toBe("economie");
  });
});
