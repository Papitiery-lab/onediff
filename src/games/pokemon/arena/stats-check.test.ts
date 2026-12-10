import { describe, expect, it } from "vitest";
import { Arena } from "./engine";
import { natureMod, speciesById, statValue, STATS } from "../dex";
import type { ArenaSet } from "./types";

const pts = (o: Partial<ArenaSet["points"]>): ArenaSet["points"] => ({ hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0, ...o });
const sets: ArenaSet[] = [
  { species: "garchomp", item: "", ability: "Rough Skin", nature: "Jolly", moves: ["earthquake"], points: pts({ hp: 2, atk: 32, spe: 32 }) },
  { species: "incineroar", item: "", ability: "Intimidate", nature: "Careful", moves: ["fakeout"], points: pts({ hp: 32, def: 18, spd: 16 }) },
  { species: "sinistcha", item: "", ability: "Hospitality", nature: "Bold", moves: ["matchagotcha"], points: pts({ hp: 20, def: 20, spa: 26 }) },
  { species: "kingambit", item: "", ability: "Defiant", nature: "Adamant", moves: ["suckerpunch"], points: pts({ hp: 0, atk: 32, spd: 2 }) },
  { species: "hatterene", item: "", ability: "Magic Bounce", nature: "Quiet", moves: ["psychic"], points: pts({ spa: 32, hp: 32, spd: 2 }) },
  { species: "whimsicott", item: "", ability: "Prankster", nature: "Timid", moves: ["moonblast"], points: pts({ spa: 32, spe: 32 }) },
];

/** Every stat the simulator computes (HP, Atk, Def, SpA, SpD, Spe) must equal the one we show, points and nature included. */
describe("stat points count in battle", () => {
  it("matches the displayed stats at level 50", () => {
    const arena = new Arena(() => {}, () => 0.5);
    arena.start({ mode: "double", p1: { name: "A", sets }, p2: { name: "B", sets: [...sets].reverse() } });
    const battle = (arena as unknown as { battle: { sides: { pokemon: { speciesState?: unknown; species: { id: string }; maxhp: number; storedStats: Record<string, number> }[] }[] } }).battle;
    for (const mon of battle.sides[0].pokemon) {
      const set = sets.find((s) => s.species === mon.species.id)!;
      const sp = speciesById(set.species)!;
      STATS.forEach((k, i) => {
        const ours = statValue(k, sp.stats[i], set.points[k], natureMod(set.nature, k));
        const theirs = k === "hp" ? mon.maxhp : mon.storedStats[k];
        expect(theirs, `${set.species} ${k}`).toBe(ours);
      });
    }
  });
});
