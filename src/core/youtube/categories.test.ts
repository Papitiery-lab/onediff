import { describe, expect, it } from "vitest";
import { categoryOf, isNoise } from "./categories";

describe("categoryOf", () => {
  it.each([
    ["Red Bull Wololo Grand Final: Beasty vs Valdy", "competition"],
    ["T1 vs Gen.G | LCK Finals Game 3", "competition"],
    ["Tier list du patch 12.3 : les meilleures civs", "meta"],
    ["AoE IV Patch 14.1 notes : tout ce qui change", "news"],
    ["Analyse du patch 13 : les Vikings nerfés", "news"],
    ["AoE4 Build order guide for beginners", "guide"],
    ["Pourquoi cette partie a basculé : analyse du match", "analysis"],
    ["Challenger Jungle Gameplay Naafiri", "replay"],
    ["Patch 11.1 announced: roadmap for next season", "news"],
    ["Vlog du dimanche", undefined],
  ])("%s -> %s", (title, cat) => expect(categoryOf(title)).toBe(cat));

  it("uses the description only when the title says nothing", () => {
    expect(categoryOf("Naafiri", "A full guide to climbing with her")).toBe("guide");
    expect(categoryOf("Naafiri vs Elise", "A full guide")).toBe("competition");
  });
});

describe("isNoise", () => {
  it("drops reactions and memes, keeps analysis", () => {
    expect(isNoise("Reacting to the worst plays")).toBe(true);
    expect(isNoise("Funny moments compilation")).toBe(true);
    expect(isNoise("Draft analysis of the final")).toBe(false);
  });
});
