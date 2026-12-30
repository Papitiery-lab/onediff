import { describe, expect, it } from "vitest";
import creatures from "../data/creatures.json";
import spellDamage from "../data/spell-damage.json";
import { DOFUS_OWN_DRAWINGS } from "@/core/site/features";
import { hasCreatureArt, isDrawn, trapArtOf, trapDrawn } from "./creature-art";

describe("dessins des invocations et des pièges", () => {
  it("restent éteints tant qu'on ne les allume pas : l'écran ne change pas", () => {
    expect(DOFUS_OWN_DRAWINGS).toBe(false);
    expect(hasCreatureArt(8070)).toBe(false);
    expect(trapArtOf(12906)).toBeNull();
  });
  it("chaque créature du jeu a son dessin (sauf la Lance, déjà dessinée à part)", () => {
    const missing = Object.keys(creatures).map(Number).filter((id) => id !== 7139 && !isDrawn(id));
    expect(missing).toEqual([]);
  });
  it("chaque sort qui pose un piège a son dessin", () => {
    const traps = Object.entries(spellDamage as Record<string, { tr?: unknown }>).filter(([, v]) => v.tr).map(([id]) => Number(id));
    const missing = traps.filter((id) => !trapDrawn(id));
    expect(missing).toEqual([]);
  });
});
