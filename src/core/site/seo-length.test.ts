import { describe, expect, it } from "vitest";
import fr from "../../../messages/fr.json";
import en from "../../../messages/en.json";

// Search results cut a title near 60 characters (" · 1DIFF" is added after it) and a description near 155 (audit 14/12).
const PAGES = ["home", "aoe4", "builds", "civs", "boards", "encyclopedia", "tools", "videos", "esport", "sc2", "hots", "dow4", "dow4Encyclopedia", "wow", "patches"];
describe.each([["fr", fr], ["en", en]] as const)("Seo messages (%s)", (_, m) => {
  const seo = m.Seo as Record<string, { title: string; description: string }>;
  it.each(PAGES.filter((k) => seo[k]))("%s fits a search result", (k) => {
    expect(seo[k].title.length + (k === "home" ? 0 : 8)).toBeLessThanOrEqual(62);
    expect(seo[k].description.length).toBeLessThanOrEqual(160);
  });
});
