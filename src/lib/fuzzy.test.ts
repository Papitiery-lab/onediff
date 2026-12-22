import { describe, expect, it } from "vitest";
import { foldText, fuzzyRank, matchScore, matchesAsTyped } from "./fuzzy";

describe("fuzzy search", () => {
  it("ignores accents, case and punctuation", () => {
    expect(foldText("  Éléphant de guerre ")).toBe("elephant de guerre");
    expect(matchScore("elephant", ["Éléphant de guerre"])).toBe(1);
  });

  it("ranks exact, then start, then word start, then anywhere", () => {
    expect(matchScore("jinx", ["Jinx"])).toBe(0);
    expect(matchScore("chev", ["Chevalier"])).toBe(1);
    expect(matchScore("guerre", ["Éléphant de guerre"])).toBe(2);
    expect(matchScore("phant", ["Éléphant"])).toBe(3);
  });

  it("forgives typos on long enough queries", () => {
    expect(matchScore("chevlier", ["Chevalier"])).not.toBeNull();
    expect(matchScore("mangudia", ["Mangudai"])).not.toBeNull();
    expect(matchScore("arbaletrier", ["Arbalétrier"])).toBe(0);
    expect(matchScore("arbaltrier", ["Arbalétrier"])).not.toBeNull();
    expect(matchScore("jinxx", ["Jinx"])).not.toBeNull();
  });

  it("does not guess on very short queries", () => {
    expect(matchScore("xyz", ["Jinx"])).toBeNull();
    expect(matchScore("zzzzzz", ["Chevalier"])).toBeNull();
  });

  it("sorts the best matches first", () => {
    const items = ["Chevalier", "Cheval de guerre", "Archer à cheval", "Lancier"];
    expect(fuzzyRank("cheval", items, (s) => [s], (s) => s)).toEqual(["Cheval de guerre", "Chevalier", "Archer à cheval"]);
  });

  it("matches keywords only as typed", () => {
    expect(matchesAsTyped("samourai", ["samouraïs"])).toBe(true);
    expect(matchesAsTyped("lancier", ["bannières"])).toBe(false);
    expect(matchesAsTyped("ahri", ["agriculture"])).toBe(false);
    expect(matchesAsTyped("", ["bannières"])).toBe(false);
  });
});
