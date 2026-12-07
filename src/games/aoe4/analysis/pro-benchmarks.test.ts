import { describe, expect, it } from "vitest";
import { placeInRange, proBenchmarkFor, PRO_BENCHMARKS_INFO } from "./pro-benchmarks";

describe("pro benchmarks", () => {
  it("comes from a real collection", () => {
    expect(PRO_BENCHMARKS_INFO.games).toBeGreaterThan(100);
  });
  it("gives marks for Jin, with ordered quartiles", () => {
    const b = proBenchmarkFor("jin_dynasty", "scots");
    expect(b).not.toBeNull();
    for (const r of Object.values(b!.benchmark)) {
      if (typeof r === "object") expect(r.p25 <= r.med && r.med <= r.p75).toBe(true);
    }
  });
  it("falls back to the civilization when the matchup is unknown", () => {
    expect(proBenchmarkFor("jin_dynasty", "not_a_civ")?.scope).toBe("civ");
    expect(proBenchmarkFor("not_a_civ", null)).toBeNull();
  });
  it("places a value against a range", () => {
    const r = { p25: 10, med: 12, p75: 14, n: 9 };
    expect([placeInRange(8, r), placeInRange(12, r), placeInRange(20, r)]).toEqual(["below", "within", "above"]);
  });
});

import { markRows, readPlan, schoolsFor } from "./pro-benchmarks";
describe("reading a game against the benchmark", () => {
  const b = proBenchmarkFor("jin_dynasty", null)!.benchmark;
  it("lists rows and reads the school from the second town center", () => {
    const mine = { feudal: 270, villagers10: 17, army10: 12, secondTc: 400 };
    expect(markRows(mine, b).length).toBeGreaterThan(0);
    expect(readPlan(mine, b).school).toBe("boom");
    expect(readPlan({ ...mine, secondTc: 900 }, b).school).toBe("pressure");
    expect(readPlan({ feudal: 270 }, b).school).toBe("pressure");
  });
  it("has both schools for Jin", () => {
    expect(schoolsFor("jin_dynasty")?.boom.games).toBeGreaterThanOrEqual(3);
  });
});
