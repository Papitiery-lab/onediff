import { describe, expect, it } from "vitest";
import { archetypeOf, keyMon } from "./teams";
import { CURATED_TEAMS } from "./curated";
import { championsDex, toSets } from "./engine";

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

  it("reads Perish Trap before the weather", () => {
    expect(archetypeOf([s("gengarmega", "Shadow Tag", ["perishsong", "protect"]), s("politoed", "Drizzle", ["perishsong"])])).toBe("perishtrap");
    expect(archetypeOf([s("politoed", "Drizzle", ["perishsong"])])).toBe("rain");
  });
  it("hand-written Trick Room and Perish Trap teams are legal and read as such", () => {
    const dex = championsDex();
    for (const team of CURATED_TEAMS) {
      expect(archetypeOf(team.sets)).toBe(team.id);
      const sets = toSets(team.sets);
      expect(sets).toHaveLength(6);
      for (const [i, set] of sets.entries()) {
        expect(set.moves, team.sets[i].species).toHaveLength(4);
        const pool = dex.species.getMovePool(dex.species.get(set.species).id);
        for (const m of set.moves) expect(pool.has(dex.moves.get(m).id), `${set.species} ${m}`).toBe(true);
        if (team.sets[i].item) expect(dex.items.get(team.sets[i].item).exists, team.sets[i].item).toBe(true);
      }
    }
  });
});

describe("bulky teams", () => {
  const mon = (species: string, moves: string[]) => ({ species, ability: "", moves });
  it("recognises pivots, recovery and set-up together, and not an attack-only team", () => {
    const bulky = [mon("incineroar", ["partingshot"]), mon("rillaboom", ["uturn"]), mon("sinistcha", ["lifedew"]), mon("dragonite", ["dragondance"])];
    expect(archetypeOf(bulky)).toBe("bulky");
    const offense = [mon("garchomp", ["earthquake"]), mon("dragonite", ["extremespeed"]), mon("kingambit", ["suckerpunch"])];
    expect(archetypeOf(offense)).not.toBe("bulky");
  });
  it("lets weather and Trick Room come first", () => {
    const rain = [mon("pelipper", ["uturn"]), mon("rillaboom", ["uturn"]), mon("sinistcha", ["lifedew"]), mon("dragonite", ["dragondance"])];
    expect(archetypeOf(rain)).toBe("rain");
  });
});
