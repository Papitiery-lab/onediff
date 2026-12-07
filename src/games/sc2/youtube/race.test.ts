import { describe, expect, it } from "vitest";
import { mentionsRace, racesIn } from "./race";

describe("races in a title", () => {
  it("reads race names", () => {
    expect(racesIn("How to play Protoss against Zerg")).toEqual(["protoss", "zerg"]);
    expect(racesIn("Les Terrans en 2026")).toEqual(["terran"]);
  });
  it("reads matchups", () => {
    expect(racesIn("TvZ build order guide").sort()).toEqual(["terran", "zerg"]);
    expect(racesIn("PvP macro (Masters)")).toEqual(["protoss"]);
    expect(mentionsRace("ZvT replay review", "terran")).toBe(true);
  });
  it("ignores look-alike words", () => {
    expect(racesIn("Tips and Pointers for ladder")).toEqual([]);
    expect(racesIn("Zergling rush")).toEqual([]);
  });
});
