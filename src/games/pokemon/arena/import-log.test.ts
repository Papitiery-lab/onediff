import { describe, expect, it } from "vitest";
import { battleFromLog, parseLog, recurringTips, replayId, swapSides } from "./import-log";

const LOG = `|j|☆Alice
|player|p1|Alice|1|1500
|player|p2|Bob|2|1500
|gametype|doubles
|poke|p1|Garchomp, L50, M|
|poke|p1|Incineroar, L50, M|
|poke|p1|Sneasler, L50, F|
|poke|p1|Whimsicott, L50, F|
|poke|p2|Sneasler, L50, M|
|poke|p2|Rillaboom, L50, M|
|poke|p2|Garchomp, L50, F|
|poke|p2|Gholdengo, L50|
|start
|switch|p1a: Garchomp|Garchomp, L50, M|100/100
|switch|p1b: Incineroar|Incineroar, L50, M|100/100
|switch|p2a: Rillaboom|Rillaboom, L50, M|100/100
|switch|p2b: Gholdengo|Gholdengo, L50|100/100
|turn|1
|move|p1a: Garchomp|Earthquake|p2a: Rillaboom
|-damage|p2a: Rillaboom|60/100
|-resisted|p2a: Rillaboom
|move|p2a: Rillaboom|Grassy Glide|p1a: Garchomp
|-supereffective|p1a: Garchomp
|-damage|p1a: Garchomp|20/100
|faint|p1a: Garchomp
|turn|2
|move|p2b: Gholdengo|Make It Rain|p1b: Incineroar
|-damage|p1b: Incineroar|0 fnt
|faint|p1b: Incineroar
|win|Bob
`;

describe("import of a Showdown log", () => {
  it("reads players, winner and mode", () => {
    const p = parseLog(LOG)!;
    expect(p.players).toEqual(["Alice", "Bob"]);
    expect(p.winner).toBe("Bob");
    expect(p.doubles).toBe(true);
  });
  it("rejects text that is not a battle", () => {
    expect(parseLog("hello world")).toBeNull();
    expect(parseLog("|player|p1|A\n|player|p2|B")).toBeNull();
  });
  it("builds the battle from the first player's side", () => {
    const { battle, review } = battleFromLog(parseLog(LOG)!, 0, "x", "2026-12-11T10:00:00Z");
    expect(battle.win).toBe(false);
    expect(battle.mode).toBe("double");
    expect(battle.lead).toEqual(["garchomp", "incineroar"]);
    expect(battle.oppLead).toEqual(["rillaboom", "gholdengo"]);
    expect(battle.opp).toHaveLength(4);
    expect(battle.oppName).toBe("Bob");
    expect(battle.imported).toBe(true);
    expect(review.lost).toBe(2);
    expect(review.resisted).toBe(1);
  });
  it("swaps the sides when the player was the second one", () => {
    const { battle, review } = battleFromLog(parseLog(LOG)!, 1, "y", "2026-12-11T10:00:00Z");
    expect(battle.win).toBe(true);
    expect(battle.lead).toEqual(["rillaboom", "gholdengo"]);
    expect(battle.oppName).toBe("Alice");
    expect(review.ko).toBe(2);
  });
  it("swaps p1 and p2 in every position", () => {
    expect(swapSides(["|move|p1a: A|X|p2b: B", "|-sidestart|p2: Bob|x", "|player|p1|Alice|1"])).toEqual(["|move|p2a: A|X|p1b: B", "|-sidestart|p1: Bob|x", "|player|p2|Alice|1"]);
  });
  it("recognises replay links", () => {
    expect(replayId("https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2345?p2")).toBe("gen9championsvgc2026regmd-2345");
    expect(replayId("https://example.com/x")).toBeNull();
  });
  it("keeps the advice that comes back", () => {
    const tip = { kind: "resisted", turn: 1, mon: "garchomp", foe: "rillaboom" } as const;
    const b = { review: { tips: [tip] } } as never;
    expect(recurringTips([b, b, { review: undefined }])).toEqual([{ kind: "resisted", count: 2, mon: "garchomp", foe: "rillaboom" }]);
    expect(recurringTips([b])).toEqual([]);
  });
});
