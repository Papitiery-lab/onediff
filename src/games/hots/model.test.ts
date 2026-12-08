import { describe, expect, it } from "vitest";
import { HEROES, SUBS, fold, heroBySlug, heroesOf, isSub, keyLabel, searchHeroes } from "./model";
import { MAPS } from "./maps";
import { HOTS_NAV } from "./nav";

describe("HotS heroes data", () => {
  it("has a roster with unique slugs, a known role, and 4+ abilities and talents each", () => {
    expect(HEROES.length).toBeGreaterThan(80);
    expect(new Set(HEROES.map((h) => h.slug)).size).toBe(HEROES.length);
    for (const h of HEROES) {
      expect(isSub(h.sub), h.slug).toBe(true);
      expect(h.name.length, h.slug).toBeGreaterThan(0);
      expect(h.abilities.length, h.slug).toBeGreaterThan(0);
      expect(h.talents.length, h.slug).toBeGreaterThanOrEqual(5);
      for (const tier of h.talents) expect(tier.list.length, h.slug).toBeGreaterThan(0);
    }
  });
  it("covers every draft role", () => {
    for (const s of SUBS) expect(heroesOf(s).length, s).toBeGreaterThan(3);
    expect(heroesOf()).toHaveLength(HEROES.length);
  });
});

describe("HotS helpers", () => {
  it("folds accents, case and punctuation", () => {
    expect(fold("Kel'Thuzad")).toBe("kelthuzad");
    expect(fold("Lúcio")).toBe("lucio");
  });
  it("searches by name, ignoring punctuation, and within a role", () => {
    const hit = searchHeroes("kel thuzad");
    expect(hit.map((h) => h.slug)).toContain(HEROES.find((h) => fold(h.name) === "kelthuzad")!.slug);
    expect(searchHeroes("")).toHaveLength(HEROES.length);
    expect(searchHeroes("zzzzzz")).toEqual([]);
    expect(searchHeroes("a", "Tank").every((h) => h.sub === "Tank")).toBe(true);
  });
  it("finds a hero by slug and rejects unknown roles", () => {
    expect(heroBySlug(HEROES[0].slug)).toBe(HEROES[0]);
    expect(heroBySlug("nope")).toBeUndefined();
    expect(isSub("Mage")).toBe(false);
    expect(isSub(undefined)).toBe(false);
  });
  it("shortens ability keys", () => {
    expect([keyLabel("Passive"), keyLabel("Active"), keyLabel("Heroic"), keyLabel("Trait"), keyLabel("Q"), keyLabel(null)]).toEqual(["·", "⚡", "R", "D", "Q", null]);
  });
});

describe("HotS maps and navigation", () => {
  it("describes each battleground in both languages with 2 or 3 lanes", () => {
    expect(MAPS.length).toBeGreaterThan(8);
    expect(new Set(MAPS.map((m) => m.id)).size).toBe(MAPS.length);
    for (const m of MAPS) {
      expect(m.fr && m.en && m.objectiveFr && m.objectiveEn, m.id).toBeTruthy();
      expect([2, 3]).toContain(m.lanes);
    }
  });
  it("links every tab to a /hots page", () => {
    for (const t of HOTS_NAV.tabs) {
      expect(t.href.startsWith("/hots")).toBe(true);
      for (const l of t.links ?? []) expect(l.href.startsWith("/hots")).toBe(true);
    }
  });
});
