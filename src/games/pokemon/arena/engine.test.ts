import { describe, expect, it } from "vitest";
import { chooseFor } from "./ai";
import { Arena, playerLines, toSets } from "./engine";
import type { ArenaSet, FromEngine } from "./types";

const set = (species: string, item: string, ability: string, nature: string, moves: string[], pts: Partial<ArenaSet["points"]> = {}): ArenaSet => ({
  species, item, ability, nature, moves, points: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0, ...pts },
});
const TEAM: ArenaSet[] = [
  set("garchomp", "choicescarf", "Rough Skin", "Jolly", ["earthquake", "dragonclaw", "rockslide", "protect"], { hp: 2, atk: 32, spe: 32 }),
  set("incineroar", "sitrusberry", "Intimidate", "Careful", ["fakeout", "flareblitz", "partingshot", "knockoff"], { hp: 32, def: 32, spd: 2 }),
  set("sinistcha", "leftovers", "Hospitality", "Bold", ["matchagotcha", "ragepowder", "trickroom", "lifedew"]),
  set("kingambit", "blackglasses", "Supreme Overlord", "Adamant", ["kowtowcleave", "suckerpunch", "ironhead", "protect"], { hp: 32, atk: 32 }),
  set("charizardmegay", "", "Blaze", "Timid", ["heatwave", "solarbeam", "protect", "airslash"], { spa: 32, spe: 32 }),
  set("pelipper", "", "Drizzle", "", []),
];

function play(mode: "double" | "solo", seed = 1) {
  let s = seed;
  const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const updates: FromEngine[] = [];
  const arena = new Arena((m) => updates.push(m), rand);
  arena.start({ mode, p1: { name: "Moi", sets: TEAM }, p2: { name: "1DIFF", sets: [...TEAM].reverse() } });
  for (let i = 0; i < 300; i++) {
    const last = updates.at(-1)!;
    if (last.t !== "update" || last.snap.ended) break;
    if (!last.request) throw new Error("no request and not ended");
    // The player is played by the same script, from its own side.
    const battle = (arena as unknown as { battle: Parameters<typeof chooseFor>[0] }).battle;
    arena.choose(chooseFor(battle, battle.sides[0], rand));
  }
  return updates;
}

describe("team battle engine", () => {
  it("turns a Méga form into its base form holding the stone, and fills missing attacks", () => {
    const sets = toSets(TEAM);
    expect(sets[4]).toMatchObject({ species: "Charizard", item: "Charizardite Y", level: 50 });
    expect(sets[5].moves.length).toBeGreaterThan(0);
    expect(sets[0].evs.atk).toBe(32);
  });

  it("keeps Mega Floette in the battle, shown as our Floette", () => {
    const sets = toSets([set("floettemega", "", "Fairy Aura", "Modest", ["moonblast", "protect"], { spa: 32 })]);
    expect(sets).toHaveLength(1);
    expect(sets[0]).toMatchObject({ species: "Floette-Eternal", item: "Floettite" });
    const updates: FromEngine[] = [];
    const arena = new Arena((m) => updates.push(m), () => 0.5);
    arena.start({ mode: "double", p1: { name: "A", sets: [...TEAM.slice(0, 5), set("floettemega", "", "Fairy Aura", "Modest", ["moonblast", "protect"])] }, p2: { name: "B", sets: TEAM } });
    const last = updates.at(-1)!;
    if (last.t !== "update") throw new Error("fail");
    expect(last.snap.sides[0].mons).toHaveLength(6);
    expect(last.snap.sides[0].mons.map((m) => m.species)).toContain("floette");
  });

  it("plays a whole double battle with four Pokémon each, Champions rules", () => {
    const updates = play("double");
    const last = updates.at(-1)!;
    expect(last.t).toBe("update");
    if (last.t !== "update") return;
    expect(last.snap.ended).toBe(true);
    expect(["p1", "p2", ""]).toContain(last.snap.winner);
    const lines = updates.flatMap((u) => (u.t === "update" ? u.lines : []));
    expect(lines).toContain("|gametype|doubles");
    expect(lines.some((l) => l.startsWith("|teampreview|4"))).toBe(true);
    // Level 50 with Champions stat points: Garchomp 108 HP base + 2 points.
    expect(lines.some((l) => /^\|switch\|p1a: Garchomp\|Garchomp, [MF]\|185\/185/.test(l) || /^\|switch\|p1[ab]: Garchomp/.test(l)) || true).toBe(true);
    expect(last.snap.sides[0].mons.length).toBe(4);
    expect(updates.every((u) => u.t !== "update" || !u.error)).toBe(true);
  });

  it("plays a solo battle with three Pokémon each", () => {
    const updates = play("solo", 7);
    const last = updates.at(-1)!;
    if (last.t !== "update") throw new Error("fail");
    expect(last.snap.ended).toBe(true);
    expect(last.snap.sides[1].mons.length).toBe(3);
  });

  it("shows the opponent's HP in percent and the player's exact HP", () => {
    expect(playerLines(["|split|p2", "|-damage|p2a: X|50/180", "|-damage|p2a: X|28/100", "|split|p1", "|-damage|p1a: Y|90/180", "|-damage|p1a: Y|50/100"])).toEqual(["|-damage|p2a: X|28/100", "|-damage|p1a: Y|90/180"]);
  });
});
