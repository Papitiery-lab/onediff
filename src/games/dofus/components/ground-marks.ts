import type { Element } from "../poutch/damage";
import { bellsOf, holds, isBell } from "../poutch/duel-bells";
import { BOMBS, firesOf } from "../poutch/duel-bombs";
import { sideOf, unitsOf, type Duel } from "../poutch/duel";
import { wayFrom } from "../poutch/duel-portals";
import { key, same } from "../poutch/grid";
import { EL, rankOf } from "../poutch/script";
import { EL_COLOR } from "./stat-icon";
import type { TrapMark } from "./poutch-board";

const AURA = "#a05cf0";
/** What the classes played line by line put on the board beside traps and glyphs: walls between bombs, portals, and the auras worn by a fighter. */
export function groundMarks(d: Duel, nameOf: (spell: number) => string, /** What a portal says: its rank, and that of the one to come out of, null when nothing goes through. */ portal: (n: number, out: number | null) => string): TrapMark[] {
  const free = d.field.cells.filter((c) => !d.walls.has(key(c)));
  const wallColor = (kind: number, rank: number) => { const l = rankOf(BOMBS[kind].wall, rank)?.lines.find((x) => EL[x.a]); return l ? EL_COLOR[EL[l.a] as Element] ?? "#f97316" : "#f97316"; };
  const busy = unitsOf(d);
  return [
    // An aura over the whole board needs no drawing.
    ...bellsOf(d).filter((b) => b.size < 4).map((b): TrapMark => ({ n: 1, id: `b${b.who}.${b.id}`, at: b.at, cells: free.filter((c) => holds(b, c)), color: isBell(b.id) ? AURA : "#ffd98a", label: nameOf(b.spell), kind: "aura", foe: sideOf(b.seat) === 1 })),
    ...firesOf(d).map((f, i): TrapMark => ({ n: 1, id: `f${i}`, at: f.cells[0], cells: f.cells, color: wallColor(f.kind, f.rank), label: nameOf(BOMBS[f.kind].wall), kind: "fire", foe: sideOf(f.seat) === 1 })),
    ...(d.portals ?? []).map((p): TrapMark => {
      const mine = d.portals!.filter((x) => x.seat === p.seat);
      const rank = mine.indexOf(p) + 1;
      const way = p.off || busy.some((u) => same(u.at, p.at)) ? null : wayFrom(d, p.at);
      const out = way && mine.findIndex((x) => same(x.at, way.out)) + 1;
      return { n: rank, id: `p${p.n}`, at: p.at, cells: [p.at], color: sideOf(p.seat) ? "#ff9a8d" : "#5fe0d0", label: portal(rank, out || null), ...(way ? { out: way.out } : {}), kind: "portal", foe: sideOf(p.seat) === 1, off: !way };
    }),
  ];
}
