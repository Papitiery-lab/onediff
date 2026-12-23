import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import fr from "../../../messages/fr.json";
import en from "../../../messages/en.json";

/**
 * No "Bientôt" / "Soon" on the site (Martin, 23/12). What waits for a key or for data is hidden or redirected, never announced.
 * Exceptions: message namespaces that may still carry the word, each with its reason. The list is short on purpose.
 */
const EXCEPTIONS: Record<string, string> = {
  SoonGame: "pages CS2 et Valorant (jeux à venir) : à trancher par Martin, proposition dans /mnt/project-files/bientot-2312/liste.md (23/12)",
  Tft: "TFT est en pause (PAUSED_GAMES), masqué partout : inchangé, consigne du lot 64 (23/12)",
};

const WORD = /bient[oô]t|coming soon|\bsoon\b|prochainement/i;
const walk = (o: unknown, path = ""): [string, string][] =>
  typeof o === "string" ? [[path, o]] : o && typeof o === "object" ? Object.entries(o).flatMap(([k, v]) => walk(v, path ? `${path}.${k}` : k)) : [];

describe("no « Bientôt » on the site", () => {
  it("has no message that announces something to come, outside the listed exceptions", () => {
    const found = [...walk(fr), ...walk(en)]
      // "dès que" / "as soon as" state a condition, they do not announce anything.
      .filter(([, v]) => WORD.test(v.replace(/as soon as/gi, "")))
      .map(([p]) => p)
      .filter((p) => !(p.split(".")[0] in EXCEPTIONS));
    expect(found).toEqual([]);
  });

  it("never hard-codes `soon: true` in a menu or in the nav completion", () => {
    const files: string[] = [];
    const scan = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const p = join(dir, name);
        if (statSync(p).isDirectory()) scan(p);
        else if (/(^|\/)(nav|subnav|game-nav)\.tsx?$/.test(p)) files.push(p);
      }
    };
    scan(join(process.cwd(), "src"));
    expect(files.length).toBeGreaterThan(3);
    const bad = files.filter((f) => /soon:\s*true/.test(readFileSync(f, "utf8")));
    expect(bad).toEqual([]);
  });
});
