import { describe, expect, it } from "vitest";
import { FOREVER_RAIDS, type BossSheet } from "./forever-bosses";

describe("forever bosses", () => {
  it("every sheet names its source, its check date and bilingual abilities", () => {
    for (const r of FOREVER_RAIDS) {
      expect(r.wiki).toMatch(/^https:\/\/warcraft\.wiki\.gg\//);
      for (const b of r.bosses) {
        if (typeof b === "string") continue;
        const s: BossSheet = b;
        expect(s.wiki).toMatch(/^https:\/\/warcraft\.wiki\.gg\//);
        expect(s.checked).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        expect(s.abilities.length).toBeGreaterThan(0);
        for (const a of s.abilities) {
          expect(a.fr.length).toBeGreaterThan(5);
          expect(a.en.length).toBeGreaterThan(5);
          // facts only: no damage figures that a hotfix would make wrong
          expect(a.fr + a.en).not.toMatch(/\d{3,}/);
        }
      }
    }
  });
});
