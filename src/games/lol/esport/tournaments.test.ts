import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { splitTournaments } from "@/esport/liquipedia/tournaments";
import { parseLolTournaments } from "./tournaments";

const html = readFileSync(join(__dirname, "__fixtures__/s-tier-tournaments.html"), "utf8");

describe("tournois LoL (Liquipedia)", () => {
  const list = parseLolTournaments(html, "S-Tier");
  it("lit les lignes de la page S-Tier", () => {
    expect(list.length).toBeGreaterThan(10);
    const worlds = list.find((t) => t.name === "2026 World Championship")!;
    expect(worlds).toMatchObject({
      url: "https://liquipedia.net/leagueoflegends/World_Championship/2026",
      start: "2026-10-15",
      end: "2026-11-14",
      prize: "$5,000,000",
      tier: "S-Tier",
    });
    expect(worlds.location).toContain("Los Angeles");
  });
  it("sépare en cours, à venir et terminés", () => {
    const s = splitTournaments(list, "2026-12-05");
    expect(s.finished.length).toBeGreaterThan(0);
    expect(s.finished[0].winner).toBeTruthy();
  });
});
