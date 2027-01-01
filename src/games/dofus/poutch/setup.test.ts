import { describe, expect, it } from "vitest";
import { CATALOG } from "../catalog";
import starters from "../data/starters.json";
import type { GalleryBuild } from "../gallery";
import type { Catalog } from "../catalog-lite";
import { usable } from "./duel";
import { goodWith, heroOf, randomFoe, redrawn, resized } from "./setup";

const cat = CATALOG as unknown as Catalog;
const builds = new Map((starters as unknown as GalleryBuild[]).map((b) => [b.id, b]));
const classes = cat.classes.map((c) => c.s);

describe("who fights", () => {
  it("takes the gear, the weapon and the spells known at that level", () => {
    const h = heroOf({ cls: "cra", buildId: "o-mobile-int-100" }, builds, cat);
    expect(h.sheet.atk.level).toBe(100);
    expect(h.sheet.life).toBeGreaterThan(550);
    expect(h.spells.every((s) => usable(s) && s.level <= 100)).toBe(true);
    expect(h.spells.some((s) => s.weapon)).toBe(true);
  });
  it("fights without gear when none is chosen", () => expect(heroOf({ cls: "iop", buildId: "" }, builds, cat).spells.some((s) => s.weapon)).toBe(false));
  it("draws an opponent of the same level, with a gear its class can wear", () => {
    for (let i = 0; i < 40; i++) {
      const f = randomFoe([...builds.values()], classes, 148, "", () => (i * 0.137) % 1);
      expect(classes).toContain(f.cls);
      const b = builds.get(f.buildId)!;
      expect([b.level, b.cls || f.cls]).toEqual([150, f.cls]);
    }
  });
  it("fills the teams with other classes, keeps who is there, and draws the players across again", () => {
    const all = [...builds.values()];
    const one = { seats: [{ cls: "iop", buildId: "" }, { cls: "cra", buildId: "" }], arena: null, skill: 1 };
    const three = resized(one, 3, all, classes, 200, () => 0.4);
    expect(three.seats.slice(0, 2)).toEqual(one.seats);
    expect(new Set(three.seats.map((s) => s.cls)).size).toBe(6);
    expect(resized(three, 1, all, classes, 200, () => 0.4)).toEqual(one);
    const again = redrawn(three, all, classes, 200, () => 0.6);
    expect(again.seats.filter((_, i) => i % 2 === 0)).toEqual(three.seats.filter((_, i) => i % 2 === 0));
    for (const i of [1, 3, 5]) expect(three.seats.map((s) => s.cls)).not.toContain(again.seats[i].cls);
  });
  it("brings the teammates of last time back, on the side of the player", () => {
    const one = { seats: [{ cls: "iop", buildId: "" }, { cls: "cra", buildId: "" }], arena: null, skill: 1 };
    const mate = { cls: "eniripsa", buildId: "x" };
    const three = resized(one, 3, [...builds.values()], classes, 200, () => 0.4, [mate]);
    expect(three.seats[2]).toEqual(mate);
    expect(three.seats).toHaveLength(6);
    expect(three.seats.filter((x) => x.cls === "eniripsa")).toHaveLength(1);
  });
  it("does not draw the same class twice in a row", () => {
    for (let i = 0; i < 40; i++) expect(randomFoe([...builds.values()], classes, 200, "iop", () => i / 40).cls).not.toBe("iop");
  });
  it("teams up classes that win together in tournaments", () => {
    expect(goodWith(["iop"], classes)).toContain("osamodas");
    expect(goodWith(["iop"], classes)).not.toContain("enutrof");
    for (const c of goodWith(["iop", "osamodas"], classes)) { expect(goodWith(["iop"], classes)).toContain(c); expect(goodWith(["osamodas"], classes)).toContain(c); }
    // Too new for the tournaments, or nobody left that suits: anybody.
    expect(goodWith(["bellaphone"], classes)).toEqual(classes);
    expect(goodWith(["iop"], ["enutrof"])).toEqual(["enutrof"]);
    const one = { seats: [{ cls: "cra", buildId: "" }, { cls: "iop", buildId: "" }], arena: null, skill: 1 };
    for (let i = 0; i < 20; i++) expect(goodWith(["iop"], classes)).toContain(resized(one, 2, [...builds.values()], classes, 200, () => i / 20).seats[3].cls);
  });
});
