import { describe, expect, it } from "vitest";
import { chooseFor } from "./ai";
import { newSeed } from "./engine";
import { cleanTeam, open, play, rebuild, swapSides, viewFor, type DuelData } from "./duel";

const s = (species: string, moves: string[] = []) => ({ species, item: "", ability: "", nature: "", moves, points: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 } });
const A = ["garchomp", "incineroar", "pelipper", "kingambit"].map((x) => s(x));
const B = ["charizard", "whimsicott", "sneasler", "farigiraf"].map((x) => s(x));

describe("battles between two players through a link", () => {
  it("replays the same battle from the seed and the choices, and shows each player their own side", () => {
    const d: DuelData = { mode: "double", seed: newSeed(), p1: { name: "Ana", sets: A }, p2: { name: "Bob", sets: B }, choices: [] };
    let s1 = 3;
    const rand = () => ((s1 = (s1 * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 400; i++) {
      const b = rebuild(d);
      if (b.ended) break;
      const side = open(b, "p1") ? "p1" : "p2";
      const choice = chooseFor(b, b[side]!, rand);
      if (!play(b, side, choice)) d.choices.push({ side, choice: "default" });
      else d.choices.push({ side, choice });
    }
    const b1 = rebuild(d);
    const b2 = rebuild(d);
    expect(b1.ended).toBe(true);
    expect(b1.winner).toBe(b2.winner);
    const v1 = viewFor(b1, "p1");
    const v2 = viewFor(b2, "p2");
    expect(v1.total).toBe(v2.total);
    expect(v1.snap.sides[0].name).toBe("Ana");
    expect(v2.snap.sides[0].name).toBe("Bob");
    expect(v2.snap.sides[1].mons.every((m) => m.item === "")).toBe(true);
    expect(v1.winner === "p1" ? v1.snap.winner : v2.snap.winner).toBe(v1.winner === "p1" ? "p1" : "p1");
  });

  it("lets a player give up", () => {
    const d: DuelData = { mode: "solo", seed: newSeed(), p1: { name: "Ana", sets: A }, p2: { name: "Bob", sets: B }, choices: [{ side: "p2", choice: "forfeit" }] };
    const b = rebuild(d);
    expect(b.ended).toBe(true);
    const v = viewFor(b, "p2");
    expect(v.snap.winner).toBe("p2");
    expect(v.lines).toContain("|forfeit|p1");
  });

  it("swaps the sides of a line for the guest", () => {
    expect(swapSides("|move|p1a: Garchomp|Earthquake|p2b: Charizard|[spread] p2a,p2b")).toBe("|move|p2a: Garchomp|Earthquake|p1b: Charizard|[spread] p1a,p1b");
    expect(swapSides("|player|p2|Bob|")).toBe("|player|p1|Bob|");
  });

  it("refuses teams that are too short or unknown", () => {
    expect(cleanTeam([s("garchomp")])).toBeNull();
    expect(cleanTeam("x")).toBeNull();
    expect(cleanTeam(A)?.length).toBe(4);
  });
});
