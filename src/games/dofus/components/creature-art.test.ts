import { describe, expect, it } from "vitest";
import creatures from "../data/creatures.json";
import spellDamage from "../data/spell-damage.json";
import { hasCreatureArt, trapArtOf } from "./creature-art";

describe("dessins des invocations et des pièges", () => {
  it("chaque créature du jeu a son dessin (sauf la Lance, déjà dessinée à part)", () => {
    const missing = Object.keys(creatures).map(Number).filter((id) => id !== 7139 && !hasCreatureArt(id));
    expect(missing).toEqual([]);
  });
  it("chaque sort qui pose un piège a son dessin", () => {
    const traps = Object.entries(spellDamage as Record<string, { tr?: unknown }>).filter(([, v]) => v.tr).map(([id]) => Number(id));
    const missing = traps.filter((id) => !trapArtOf(id));
    expect(missing).toEqual([]);
  });
});
