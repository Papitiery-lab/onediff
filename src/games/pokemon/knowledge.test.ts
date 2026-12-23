import { describe, expect, it } from "vitest";
import { ALL_KNOWLEDGE, isUncertain, knowledgeFor } from "./knowledge";

describe("Pokémon creator knowledge", () => {
  it("keeps doubles only and every entry has a video and a summary", () => {
    expect(ALL_KNOWLEDGE.length).toBeGreaterThan(300);
    for (const k of ALL_KNOWLEDGE) {
      expect(k.video).toMatch(/^[\w-]{11}$/);
      expect(k.fr.length).toBeGreaterThan(10);
      expect(k.en.length).toBeGreaterThan(10);
      expect(`${k.context} ${k.title}`).not.toMatch(/3v3|simple/i);
    }
    expect(new Set(ALL_KNOWLEDGE.map((k) => k.id)).size).toBe(ALL_KNOWLEDGE.length);
  });
  it("finds entries by Pokémon name, whole words only", () => {
    expect(knowledgeFor(["Archaludon", "Pondralugon"]).length).toBeGreaterThan(0);
    expect(knowledgeFor(["ZzzNobody"])).toEqual([]);
    expect(knowledgeFor(["ab"])).toEqual([]);
  });
  it("marks partial sets as uncertain", () => {
    expect(ALL_KNOWLEDGE.some(isUncertain)).toBe(true);
  });
});

describe("dates of the videos", () => {
  it("are ISO dates in the regulation's period", () => {
    const dated = ALL_KNOWLEDGE.filter((k) => k.date);
    expect(dated.length).toBeGreaterThan(30);
    for (const k of dated) expect(k.date).toMatch(/^2026-12-\d\d$/);
  });
});
