import { expect, it } from "vitest";
import { spellsOf } from "./spells";
import { takenBy } from "./variants";
import { vialOf } from "./vials";

const sheet = { atk: { chars: { neutral: 0, earth: 0, fire: 900, water: 0, air: 0 }, elementDamage: { neutral: 0, earth: 0, fire: 0, water: 0, air: 0 }, level: 200 } as never };
const names = (played?: boolean) => takenBy(spellsOf(7), null, "eniripsa", sheet, played).map((s) => s.name[0]);
it("gives the vials to an Eniripsa that was not told which spells to take, and its Lapino to the computer", () => {
  expect(names()).toContain("Mot Alchimique");
  expect(names()).not.toContain("Mot d'Amitié");
  expect(names(false)).toContain("Mot d'Amitié");
});
it("takes for the computer what the players of a class take, and leaves the player their own", () => {
  const of = (breed: number, cls: string, played: boolean) => takenBy(spellsOf(breed), null, cls, sheet, played).map((s) => s.name[0]);
  expect(of(5, "xelor", false)).toEqual(expect.arrayContaining(["Prémonition", "Cadran de Xélor", "Conservation", "Espace-temps"]));
  expect(of(12, "pandawa", false)).toContain("Main de Pandawa");
  expect(of(5, "xelor", true)).not.toContain("Prémonition");
});
it("tells what a vial holds", () => {
  const mark = (state: number) => [{ who: 4, stat: "mark", mark: state }] as never;
  expect(vialOf(mark(4172), { id: 4, creature: 7371 })).toBe("fire");
  expect(vialOf([], { id: 4, creature: 7371 })).toBe("empty");
  expect(vialOf(mark(4172), { id: 4, creature: 5865 })).toBeNull();
});
