import { describe, expect, it } from "vitest";
import { rentalTeams } from "./rental";
import { setsForRef } from "../arena/references";
import { checkTeam } from "../team-check";
import { spentPoints } from "../showdown";
import learnsets from "../data/learnsets.json";

describe("rental teams of 1DIFF", () => {
  const teams = rentalTeams();

  it("publishes the first team with its 10-character code", () => {
    const t = teams.find((x) => x.code === "YHLL079V9X");
    expect(t).toBeTruthy();
    expect(t!.code).toMatch(/^[A-Z0-9]{10}$/);
    expect(t!.mons).toEqual(["pelipper", "staraptor", "swampert", "archaludon", "gholdengo", "sinistcha"]);
  });

  it("keeps the exact sets: 66 points each, natures and items as shown in the game", () => {
    const sets = setsForRef(teams[0], null);
    for (const s of sets) expect(spentPoints(s.points)).toBe(66);
    const by = Object.fromEntries(sets.map((s) => [s.species, s]));
    expect(by.pelipper).toMatchObject({ nature: "Bold", item: "sitrusberry", ability: "Drizzle" });
    expect(by.sinistcha.points).toMatchObject({ hp: 32, def: 14, spd: 19, spe: 1 });
    expect(by.swampert.item).toBe("swampertite");
    expect(by.staraptor.item).toBe("staraptite");
    expect(sets.every((s) => s.moves.length === 4)).toBe(true);
  });

  it("is a legal team (no error: species, items, attacks, abilities, points)", () => {
    const learn = Object.fromEntries(teams[0].mons.map((id) => [id, (learnsets as Record<string, string[]>)[id]]));
    expect(checkTeam(setsForRef(teams[0], null), learn).filter((i) => i.severity === "error")).toEqual([]);
  });
});
