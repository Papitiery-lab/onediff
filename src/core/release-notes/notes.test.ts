import { describe, expect, it } from "vitest";
import { NOTES, gamesOfGroup, noteForGame } from "./notes";

describe("release notes", () => {
  it("are newest first, with unique dates", () => {
    const dates = NOTES.map((n) => n.date);
    expect(dates).toEqual([...dates].sort().reverse());
    expect(new Set(dates).size).toBe(dates.length);
  });
  it("are written in French and English everywhere", () => {
    for (const n of NOTES) {
      for (const t of [n.title, n.summary, ...n.groups.flatMap((g) => [g.title, ...g.items])]) {
        expect(t.fr.trim().length).toBeGreaterThan(0);
        expect(t.en.trim().length).toBeGreaterThan(0);
      }
    }
  });
  it("reads the game of a group from its title", () => {
    const g = (fr: string) => gamesOfGroup({ title: { fr, en: fr }, items: [] });
    expect(g("Pokémon Champions")).toEqual(["pokemon"]);
    expect(g("WoW Forever · guildes")).toEqual(["wow-forever"]);
    expect(g("WoW et WoW Forever · conseils par classe")).toEqual(["wow-forever", "wow"]);
    expect(g("World of Warcraft")).toEqual(["wow"]);
    expect(g("Tout le site")).toEqual(["site"]);
    expect(g("Pronostics, profil et StarCraft II")).toEqual(["sc2"]);
  });
  it("narrows a note to one game without losing any group overall", () => {
    for (const n of NOTES) {
      expect(noteForGame(n, null)).toBe(n);
      for (const grp of n.groups) expect(gamesOfGroup(grp).some((k) => noteForGame(n, k)?.groups.includes(grp))).toBe(true);
    }
  });
});
