import { describe, expect, it } from "vitest";
import { emptyPoints, exportSet, exportTeam, importTeam } from "./showdown";
import { statValue, typeMatchups, speciesByName, itemIconUrl, spriteUrl } from "./dex";

const PASTE = `Sneasler @ White Herb
Ability: Unburden
Level: 50
EVs: 2 HP / 32 Atk / 32 Spe
Adamant Nature
- Close Combat
- Dire Claw
- Fake Out
- Protect

Charizard-Mega-Y @ Charizardite Y
Ability: Drought
Timid Nature
- Heat Wave
- Protect`;

describe("Showdown teams", () => {
  it("reads a pasted team", () => {
    const team = importTeam(PASTE);
    expect(team).toHaveLength(2);
    expect(team[0]).toMatchObject({ species: "sneasler", item: "whiteherb", ability: "Unburden", nature: "Adamant" });
    expect(team[0].points).toMatchObject({ hp: 2, atk: 32, spe: 32 });
    expect(team[0].moves).toEqual(["closecombat", "direclaw", "fakeout", "protect"]);
    expect(team[1].species).toBe("charizardmegay");
  });
  it("round-trips", () => {
    const team = importTeam(PASTE);
    expect(importTeam(exportTeam(team))).toEqual(team);
  });
  it("skips unknown names", () => {
    expect(importTeam("Missingno @ Leftovers\n- Protect")).toEqual([]);
    expect(exportSet({ species: "nope", item: "", ability: "", nature: "", moves: [], points: emptyPoints() })).toBe("");
  });
});

describe("Pokémon data", () => {
  it("computes level 50 stats", () => {
    expect(statValue("hp", 80, 0)).toBe(155);
    expect(statValue("atk", 100, 32, 1)).toBe(Math.floor(152 * 1.1));
  });
  it("combines types", () => {
    const m = Object.fromEntries(typeMatchups(["Grass", "Poison"]).map((x) => [x.type, x.mult]));
    expect(m.Psychic).toBe(2);
    expect(m.Grass).toBe(0.25);
  });
  it("builds picture addresses", () => {
    expect(spriteUrl(speciesByName("Charizard-Mega-Y")!)).toMatch(/charizard-megay\.png$/);
    expect(itemIconUrl("Focus Sash")).toMatch(/focus-sash\.png$/);
  });
});
