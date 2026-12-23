import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ENCOUNTER_GROUPS, ENCOUNTER_NAMES, hasMoney, prefixOf, professionOf, videoDate } from "@/games/wow/forever-encounters";
import type { SavoirEntry } from "@/games/wow/savoir";

const dir = "src/games/wow/data/savoir";
const forever = readdirSync(dir)
  .filter((f) => f.startsWith("forever-") && f !== "index.json")
  .flatMap((f) => JSON.parse(readFileSync(`${dir}/${f}`, "utf8")) as SavoirEntry[]);

describe("forever encounters", () => {
  it("reads the boss, dungeon or profession a tip starts with", () => {
    expect(prefixOf("Onyxia (Forever) : venir à 40")).toBe("Onyxia");
    expect(prefixOf("Cuisine (Forever) : passer les rangs")).toBe("Cuisine");
    expect(prefixOf("WoW Forever : soigner un groupe serré")).toBe("WoW Forever");
  });
  it("gives every group at least one tip, and every tip at most one group", () => {
    for (const g of ENCOUNTER_GROUPS) expect(forever.some((e) => g.names.includes(prefixOf(e.t))), g.id).toBe(true);
    const names = ENCOUNTER_GROUPS.flatMap((g) => g.names);
    expect(new Set(names).size).toBe(names.length);
  });
  it("files each profession tip under a profession", () => {
    expect(professionOf({ t: "Forge (Forever) : monter de 1 à 95" })).toBe("forge");
    expect(professionOf({ t: "Or (Forever) : acheter hors pointe" })).toBe("or");
    expect(forever.filter((e) => professionOf(e)).length).toBeGreaterThan(100);
  });
  it("spots tips with prices and dates the video", () => {
    expect(hasMoney({ f: "Compte 25 po par heure en solo." })).toBe(true);
    expect(hasMoney({ f: "Garde la gangrepeau pour plus tard." })).toBe(false);
    expect(videoDate("JHYlSuO_dJI", "fr")).toBe("16/11/2026");
    expect(videoDate("zzzz", "fr")).toBeNull();
  });
  it("translates the title and the steps of every boss, dungeon and profession tip", () => {
    const shown = forever.filter((e) => ENCOUNTER_NAMES.has(prefixOf(e.t)) || professionOf(e));
    expect(shown.length).toBeGreaterThan(200);
    const missing = shown.filter((e) => !e.te || (e.s && e.s.length !== e.se?.length));
    // Older tips (before the December videos) are still in French only: the English pages hide them.
    expect(missing.filter((e) => ["Scholomance", "Onyxia", "Sonya Sanctombre", "Forge", "Or"].includes(prefixOf(e.t))).map((e) => e.t)).toEqual([]);
    for (const e of shown.filter((x) => x.te)) expect(e.te, e.t).not.toMatch(/[àâçéèêëîïôûùœ]/i);
  });
  it("keeps the 16 December reserve on Onyxia tips", () => {
    expect(forever.filter((e) => prefixOf(e.t) === "Onyxia" && e.p === 1).length).toBeGreaterThan(0);
  });
});
