import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parsePlayer, wikiPage } from "./player";

const p = parsePlayer("MarineLorD", readFileSync(join(__dirname, "__fixtures__/player-marinelord.html"), "utf8"));

describe("parsePlayer (MarineLorD)", () => {
  it("reads the infobox", () => {
    expect(p).toMatchObject({ name: "MarineLorD", realName: "Alexis Eusebio", country: "France", status: "Active", team: "Gentle Mates", earnings: "$313,721" });
    expect(p.links.map((l) => l.label)).toContain("Twitch");
  });
  it("reads the achievements", () => {
    expect(p.results.length).toBeGreaterThan(3);
    expect(p.results[0]).toMatchObject({ date: "2026-04-06", place: "1st", tier: "S-Tier", page: "Red_Bull_Wololo/Londinium/AoE4", prize: "$20,000" });
  });
  it("reads the recent matches", () => {
    expect(p.matches[0]).toMatchObject({ page: "EGC_Masters/2026/Winter", score: [3, 1], win: true, opponent: "VortiX", opponentCountry: "Spain", date: "2026-11-29T18:00:00.000Z" });
  });
  it("turns wiki links into page names", () => {
    expect(wikiPage("/ageofempires/A_B/2026#x")).toBe("A_B/2026");
    expect(wikiPage("https://example.com")).toBeNull();
  });
});
