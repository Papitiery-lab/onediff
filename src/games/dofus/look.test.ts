import { describe, expect, it } from "vitest";
import classes from "./data/classes.json";
import items from "./data/items.json";
import passives from "./data/passives.json";
import { DOFUS_ANKAMA_CHARACTERS } from "@/core/site/features";
import { LOOKS, NO_LOOK, lookOf, ART_HOLDS, officialArt } from "./look";

describe("the character of the sheet", () => {
  it("has the colours of every class, and a plain adventurer without one", () => {
    for (const c of classes) expect([c.s, LOOKS[c.s]?.m.length]).toEqual([c.s, 6]);
    expect(lookOf("", "f")).toBe(NO_LOOK);
    expect(lookOf("feca", "f")).toBe(LOOKS.feca.m);
  });
});

describe("Ankama's pictures", () => {
  it("cover every class from Ankama's own server, and obey the one switch", () => {
    for (const c of classes) {
      expect(ART_HOLDS[c.s]).toBeDefined();
      const [m, f] = [officialArt(c.s, "m"), officialArt(c.s, "f")];
      if (!DOFUS_ANKAMA_CHARACTERS) expect([m, f]).toEqual([null, null]);
      else {
        expect(m?.src).toBe(`https://static.ankama.com/dofus/ng/modules/mmorpg/encyclopedia/unity/breeds/assets/breeds/sprite${c.i}.png`);
        expect(m?.viewBox).not.toBe(f?.viewBox);
      }
    }
    expect(officialArt("", "m")).toBeNull();
  });
});

describe("passive effects", () => {
  it("belong to items of the catalog and are written in both languages, without raw markup", () => {
    const ids = new Set(items.map((i) => String(i.i)));
    for (const [id, p] of Object.entries(passives)) {
      expect(ids.has(id)).toBe(true);
      expect((p[2] as string[]).length).toBeGreaterThan(0);
      expect((p[3] as string[]).length).toBeGreaterThan(0);
      expect(JSON.stringify(p)).not.toMatch(/[{}<>]{2}|<\w/);
    }
  });
});

import { figureUrl } from "./look";
describe("real character pictures", () => {
  it("has one address per class, sex and move, and none for an unknown class", () => {
    expect(figureUrl("iop", "m")).toMatch(/\/iop-m-repos\.webp$/);
    expect(figureUrl("sacrieur", "f", "coup")).toMatch(/\/sacrieur-f-coup\.webp$/);
    expect(figureUrl("nope", "m")).toBeNull();
  });
});
