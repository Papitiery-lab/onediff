import { describe, expect, it } from "vitest";
import { videoMentionsCiv } from "./civ-match";

const v = (title: string, description?: string) => ({ title, description });

describe("videoMentionsCiv", () => {
  it("matches French and English names in the title", () => {
    expect(videoMentionsCiv(v("Mongols vs Anglais, partie pro"), "mongols")).toBe(true);
    expect(videoMentionsCiv(v("Mongols vs Anglais, partie pro"), "english")).toBe(true);
    expect(videoMentionsCiv(v("Macédoniens : le guide"), "macedonian_dynasty")).toBe(true);
    expect(videoMentionsCiv(v("Holy Roman Empire build"), "holy_roman_empire")).toBe(true);
  });
  it("reads the description too", () => {
    expect(videoMentionsCiv(v("Ranked game", "Playing the Ottomans today"), "ottomans")).toBe(true);
  });
  it("needs a whole word", () => {
    expect(videoMentionsCiv(v("Trust the process"), "rus")).toBe(false);
    expect(videoMentionsCiv(v("Rus rush"), "rus")).toBe(true);
    expect(videoMentionsCiv(v("Mongolsfoo"), "mongols")).toBe(false);
  });
  it("is false for an unknown civ", () => {
    expect(videoMentionsCiv(v("Mongols"), "nope")).toBe(false);
  });
});

describe("isTierListVideo", () => {
  it("spots tier lists in the title or description", async () => {
    const { isTierListVideo } = await import("./civ-match");
    expect(isTierListVideo({ title: "AoE4 Tier List patch 17.1" })).toBe(true);
    expect(isTierListVideo({ title: "La tierlist des civs" })).toBe(true);
    expect(isTierListVideo({ title: "Guide", description: "Ma tier-list du moment" })).toBe(true);
    expect(isTierListVideo({ title: "Mongols build order" })).toBe(false);
  });
});
