import { describe, expect, it } from "vitest";
import { SPECIES } from "./dex";
import { emptyPoints, type SetData } from "./showdown";
import { checkTeam, decodeTeam, encodeTeam, speedBoard } from "./team-check";

const mk = (species: string, over: Partial<SetData> = {}): SetData => ({ species, item: "", ability: SPECIES.find((s) => s.id === species)!.abilities[0], nature: "", moves: ["protect"], points: emptyPoints(), ...over });
const ids = SPECIES.filter((s) => !s.mega).slice(0, 8).map((s) => s.id);

describe("checkTeam", () => {
  it("accepts a valid team of six", () => {
    const team = ids.slice(0, 6).map((id, i) => mk(id, { item: `item${i}` }));
    expect(checkTeam(team)).toEqual([]);
  });
  it("flags a short team, a repeated item, an unknown attack and too many points", () => {
    const team = [mk(ids[0], { item: "a" }), mk(ids[1], { item: "a", moves: ["earthquake"], points: { ...emptyPoints(), atk: 33, spe: 40 } })];
    const kinds = checkTeam(team, { [ids[1]]: ["protect"] }).map((i) => i.kind);
    expect(kinds).toEqual(expect.arrayContaining(["size", "item", "move", "points", "stat"]));
    expect(checkTeam(team)[0].severity).toBe("error");
  });
  it("flags an ability the Pokémon does not have and unspent points", () => {
    const issues = checkTeam([mk(ids[0], { ability: "nonexistent", points: { ...emptyPoints(), atk: 20 } })]);
    expect(issues.map((i) => i.kind)).toEqual(expect.arrayContaining(["ability", "unspent"]));
    expect(issues.find((i) => i.kind === "unspent")?.n).toBe(46);
  });
});

describe("speedBoard", () => {
  it("sorts the most played Pokémon around a speed", () => {
    const slow = SPECIES.reduce((a, b) => (a.stats[5] <= b.stats[5] ? a : b));
    const fast = SPECIES.filter((s) => !s.mega).reduce((a, b) => (a.stats[5] >= b.stats[5] ? a : b));
    const b = speedBoard(mk(fast.id, { points: { ...emptyPoints(), spe: 32 } }), [{ id: slow.id }, { id: fast.id }])!;
    expect(b.faster.map((s) => s.id)).toEqual([slow.id]);
    const c = speedBoard(mk(slow.id), [{ id: fast.id }])!;
    expect(c.slower.map((s) => s.id)).toEqual([fast.id]);
  });
});

describe("team link", () => {
  it("round-trips a team text with accents", () => {
    const text = "Garchomp @ Choice Scarf\nAbility: Rough Skin\n- Earthquake\n\nÉlektek";
    expect(decodeTeam(encodeTeam(text))).toBe(text);
    expect(decodeTeam("%%%")).toBeNull();
  });
});
