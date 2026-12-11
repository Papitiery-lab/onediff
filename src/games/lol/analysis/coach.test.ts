import { describe, expect, it } from "vitest";
import { coachFor } from "./coach";
import type { RawParticipant } from "../riot/match";

const p = (o: Partial<RawParticipant>) => ({ puuid: "x", win: true, kills: 3, deaths: 2, assists: 3, ...o }) as RawParticipant;

describe("coachFor", () => {
  it("suggests the breakpoints to a player who farms little", () => {
    expect(coachFor(p({}), { score: 50, axes: { farm: 40 } }, 25, "fr")[0].text).toContain("points de rupture");
  });
  it("suggests keeping options after many deaths, in English too", () => {
    expect(coachFor(p({ deaths: 9 }), { score: 40, axes: { farm: 80 } }, 25, "en")[0].text).toContain("options");
  });
  it("says nothing on a very short game", () => {
    expect(coachFor(p({}), { score: 50, axes: {} }, 5, "fr")).toEqual([]);
  });
  it("adds one tip learned from videos, without a source line", () => {
    const tips = coachFor(p({ win: false, deaths: 8 }), { score: 40, axes: { farm: 80 } }, 25, "en");
    expect(tips.length).toBe(2);
    expect(tips[1].source).toBe("");
  });
});
