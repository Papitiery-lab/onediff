import { describe, expect, it } from "vitest";
import { FACTIONS } from "../data";
import { KINDS, allTips, classify, isGeneral, tipCounts, tipsFor } from "./index";
import RAW from "./tips.json";

describe("Dawn of War IV tips", () => {
  it("reads who plays and who faces from the context", () => {
    expect(classify({ context: "Space Marines contre Nécrons, début de partie", tags: [] })).toEqual({ played: ["sm"], vs: ["nec"], phases: ["early"] });
    expect(classify({ context: "Orks, milieu et fin de partie", tags: [] })).toEqual({ played: ["ork"], vs: [], phases: ["mid", "late"] });
    expect(classify({ context: "Général, combat", tags: ["orks"] }).played).toEqual(["ork"]);
    expect(classify({ context: "Général, économie", tags: ["economie"] })).toEqual({ played: [], vs: [], phases: [] });
  });
  it("has a French and an English text for every tip, a known kind and a video link", () => {
    const tips = allTips();
    expect(tips.length).toBeGreaterThan(400);
    for (const t of tips) {
      expect(t.fr.length > 20 && t.en.length > 20, t.id).toBe(true);
      expect(KINDS, t.id).toContain(t.kind);
      expect(t.link).toMatch(/^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/);
    }
    expect(new Set(tips.map((t) => t.id)).size).toBe(tips.length);
  });
  it("covers general tips and each faction, playing and facing", () => {
    expect(allTips().filter(isGeneral).length).toBeGreaterThan(30);
    const counts = tipCounts();
    for (const f of FACTIONS) {
      const { play, face } = tipsFor(f.id);
      expect(play.length, f.id).toBeGreaterThan(20);
      expect(face.length, f.id).toBeGreaterThan(3);
      expect(counts[f.id]).toBe(play.length + face.length);
    }
  });
  it("never keeps the creator's name", () => {
    expect(RAW.every((r) => !("channel" in r))).toBe(true);
  });
});
