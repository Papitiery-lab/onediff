import { describe, expect, it } from "vitest";
import { coachBattle } from "./coach";

const SETS = [{ species: "garchomp", moves: ["earthquake", "dragonclaw", "rockslide"] }];
describe("coachBattle", () => {
  it("suggests a better attack after a hit into an immunity", () => {
    const tips = coachBattle(["|turn|1", "|move|p1a: Garchomp|Earthquake|p2a: Rotom", "|-immune|p2a: Rotom"], SETS);
    expect(tips[0]).toMatchObject({ kind: "immune", mon: "garchomp", move: "earthquake", foe: "rotom" });
  });
  it("calls a switch the player should have anticipated", () => {
    const tips = coachBattle(["|turn|2", "|switch|p2a: Skarmory|Skarmory, M|100/100", "|move|p1a: Garchomp|Rockslide|p2a: Skarmory", "|-resisted|p2a: Skarmory"], SETS);
    expect(tips[0]).toMatchObject({ kind: "anticipate", foe: "skarmory", move: "rockslide" });
  });
  it("explains the foe's plan and the weakness that cost a Pokémon", () => {
    const tips = coachBattle(["|turn|1", "|move|p2a: Hatterene|Trick Room|", "|move|p2a: Hatterene|Dazzling Gleam|p1a: Garchomp", "|-supereffective|p1a: Garchomp"], SETS);
    expect(tips.map((t) => t.kind)).toEqual(expect.arrayContaining(["foeTrickRoom", "weak"]));
  });
  it("says the same mistake once", () => {
    const l = ["|turn|1", "|move|p1a: Garchomp|Earthquake|p2a: Rotom", "|-immune|p2a: Rotom", "|turn|2", "|move|p1a: Garchomp|Earthquake|p2a: Rotom", "|-immune|p2a: Rotom"];
    expect(coachBattle(l, SETS)).toHaveLength(1);
  });
});
