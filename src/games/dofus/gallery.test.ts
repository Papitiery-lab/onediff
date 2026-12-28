import { describe, expect, it } from "vitest";
import items from "./data/items.json";
import sets from "./data/sets.json";
import starters from "./data/starters.json";
import { buildName, cleanBuild, cleanSource, cleanText, wearable, type GalleryBuild } from "./gallery";
import type { Item, ItemSet } from "./model";

const byId = new Map((items as unknown as Item[]).map((i) => [i.i, i]));
const setsById = new Map((sets as unknown as ItemSet[]).map((s) => [s.i, s]));

describe("starter builds", () => {
  it("are all wearable in game as far as our data knows", () => {
    expect((starters as unknown[]).length).toBeGreaterThan(10);
    for (const b of starters as unknown as GalleryBuild[]) expect([b.name, wearable(b, byId, setsById)]).toEqual([b.name, null]);
  });
});

describe("names of builds", () => {
  it("translates ours, and leaves those of players alone", () => {
    const ours = (starters as unknown as GalleryBuild[]).map((b) => buildName(b, "en"));
    expect(ours).toContain("Damage Earth · lvl. 200");
    expect(ours.filter((n) => /Feu|Eau|Terre|Dégâts|Critique|Retrait|Distance|Sacrieur|PA|niv/.test(n))).toEqual([]);
    expect(buildName({ name: "Feu de camp" }, "en")).toBe("Feu de camp");
  });
});

describe("cleaning what a player sends", () => {
  it("drops markup and control characters from names", () => {
    expect(cleanText("  <b>Ma\u0000 forge</b>  ", 40)).toBe("bMa forge/b");
  });
  it("keeps only https video sources with a creator", () => {
    expect(cleanSource({ creator: "Un créateur", url: "https://youtu.be/abc" })).toEqual({ creator: "Un créateur", url: "https://youtu.be/abc" });
    expect(cleanSource({ creator: "X", url: "javascript:alert(1)" })).toBeUndefined();
    expect(cleanSource({ creator: "", url: "https://a.b" })).toBeUndefined();
  });
  it("refuses a build without name, with an unknown slot value or a wrong level", () => {
    expect(cleanBuild({ name: "", level: 200, slots: {} })).toBeNull();
    expect(cleanBuild({ name: "A", level: 999, slots: {} })).toBeNull();
    expect(cleanBuild({ name: "A", level: 200, slots: { amulet: "x" } })).toBeNull();
    expect(cleanBuild({ name: "A", level: 200, slots: { amulet: 5 } })?.slots).toEqual({ amulet: 5 });
  });
  it("refuses a build that cannot be worn", () => {
    expect(wearable({ name: "A", cls: "", level: 200, roll: "max", scrolls: true, points: { vit: 0, wis: 0, str: 0, int: 0, cha: 0, agi: 0 }, slots: { amulet: 99999999 } }, byId, setsById)).toBe("unknown-item");
    const pet = (items as unknown as Item[]).find((i) => i.k === "pet")!;
    const mount = (items as unknown as Item[]).find((i) => i.k === "mount")!;
    expect(wearable({ name: "A", cls: "", level: 200, roll: "max", scrolls: true, points: { vit: 0, wis: 0, str: 0, int: 0, cha: 0, agi: 0 }, slots: { pet: pet.i, mount: mount.i } }, byId, setsById)).toBe("petMount");
  });
});

describe("items nobody can own", () => {
  const all = items as unknown as Item[];
  it("keeps the game masters' gear out of the catalog", () => {
    expect(all.filter((i) => /\bMJ\b|\bGM\b|Ankarton/.test(i.n) || i.e.includes("Gms Only")).map((i) => i.n)).toEqual([]);
    // Any low level item giving AP and MP together would be one of them.
    const by = (i: Item, id: number) => i.f.find((e) => e[0] === id)?.[2] ?? 0;
    expect(all.filter((i) => i.l < 50 && by(i, 12) > 0 && by(i, 8) > 0).map((i) => i.n)).toEqual([]);
  });
  it("never uses an item without a known source in our own builds", () => {
    for (const b of starters as unknown as GalleryBuild[]) for (const id of Object.values(b.slots)) expect(byId.get(id as number)?.u).toBeUndefined();
  });
});
