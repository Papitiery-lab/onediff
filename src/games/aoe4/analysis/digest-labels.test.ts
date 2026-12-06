import { describe, expect, it } from "vitest";
import { digestLabel } from "./digest-labels";

describe("digestLabel", () => {
  it("translates openings and titles, keeps French", () => {
    expect(digestLabel("Château rapide", "en")).toBe("Fast Castle");
    expect(digestLabel("Le général", "en")).toBe("The General");
    expect(digestLabel("Château rapide", "fr")).toBe("Château rapide");
    expect(digestLabel("Inconnu", "en")).toBe("Inconnu");
  });
});
