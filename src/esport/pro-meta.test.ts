import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseDraft } from "./aoe2cm/draft";
import { parseTournamentPage } from "./liquipedia/tournament";
import { proMeta } from "./pro-meta";

const wiki = readFileSync(join(__dirname, "liquipedia/__fixtures__/egc-masters-2026-winter.wiki"), "utf8");
const t = parseTournamentPage("EGC_Masters/2026/Winter", wiki);
const draft = parseDraft("kUKPf", JSON.parse(readFileSync(join(__dirname, "aoe2cm/__fixtures__/draft-kUKPf.json"), "utf8")));

describe("proMeta", () => {
  it("counts played, won, banned and picked civs", () => {
    const m = proMeta([t], [draft]);
    expect(m.games).toBeGreaterThan(100);
    expect(m.drafts).toBe(1);
    const zhu = m.rows.find((r) => r.civ === "zhu_xis_legacy")!;
    expect(zhu.banned).toBe(1);
    const total = m.rows.reduce((s, r) => s + r.played, 0);
    expect(total).toBeLessThanOrEqual(m.games * 2);
  });
  it("ranks into S to D, best score first", () => {
    const m = proMeta([t], [draft]);
    expect(m.rows[0].tier).toBe("S");
    expect(m.rows.at(-1)!.tier).toBe("D");
    for (let i = 1; i < m.rows.length; i++) expect(m.rows[i - 1].score).toBeGreaterThanOrEqual(m.rows[i].score);
  });
  it("works without drafts", () => {
    const m = proMeta([t], []);
    expect(m.rows.every((r) => r.banned === 0)).toBe(true);
    expect(m.rows.length).toBeGreaterThan(10);
  });
});

describe("playerCivStats", () => {
  it("counts a pro's games and wins per civ, whichever side they sit on", async () => {
    const { playerCivStats } = await import("./pro-meta");
    const game = (civs: [string, string], winner: 1 | 2) => ({ map: null, winner, civs, vod: null });
    const match = { key: "a", id: "a", round: 1, label: null, bestOf: 3, date: null, opponents: ["Viper", "TheViper"] as [string, string], score: [null, null] as [null, null], winner: 1 as const, games: [game(["Vikings", "Rus"], 1), game(["Rus", "Vikings"], 2)], civDrafts: [] };
    const t = { stages: [{ title: "", groups: [{ title: null, kind: "list", matches: [match] }] }] } as never;
    expect(playerCivStats([t], "viper")).toEqual(playerCivStats([t], "VIPER"));
    expect(playerCivStats([t], "Nobody")).toEqual([]);
  });
});
