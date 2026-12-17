import { describe, expect, it } from "vitest";
import { scoutReport } from "./scout";

describe("scouting report", () => {
  it("counts openings and names the style", () => {
    const r = scoutReport(["feudal_rush", "towers", "standard", null, "feudal_rush"], "fr");
    expect(r.openings[0]).toEqual({ key: "feudal_rush", label: "Rush féodal", count: 2 });
    expect(r.read).toBe(4);
    expect(r.style).toBe("aggressive");
    expect(r.advice).toMatch(/attaque tôt/);
  });
  it("calls no style on too few games", () => {
    expect(scoutReport(["boom", null], "en")).toMatchObject({ style: null, advice: null, read: 1 });
    expect(scoutReport(["boom", "fast_castle"], "en").style).toBe("greedy");
  });
});
