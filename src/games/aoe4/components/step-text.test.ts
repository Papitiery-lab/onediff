import { describe, expect, it } from "vitest";
import { splitTokens } from "./step-text";

describe("splitTokens", () => {
  const icons = { Ferme: "buildings/farm.png", "Camp de tir à l'arc": "buildings/archery-range.png" };
  it("turns known names into pictures and keeps the rest as text", () =>
    expect(splitTokens("{Camp de tir à l'arc} {Ferme} + 3 {éléphants}", icons)).toEqual([
      { name: "Camp de tir à l'arc", path: "buildings/archery-range.png" },
      { text: " " },
      { name: "Ferme", path: "buildings/farm.png" },
      { text: " + 3 {éléphants}" },
    ]));
  it("gives nothing for an empty text", () => expect(splitTokens("", icons)).toEqual([]));
});
