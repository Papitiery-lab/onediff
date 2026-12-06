import { describe, expect, it } from "vitest";
import { translateLine } from "./translate-fr";

describe("translateLine", () => {
  it("translates a regular numeric line by rule", () => {
    expect(translateLine("Yumi Bannerman cost reduced from 100 Food 30 Gold → 90 Food 30 Gold.", "fr")).toEqual({
      text: "Yumi Bannerman : coût en baisse, de 100 Nourriture 30 Or à 90 Nourriture 30 Or.",
      translated: true,
    });
  });
  it("uses the dictionary first", () => {
    expect(translateLine("Spice Roads technology removed.", "fr").text).toBe("Technologie Spice Roads supprimée.");
  });
  it("keeps English for unknown lines and in English", () => {
    expect(translateLine("Some brand new line.", "fr")).toEqual({ text: "Some brand new line.", translated: false });
    expect(translateLine("Spice Roads technology removed.", "en").translated).toBe(false);
  });
});
