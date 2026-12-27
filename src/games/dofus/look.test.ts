import { describe, expect, it } from "vitest";
import classes from "./data/classes.json";
import items from "./data/items.json";
import passives from "./data/passives.json";
import { LOOKS, NO_LOOK, lookOf } from "./look";

describe("the character of the sheet", () => {
  it("has the colours of every class, and a plain adventurer without one", () => {
    for (const c of classes) expect([c.s, LOOKS[c.s]?.m.length]).toEqual([c.s, 6]);
    expect(lookOf("", "f")).toBe(NO_LOOK);
    expect(lookOf("feca", "f")).toBe(LOOKS.feca.m);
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
