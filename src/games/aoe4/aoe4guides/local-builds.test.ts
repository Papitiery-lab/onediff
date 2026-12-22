import { describe, expect, it } from "vitest";
import { byPriorityThenScore } from "./client";
import { LOCAL_BUILDS } from "./local-builds";
import { timerSteps } from "./build-timer";
import { buildStyle } from "./styles";
import { isCivCode } from "./civs";

describe("1DIFF builds", () => {
  it("are complete builds, with their video and creator", () => {
    for (const b of LOCAL_BUILDS) {
      expect(isCivCode(b.civ)).toBe(true);
      expect(b.video).toMatch(/youtu/);
      expect(b.creatorName).toBeTruthy();
      expect(timerSteps(b).length).toBeGreaterThan(5);
    }
    const atabeg = LOCAL_BUILDS.find((b) => b.id === "1diff-atabeg")!;
    expect([atabeg.civ, buildStyle(atabeg)]).toEqual(["AYY", "pression"]);
  });

  it("come before the aoe4guides builds", () => {
    const remote = { ...LOCAL_BUILDS[0], id: "x", local: undefined, score: 999, creatorName: "Beastyqt" };
    expect([remote, LOCAL_BUILDS[0]].sort(byPriorityThenScore)[0].id).toBe("1diff-atabeg");
  });
});

describe("Atabeg in the overlay", () => {
  it("has enough timed steps for the overlay (at least 3)", () => {
    const b = LOCAL_BUILDS.find((x) => x.id === "1diff-atabeg")!;
    expect(timerSteps(b).filter((s) => s.at !== null).length).toBeGreaterThanOrEqual(3);
  });
});
