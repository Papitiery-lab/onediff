import { describe, expect, it } from "vitest";
import { rankMixed } from "./mixed-rank";

describe("rankMixed", () => {
  const aoe = [{ label: "Maison d'Ahriman", game: "aoe4" }];
  const lol = [{ label: "Ahri", game: "lol" }];
  it("puts the exact name before a partial match, whatever the game turn", () => {
    expect(rankMixed("ahri", [aoe, lol]).map((h) => h.label)).toEqual(["Ahri", "Maison d'Ahriman"]);
  });
  it("then the start of the name before the start of a word", () => {
    const hits = rankMixed("ahri", [[{ label: "Tour d'Ahri", game: "aoe4" }], [{ label: "Ahriman", game: "lol" }]]);
    expect(hits.map((h) => h.label)).toEqual(["Ahriman", "Tour d'Ahri"]);
  });
  it("at equal rank, the game of the current page comes first, else the turn order", () => {
    const a = [{ label: "Knight", game: "aoe4" }];
    const b = [{ label: "Knight", game: "lol" }];
    expect(rankMixed("knight", [a, b], "lol").map((h) => h.game)).toEqual(["lol", "aoe4"]);
    expect(rankMixed("knight", [a, b]).map((h) => h.game)).toEqual(["aoe4", "lol"]);
  });
  it("keeps at most the limit", () => {
    const many = Array.from({ length: 20 }, (_, i) => ({ label: `Ahri ${i}`, game: "lol" }));
    expect(rankMixed("ahri", [many], undefined, 12)).toHaveLength(12);
  });
});
