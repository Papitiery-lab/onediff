import { describe, expect, it } from "vitest";
import { styleKnowledge, styleStats, STYLES } from "./styles";
import type { RefTeam } from "./teams/refs";

const team = (id: string, mons: string[], date = "2026-12-10"): RefTeam => ({ id, player: "p", event: "e", eventUrl: null, result: "", date, mons, sets: null, code: null, paste: null, source: "limitless" });

describe("team styles", () => {
  it("counts teams, shares and the Pokémon most seen per style", () => {
    const teams = [team("a", ["pelipper", "archaludon"]), team("b", ["pelipper", "garchomp"]), team("c", ["kingambit", "farigiraf"])];
    const s = styleStats(teams, (t) => (t.mons.includes("pelipper") ? "rain" : "trickroom"));
    const rain = s.find((x) => x.arch === "rain")!;
    expect(rain).toMatchObject({ teams: 2, share: 66.7 });
    expect(rain.top[0]).toEqual({ id: "pelipper", n: 2 });
    expect(rain.thin).toBe(true);
    expect(s.find((x) => x.arch === "sun")!.teams).toBe(0);
    expect(s).toHaveLength(STYLES.length);
  });
  it("finds creator entries for the main styles", () => {
    for (const a of ["rain", "trickroom", "tailwind", "balance"] as const) expect(styleKnowledge(a).length).toBeGreaterThan(5);
    expect(styleKnowledge("rain").every((k) => k.fr.length > 0)).toBe(true);
  });
});
