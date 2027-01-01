import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import data from "../data/spell-states.json";
import { castIn, heroId, newDuel, unitOf, type Hero } from "../poutch/duel";
import { at, type Cell } from "../poutch/grid";
import { NO_AID, type Sheet } from "../poutch/sheet";
import { spellsOf } from "../poutch/spells";
import { badgesOf } from "./state-badges";

const five = (n: number) => ({ neutral: n, earth: n, fire: n, water: n, air: n });
const sheet: Sheet = { ap: 30, mp: 5, range: 2, crit: 0, summons: 1, life: 4500, init: 100, atk: { chars: five(0), power: 0, damage: 0, elementDamage: five(0), critDamage: 0, spellPct: 0, weaponPct: 0, meleePct: 0, rangedPct: 0, pushDamage: 0, level: 200 }, res: { pct: five(0), flat: five(0), push: 0, crit: 0, melee: 0, ranged: 0 }, aid: NO_AID };
const A = at(3, 10);
const by = (dx: number): Cell => ({ x: A.x + dx, y: A.y });
const after = (cls: number, name: string, aim: Cell, seat: 0 | 1, far = 2) => {
  const hero: Hero = { cls: String(cls), sheet, spells: spellsOf(cls) };
  const d = newDuel({ heroes: [hero, hero], cells: [A, by(far)], walls: new Set(), first: 0 });
  const before = badgesOf(d, unitOf(d, heroId(seat))!).map((b) => b.img);
  const r = castIn(d, 0, hero.spells.find((s) => s.name[0] === name)!, aim, () => 0.5).duel;
  return badgesOf(r, unitOf(r, heroId(seat))!).filter((b) => !before.includes(b.img));
};

describe("the states over the heads", () => {
  it("has a picture for each state the game draws", () => {
    const icons = Object.values(data.states).flatMap((s) => (s.length > 4 ? [s[4]] : []));
    expect(icons.length).toBeGreaterThan(100);
    expect([...new Set(icons)].filter((i) => !existsSync(`public/games/dofus/ankama/states/${i}.webp`))).toEqual([]);
  });
  it("shows Peinture de Guerre on its target, with the turns left", () => {
    expect(after(7, "Peinture de Guerre", by(2), 1)).toMatchObject([{ img: "/games/dofus/ankama/states/PeintureGuerre.webp", turns: 2, name: ["Peinture", "Paint"] }]);
  });
});
