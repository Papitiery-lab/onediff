import { describe, expect, it } from "vitest";
import { foreverGuildSlugs } from "./blizzard";

describe("foreverGuildSlugs", () => {
  it("dashes spaces and drops apostrophes", () => {
    expect(foreverGuildSlugs("Les Chevaliers d'Or")[0]).toBe("les-chevaliers-dor");
  });
  it("also offers the accent-free spelling", () => {
    expect(foreverGuildSlugs("Les Élus")).toContain("les-elus");
  });
});
