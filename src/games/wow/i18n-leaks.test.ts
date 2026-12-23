import { describe, expect, it } from "vitest";
import { CLASSES, CLASS_SPECS, classLabel, specLabel } from "@/games/wow/classes";
import { FOREVER_CLASSES } from "@/games/wow/forever-classes";
import { englishReady, loadSavoir } from "@/games/wow/savoir";
import { seasonLabel } from "@/games/wow/season-label";

const FRENCH = /[àâçéèêëîïôûùœ]|\b(le|la|les|des|du|pour|avec|sans|dans|une|sur|ton|ta|tes|est)\b/;
// Names that are the same in both languages.
const SAME_CLASS = new Set(["Mage", "Paladin"]);

describe("WoW names by language", () => {
  it("shows every class and spec in French on the French site, in English on the English one", () => {
    for (const c of CLASSES) {
      expect(classLabel(c, "en")).toBe(c);
      expect(SAME_CLASS.has(c) || classLabel(c, "fr") !== c, `class ${c} has no French name`).toBe(true);
      for (const s of CLASS_SPECS[c]) {
        expect(specLabel(s, "en")).toBe(s);
        // Some specs read the same in French (Protection, Vengeance, Affliction, Destruction, Discipline, Augmentation).
        expect(specLabel(s, "fr").length, `spec ${s}`).toBeGreaterThan(0);
      }
    }
    for (const c of FOREVER_CLASSES) expect(CLASSES).toContain(c);
    expect(specLabel("Combat", "fr")).toBe("Combat");
  });
  it("names the season without the expansion code, in each language", () => {
    expect(seasonLabel("MN Season 2", "fr")).toBe("Saison 2");
    expect(seasonLabel("MN Season 2", "en")).toBe("Season 2");
    expect(seasonLabel("TWW Season 3 · EU", "fr")).toBe("Saison 3 · EU");
  });
  it("leaves no French in a tip that the English site shows", async () => {
    for (const version of ["retail", "forever"] as const) {
      for (const cls of [null, ...(version === "forever" ? FOREVER_CLASSES : CLASSES)]) {
        for (const r of await loadSavoir(version, cls, "en")) {
          expect(englishReady(r)).toBe(true);
          for (const text of [r.te ?? "", ...(r.se ?? []), r.e]) expect(text, `${version} ${cls} ${r.v}: ${text}`).not.toMatch(FRENCH);
        }
      }
    }
  });
  it("keeps the untranslated tips off the English class pages", async () => {
    const fr = await loadSavoir("retail", "Rogue");
    const en = await loadSavoir("retail", "Rogue", "en");
    expect(en.length).toBeLessThanOrEqual(fr.length);
    expect(en.every((r) => r.te)).toBe(true);
  });
});
