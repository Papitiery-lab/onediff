import { describe, expect, it } from "vitest";
import { CURATED_TEAMS } from "../arena/curated";
import { teamGuide } from "./guide";

describe("teamGuide", () => {
  it("reads the Trick Room team", () => {
    const g = teamGuide(CURATED_TEAMS[0].sets);
    expect(g.arch).toBe("trickroom");
    expect(g.roles.find((r) => r.species === "incineroar")?.roles).toContain("fakeout");
    expect(g.lead).toHaveLength(4);
  });
});
