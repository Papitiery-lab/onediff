import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseSc2Tournament } from "./sc2-tournament";

// The fixture rebuilds the markup read on Liquipedia's "Kung Fu Cup 2026 Grand Finals" page (7 Dec 2026).
const html = readFileSync(new URL("./__fixtures__/sc2-tournament.html", import.meta.url), "utf8");

describe("SC2 tournament page", () => {
  const t = parseSc2Tournament(html);

  it("reads the infobox", () => {
    expect(t.info).toMatchObject({ organizer: "SCBoy", version: "Patch 5.0.17", location: "China", tier: "A-Tier", start: "2026-11-24", end: "2026-11-29", players: 8, prize: "$4,501.46 USD" });
  });

  it("lists the matches newest first, without unknown players", () => {
    expect(t.matches.map((m) => `${m.a.name}-${m.b.name}`)).toEqual(["herO-Solar", "Rogue-Solar", "Solar-Classic"]);
  });

  it("keeps races, scores, winner, best-of and maps", () => {
    const final = t.matches[0];
    expect(final.a).toMatchObject({ name: "herO", race: "protoss", score: 3, win: false, country: "South Korea" });
    expect(final.b).toMatchObject({ name: "Solar", race: "zerg", score: 4, win: true });
    expect(final.bestOf).toBe(7);
    expect(t.matches[2].maps).toEqual(["Old Sun Temple LE", "Ruby Rock"]);
  });

  it("names the champion from the last decided match", () => {
    expect(t.champion?.name).toBe("Solar");
  });
});
