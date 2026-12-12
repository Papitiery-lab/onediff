import { describe, expect, it } from "vitest";
import { BUILDS, FACTIONS, TIERS, factionOf } from "./data";
import { ALL_ENTRIES, BUILDING_LIST, BY_ID, COMMANDER_LIST, UNIT_LIST, buildingsOf, commandersOf, costBracket, entryByName, entryHref, unitsOf, type Bilingual, type Ref } from "./codex";

describe("Dawn of War IV data", () => {
  it("has units, commanders, buildings, a tier list and a build for each faction", () => {
    for (const f of FACTIONS) {
      expect(unitsOf(f.id).length).toBeGreaterThan(9);
      expect(commandersOf(f.id).length).toBeGreaterThan(1);
      expect(buildingsOf(f.id).length).toBeGreaterThan(7);
      expect(BUILDS[f.id].length).toBeGreaterThan(0);
      expect(Object.values(TIERS[f.id].rows).flat().length).toBeGreaterThan(0);
    }
    expect(COMMANDER_LIST).toHaveLength(11);
  });
  it("gives every entry a unique id", () => {
    expect(BY_ID.size).toBe(ALL_ENTRIES.length);
  });
  it("writes every text in French and English", () => {
    const ok = (b: Bilingual) => expect(b.fr.length > 1 && b.en.length > 1, JSON.stringify(b)).toBe(true);
    for (const e of ALL_ENTRIES) {
      ok(e.label);
      expect(e.opinions.length, e.id).toBeGreaterThan(0);
      for (const op of e.opinions) ok(op);
      if (e.kind !== "building") for (const w of e.weapons) expect(w.fr && w.en, e.id).toBeTruthy();
      if (e.kind === "commander") {
        ok(e.stratagem);
        e.gear.forEach(ok);
      }
      if (e.kind === "building") e.researches.forEach(ok);
      if (e.cost?.note) ok(e.cost.note);
    }
  });
  it("points every link at an existing entry", () => {
    const check = (id: string, from: string) => expect(BY_ID.has(id), `${from} → ${id}`).toBe(true);
    for (const u of UNIT_LIST) {
      if (u.building) check(u.building, u.id);
      for (const r of [...u.strong, ...u.weak] as Ref[]) if (typeof r === "string") check(r, u.id);
    }
    for (const c of COMMANDER_LIST) for (const r of [...c.strong, ...c.weak] as Ref[]) if (typeof r === "string") check(r, c.id);
    for (const b of BUILDING_LIST) for (const id of b.produces) check(id, b.id);
  });
  it("finds the entry behind each name of the tier lists", () => {
    for (const f of FACTIONS) for (const name of Object.values(TIERS[f.id].rows).flat()) expect(entryByName(name, f.id), `${f.id} ${name}`).toBeTruthy();
  });
  it("marks the game version and the date of every entry", () => {
    for (const e of ALL_ENTRIES) {
      expect(["beta", "1.0.5"]).toContain(e.ver);
      expect(e.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(entryHref(e)).toMatch(/^\/dow4\/encyclopedie\/(unite|commandant|batiment)\//);
    }
  });
  it("brackets a cost in its own currency", () => {
    expect(costBracket(BY_ID.get("squig-hog-riders")!)).toBe("mid");
    expect(costBracket(BY_ID.get("canoptek-spyder")!)).toBe("low");
    expect(costBracket(BY_ID.get("gorkanaut")!)).toBe("high");
    expect(costBracket(BY_ID.get("intercessors")!)).toBe("mid");
    expect(costBracket(BY_ID.get("squig-hog-pen")!)).toBe("unknown");
  });
  it("falls back to a faction for an unknown id", () => {
    expect(factionOf("nope").id).toBe("adm");
  });
});
