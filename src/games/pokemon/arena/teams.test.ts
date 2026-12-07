import { describe, expect, it } from "vitest";
import { archetypeOf, keyMon } from "./teams";

const s = (species: string, ability = "", moves: string[] = []) => ({ species, ability, moves });

describe("team names", () => {
  it("reads the weather from the setter's ability", () => {
    expect(archetypeOf([s("garchomp"), s("pelipper", "Drizzle")])).toBe("rain");
    expect(archetypeOf([s("charizardmegay", "Blaze"), s("venusaur", "Chlorophyll")])).toBe("sun");
    expect(archetypeOf([s("pelipper", "Keen Eye"), s("garchomp")])).toBe("rain");
  });
  it("then speed control, then the plan", () => {
    expect(archetypeOf([s("sinistcha", "Hospitality", ["trickroom", "ragepowder"]), s("kingambit")])).toBe("trickroom");
    expect(archetypeOf([s("whimsicott", "Prankster", ["tailwind", "moonblast"])])).toBe("tailwind");
    expect(archetypeOf([s("garchomp", "Rough Skin", ["earthquake"]), s("dragonite", "", ["extremespeed"])])).toBe("offense");
  });
  it("names the team after its Méga, else its strongest attacker", () => {
    expect(keyMon([s("incineroar"), s("charizardmegay"), s("garchomp")])).toBe("charizardmegay");
    expect(keyMon([s("pelipper"), s("garchomp")])).toBe("garchomp");
  });
});
