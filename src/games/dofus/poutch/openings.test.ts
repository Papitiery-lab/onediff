import { describe, expect, it } from "vitest";
import { think } from "./brain";
import { castIn, heroId, newDuel, refusalIn, spellIn, unitOf, walkIn, type Duel, type Hero } from "./duel";
import { at, type Cell } from "./grid";
import items from "../data/items.json";
import type { Item } from "../model";
import { NO_AID, type Sheet } from "./sheet";
import { spellsOf, weaponOf } from "./spells";
import { takenBy } from "./variants";

const five = (n: number) => ({ neutral: n, earth: n, fire: n, water: n, air: n });
const sheet = (p: Partial<Sheet> = {}): Sheet => ({
  ap: 12, mp: 5, range: 0, crit: 0, summons: 1, life: 4000, init: 100, aid: NO_AID, res: { pct: five(0), flat: five(0), push: 0, crit: 0, melee: 0, ranged: 0 },
  atk: { chars: { ...five(0), earth: 700 }, power: 100, damage: 0, elementDamage: { ...five(0), earth: 60 }, critDamage: 0, spellPct: 0, weaponPct: 0, meleePct: 0, rangedPct: 0, pushDamage: 0, level: 200 }, ...p,
});
const A = at(3, 12);
const by = (dx: number, dy = 0): Cell => ({ x: A.x + dx, y: A.y + dy });
const only = (cls: number, names: string[], p: Partial<Sheet> = {}): Hero => ({ cls: String(cls), sheet: sheet(p), spells: spellsOf(cls).filter((s) => names.includes(s.name[0])) });
const wall: Hero = { cls: "8", sheet: sheet({ life: 9000 }), spells: [] };
/** What the computer does in its turn, by name, every act being allowed. */
const played = (d: Duel): { names: string[]; end: Duel; aims: Map<string, Cell> } => {
  const names: string[] = [];
  const aims = new Map<string, Cell>();
  for (const a of think(d, { ms: 700 })) {
    if ("walk" in a) { d = walkIn(d, a.who, a.walk)!.duel; continue; }
    const s = spellIn(d, a.who, a.spell)!;
    expect(refusalIn(d, a.who, s, a.aim)).toBeNull();
    d = castIn(d, a.who, s, a.aim, null).duel;
    names.push(s.name[0]);
    aims.set(s.name[0], a.aim);
  }
  return { names, end: d, aims };
};
const duel = (me: Hero, to: Cell) => newDuel({ heroes: [me, wall], cells: [A, to], walls: new Set(), first: 0 });

describe("the Iop of the computer sets up its big turn", () => {
  it("borrows AP from the next turn with Précipitation when that brings somebody down", () => {
    const blows = ["Pression", "Concentration", "Accumulation"];
    const team = (hp: number, ap: number, names: string[]) => { const d = { ...newDuel({ heroes: [only(8, names, { ap }), wall, wall, wall], cells: [A, by(2), by(-3), by(9)], walls: new Set<string>(), first: 0 }), turn: 3 }; return { ...d, players: d.players.map((p, i) => (i === 1 ? { ...p, hp } : p)) }; };
    const dealt = (ap: number) => 9000 - unitOf(played(team(9000, ap, blows)).end, heroId(1))!.hp;
    const [plain, more] = [dealt(12), dealt(15)];
    expect(more).toBeGreaterThan(plain);
    const { names, end } = played(team(Math.round((plain + more) / 2), 12, [...blows, "Précipitation"]));
    expect(names).toContain("Précipitation");
    expect(unitOf(end, heroId(1))).toBeUndefined();
  });
  it("casts Colère de Iop on nobody when the enemy is too far, to have it ready", () => {
    const { names, aims } = played(duel(only(8, ["Colère de Iop"]), by(14)));
    expect(names).toEqual(["Colère de Iop"]);
    expect(aims.get("Colère de Iop")).not.toEqual(by(14));
  });
  it("casts Maîtrise d'Arme with a weapon that strikes, and strikes with it", () => {
    const axe = weaponOf((items as unknown as Item[]).find((i) => i.k === "weapon" && i.n === "Hache de Ninma"))!;
    const me = only(8, ["Maîtrise d'Arme"]);
    const { names } = played({ ...duel({ ...me, spells: [...me.spells, axe] }, by(1)), turn: 3 });
    expect(names[0]).toBe("Maîtrise d'Arme");
    expect(names).toContain(axe.name[0]);
    // With nobody in reach yet, it is ready for the next turn.
    expect(played(duel({ ...me, spells: [...me.spells, axe] }, by(14))).names).toEqual(["Maîtrise d'Arme"]);
  });
});

describe("the Eniripsa of the computer paints for its Iop", () => {
  it("paints the enemy its teammate can go and push", () => {
    const eni = only(7, ["Peinture de Guerre"], { ap: 2, mp: 0 });
    const pusher = only(8, ["Intimidation", "Violence"], { atk: { ...sheet().atk, pushDamage: 500 } });
    // One enemy beside the Iop, the other one far from it, as close to the Eniripsa.
    const d = newDuel({ heroes: [eni, wall, pusher, wall], cells: [A, by(5, 1), by(-6), by(-5, 1)], walls: new Set(), first: 0 });
    expect(played(d).aims.get("Peinture de Guerre")).toEqual(by(-5, 1));
  });
});

describe("the spells the computer takes for its element", () => {
  it("are those of the players seen in video or in game", () => {
    const names = (el: "earth" | "fire", mine: boolean) => takenBy(spellsOf(8), null, "iop", sheet({ atk: { ...sheet().atk, chars: { ...five(0), [el]: 900 }, elementDamage: five(0) } }), mine).map((s) => s.name[0]);
    expect(names("fire", false)).toEqual(expect.arrayContaining(["Tumulte", "Conquête", "Rassemblement"]));
    expect(names("earth", false)).not.toContain("Tumulte");
    expect(names("fire", true)).not.toContain("Tumulte");
  });
});
