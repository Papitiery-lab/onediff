/*
 * The vials of an Eniripsa as a weapon, for the computer: laid beside an enemy, filled by the blow that hits it, then burst by the next blow of the same element.
 * The first blow of a turn that fills one gives an AP back, and a burst hits every enemy two cells around, other vials with it.
 * Worked out on the cells alone; the turns found are then played on a copy of the fight and compared with the others (brain.ts).
 */
import { birthsIn, costIn, foesOf, friendsOf, limitIn, maxRange, refusalIn, unitsOf, type Duel, type Unit } from "./duel";
import { dist, inZone, key, sees, type Cell } from "./grid";
import type { SimSpell } from "./spells";
import { isVial } from "./vials";

/** Mot Alchimique. */
export const ALCHEMY = 25802;
/** How far a burst goes. */
const BURST = 2;
/** Aims tried for each spell before giving up. */
const TRIED = 6;
export type Brew = { /** Where vials are laid first. */ lay: Cell[]; spell: number; aim: Cell; /** Enemies hit, and vials caught by the blow. */ foes: number; vials: number };

const wide = (s: SimSpell) => s.hits.some((h) => h.p1 > 0 && String.fromCharCode(h.shape) !== "P" && h.el !== "n" && h.el !== "b");
const catches = (s: SimSpell, from: Cell, aim: Cell, c: Cell) => s.hits.some((h) => inZone(h.shape, h.p1, h.p2, from, aim, c));

/** The best ways to catch an enemy and vials with one blow, those already there counted, the most promising first. */
export function brewsOf(d: Duel, u: Unit, most = 4): Brew[] {
  const alchemy = u.spells.find((s) => s.id === ALCHEMY);
  if (!alchemy || !u.hero) return [];
  const foes = foesOf(d, u.side).filter((f) => f.hero && dist(f.at, u.at) <= 12);
  const mine = friendsOf(d, u.side).filter((f) => f.seat === u.seat && f.mate && isVial(f.mate.creature.id));
  const busy = new Set(unitsOf(d).map((x) => key(x.at)));
  const ap = costIn(d, u, alchemy);
  const free = new Map<string, boolean>();
  const lays = (c: Cell) => {
    let ok = free.get(key(c));
    if (ok === undefined) {
      const b = !busy.has(key(c)) && !limitIn(d, u, alchemy) && dist(u.at, c) <= maxRange(d, u, alchemy) ? birthsIn(d, u, alchemy, c) : null;
      free.set(key(c), (ok = !!b && typeof b !== "string" && refusalIn(d, u.id, alchemy, c) === null));
    }
    return ok;
  };
  const mates = friendsOf(d, u.side).filter((f) => f.hero && f.id !== u.id);
  if (!foes.length) return [];
  /** The cells a blow or a vial could go to: how far from an enemy, and from a teammate. */
  const around = d.field.cells.flatMap((c) => { const near = Math.min(...foes.map((f) => dist(f.at, c))); return near <= 4 ? [{ c, near, mate: Math.min(9, ...mates.map((m) => dist(m.at, c))) }] : []; });
  const out: Brew[] = [];
  for (const s of u.spells) {
    const cost = costIn(d, u, s);
    if (!wide(s) || cost > u.ap || limitIn(d, u, s)) continue;
    const far = maxRange(d, u, s);
    const span = Math.min(4, Math.max(...s.hits.map((h) => h.p1)));
    // The aim that hits the most enemies, then the closest to one of them: the first that works is kept for each number of vials to lay.
    const aims = around.flatMap(({ c, near }) => {
      const away = dist(u.at, c);
      const struck = near > span || away > far || away < s.range.min ? [] : foes.filter((f) => catches(s, u.at, c, f.at));
      return struck.length ? [{ aim: c, near, struck }] : [];
    }).sort((a, b) => b.struck.length - a.struck.length || a.near - b.near);
    const kept = new Map<number, Brew>();
    const wanted = 1 + Number(u.ap >= cost + ap) + Number(u.ap >= cost + 2 * ap);
    for (const { aim, struck } of aims.slice(0, TRIED)) {
      if (kept.size >= wanted) break;
      const there = mine.filter((v) => catches(s, u.at, aim, v.at) && struck.some((f) => dist(f.at, v.at) <= BURST)).length;
      if (refusalIn(d, u.id, s, aim) !== null) continue;
      if (there && !kept.has(0)) kept.set(0, { lay: [], spell: s.id, aim, foes: struck.length, vials: there });
      if (wanted < 2 || kept.has(wanted - 1)) continue;
      // A vial stops the sight like anybody else.
      const clear = (l: Cell[]) => s.range.sight === false || sees(u.at, aim, new Set([...d.walls, ...busy, ...l.map(key)]));
      // Where one more would be caught too, close enough to burst on them; at equal worth, within reach of a teammate.
      const cells: Cell[] = [];
      for (const { c } of around.filter((x) => x.near <= BURST && dist(x.c, aim) <= span).sort((a, b) => a.mate - b.mate)) {
        if (!catches(s, u.at, aim, c) || !struck.some((f) => dist(f.at, c) <= BURST) || !lays(c) || !clear([...cells, c])) continue;
        // The second one close enough to the first to burst with it.
        if (cells.length && dist(cells[0], c) > BURST) continue;
        cells.push(c);
        if (cells.length >= wanted - 1) break;
      }
      for (let n = 1; n <= cells.length; n++) if (!kept.has(n)) kept.set(n, { lay: cells.slice(0, n), spell: s.id, aim, foes: struck.length, vials: there + n });
    }
    out.push(...kept.values());
  }
  const strength = new Map(u.spells.map((s) => [s.id, s.hits.reduce((n, h) => n + h.min + h.max, 0) / Math.max(1, costIn(d, u, s))]));
  return out.sort((a, b) => strength.get(b.spell)! * b.foes * (1 + b.vials * 0.3) - strength.get(a.spell)! * a.foes * (1 + a.vials * 0.3)).slice(0, most);
}
