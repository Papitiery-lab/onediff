import { describe, expect, it } from "vitest";
import { MAPS, mapSheet } from "./maps";
import { mapNotes } from "./notes";
import { CIV_PROFILES } from "@/games/aoe4/tools/teams";

describe("MAPS", () => {
  it("has unique slugs, names and ids", () => {
    expect(new Set(MAPS.map((m) => m.slug)).size).toBe(MAPS.length);
    expect(new Set(MAPS.map((m) => m.name)).size).toBe(MAPS.length);
    const ids = MAPS.flatMap((m) => m.ids);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("writes every text in French and English", () => {
    for (const m of MAPS) {
      for (const t of [m.layout, m.resources, ...m.tips, ...(m.team ? [m.team] : [])]) {
        expect(t.fr.length, `${m.slug} fr`).toBeGreaterThan(10);
        expect(t.en.length, `${m.slug} en`).toBeGreaterThan(10);
      }
      expect(m.tips.length).toBeGreaterThan(0);
    }
  });

  it("never favours and hinders the same plan", () => {
    for (const m of MAPS) expect(m.favours.filter((p) => m.hinders.includes(p))).toEqual([]);
  });

  it("covers the maps of the ranked pools", () => {
    for (const name of ["Dry Arabia", "Cliffside", "Fangs", "Golden Pit", "Highwoods", "Marshland", "King of the Hill", "Waterholes", "Hill and Dale", "Sunkenlands", "Flankwoods", "Relic River", "Snake River", "Waterlanes"])
      expect(mapSheet(name), name).not.toBeNull();
  });
});

describe("mapSheet", () => {
  it("finds a map by aoe4world id, name or slug", () => {
    expect(mapSheet(2072090)?.slug).toBe("golden-pit");
    expect(mapSheet("2072090")?.slug).toBe("golden-pit");
    expect(mapSheet("Golden Pit")?.slug).toBe("golden-pit");
    expect(mapSheet("golden-pit")?.slug).toBe("golden-pit");
    expect(mapSheet("King Of The Hill")?.slug).toBe("king-of-the-hill");
  });
  it("returns null for unknown maps", () => {
    expect(mapSheet("Nowhere")).toBeNull();
    expect(mapSheet(1)).toBeNull();
    expect(mapSheet("")).toBeNull();
    expect(mapSheet(undefined)).toBeNull();
  });
});

describe("mapNotes", () => {
  it("knows every civ it is given", () => {
    expect(Object.keys(CIV_PROFILES)).toContain("mongols");
  });

  it("tells rushers that a closed map is hard, and boomers that it fits", () => {
    const notes = mapNotes("Hill and Dale", ["mongols", "abbasid_dynasty"]);
    expect(notes[0]).toEqual({ key: "rushHard", values: { civs: ["mongols"] } });
    expect(notes).toContainEqual({ key: "boomFits", values: { civs: ["abbasid_dynasty"] } });
  });

  it("warns trade civs on maps without trade posts", () => {
    expect(mapNotes("golden-pit", ["malians", "english"])).toContainEqual({ key: "noTrade", values: { civs: ["malians"] } });
  });

  it("keeps the map lines when no civ is given, and stays short", () => {
    const notes = mapNotes(163361, []);
    expect(notes.map((n) => n.key)).toContain("goldExposed");
    expect(notes.every((n) => !n.values.civs)).toBe(true);
    expect(mapNotes("Dry Arabia", Object.keys(CIV_PROFILES)).length).toBeLessThanOrEqual(5);
  });

  it("lists each civ once and ignores unknown civs", () => {
    const notes = mapNotes("Dry Arabia", ["french", "french", "atlantis"]);
    for (const n of notes) expect(n.values.civs ?? []).not.toContain("atlantis");
    expect(notes.find((n) => n.key === "aggroFits")?.values.civs).toEqual(["french"]);
  });

  it("is empty for a map without a sheet", () => {
    expect(mapNotes("Nowhere", ["french"])).toEqual([]);
  });
});
