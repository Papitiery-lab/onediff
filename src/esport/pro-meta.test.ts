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
