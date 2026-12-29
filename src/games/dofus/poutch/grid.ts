/**
 * Placement grid of the Poutch: staggered rows of diamond cells, as on a fight map. A cell is (x, y) with distance = |dx| + |dy|,
 * as in the game. Our own code; the line of sight has not been checked in the game.
 */
export type Cell = { x: number; y: number };
/** The field: COLS cells a row, ROWS half-shifted rows. Tall rather than wide, so a cell stays easy to tap on a phone. */
export const COLS = 8;
export const ROWS = 25;

export const key = (c: Cell) => `${c.x},${c.y}`;
export const same = (a: Cell, b: Cell) => a.x === b.x && a.y === b.y;
export const at = (col: number, row: number): Cell => ({ x: (row + 2 * col + (row % 2)) / 2, y: (row - 2 * col - (row % 2)) / 2 });
export const FIELD: Cell[] = Array.from({ length: ROWS * COLS }, (_, i) => at(i % COLS, Math.floor(i / COLS)));
/** The cells one can stand on. `wide` and `tall`: its size, in half cells and in rows. */
export type Field = { cells: Cell[]; on: ReadonlySet<string>; wide: number; tall: number };
export const fieldOf = (cells: Cell[]): Field => ({ cells, on: new Set(cells.map(key)), wide: Math.max(...cells.map((c) => c.x - c.y)) + 2, tall: Math.max(...cells.map((c) => c.x + c.y)) + 1 });
/** The plain field, without any obstacle of its own. */
export const TRAINING = fieldOf(FIELD);
export const inside = (c: Cell, field = TRAINING) => field.on.has(key(c));
export const dist = (a: Cell, b: Cell) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
export const aligned = (a: Cell, b: Cell) => a.x === b.x || a.y === b.y;

/** Cells crossed by the segment a→b, ends excluded (sampled at each step of the longer axis). */
export function between(a: Cell, b: Cell): Cell[] {
  const n = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y));
  const out: Cell[] = [];
  for (let i = 1; i < n; i++) {
    const c = { x: Math.round(a.x + ((b.x - a.x) * i) / n), y: Math.round(a.y + ((b.y - a.y) * i) / n) };
    if (!out.some((o) => same(o, c))) out.push(c);
  }
  return out;
}

/** Line of sight: no obstacle on the cells between the two ends. */
export function sees(a: Cell, b: Cell, obstacles: ReadonlySet<string>): boolean {
  return between(a, b).every((c) => !obstacles.has(key(c)));
}

export type Reach = "ok" | "range" | "line" | "sight";
export type RangeRule = { min: number; max: number; line?: boolean; sight?: boolean; diagonal?: boolean };

/** Whether a spell with this range can target `to` from `from`. */
export function reach(rule: RangeRule, from: Cell, to: Cell, obstacles: ReadonlySet<string>): Reach {
  // For what aims in diagonal too (axes), a diagonal cell is one step away.
  const slant = !!rule.diagonal && Math.abs(from.x - to.x) === Math.abs(from.y - to.y);
  const d = slant ? Math.abs(from.x - to.x) : dist(from, to);
  if (d < rule.min || d > rule.max) return "range";
  if (rule.line && !slant && !aligned(from, to)) return "line";
  if (rule.sight !== false && !sees(from, to, obstacles)) return "sight";
  return "ok";
}

/** Steps needed to walk from one cell to another around what blocks the way, or null when out of reach. */
export function walk(from: Cell, to: Cell, blocked: ReadonlySet<string>, max: number, field = TRAINING): number | null {
  let edge = [from];
  const seen = new Set([key(from)]);
  for (let n = 0; n <= max; n++) {
    const next: Cell[] = [];
    for (const c of edge) {
      if (same(c, to)) return n;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const d = { x: c.x + dx, y: c.y + dy };
        if (seen.has(key(d)) || blocked.has(key(d)) || !inside(d, field)) continue;
        seen.add(key(d));
        next.push(d);
      }
    }
    edge = next;
  }
  return null;
}

/** Every cell within `max` steps, with the steps it takes. */
export function flood(from: Cell, blocked: ReadonlySet<string>, max: number, field = TRAINING): Map<string, { c: Cell; n: number }> {
  const seen = new Map([[key(from), { c: from, n: 0 }]]);
  let edge = [from];
  for (let n = 1; n <= max && edge.length; n++) {
    const next: Cell[] = [];
    for (const c of edge) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const d = { x: c.x + dx, y: c.y + dy };
      const k = key(d);
      if (seen.has(k) || blocked.has(k) || !field.on.has(k)) continue;
      seen.set(k, { c: d, n });
      next.push(d);
    }
    edge = next;
  }
  return seen;
}

/** Letters of the zone shapes we know how to draw. */
const DRAWN = "FPCXG+LTOQVU*#la";
export const zoneKnown = (shape: number) => DRAWN.includes(String.fromCharCode(shape));

/** Is `cell` in the zone of a spell cast from `from` on `aim`? A shape we cannot draw counts as its aimed cell alone. */
export function inZone(shape: number, p1: number, p2: number, from: Cell, aim: Cell, cell: Cell): boolean {
  const letter = String.fromCharCode(shape);
  // For these shapes the second number is a hole in the middle: the aimed cell is out of it.
  if (same(cell, aim)) return letter === "O" ? p1 === 0 : !("CXQG+*#".includes(letter) && p2 > 0);
  const dx = cell.x - aim.x;
  const dy = cell.y - aim.y;
  const d = Math.abs(dx) + Math.abs(dy);
  const east = Math.abs(aim.x - from.x) >= Math.abs(aim.y - from.y);
  const ahead = east ? dx * Math.sign(aim.x - from.x) : dy * Math.sign(aim.y - from.y);
  const side = east ? dy : dx;
  const slant = Math.abs(dx) === Math.abs(dy);
  switch (letter) {
    case "a": return true;
    // A fork: straight on, and along the two diagonals ahead. TO CHECK in the game.
    case "F": return ahead > 0 && ahead <= p1 && (side === 0 || Math.abs(side) === ahead);
    // The straight line from the caster to the aimed cell.
    case "l": return aligned(from, aim) && aligned(from, cell) && aligned(aim, cell) && dist(from, cell) + d === dist(from, aim) && dist(from, cell) >= p1;
    case "#": return slant && Math.abs(dx) <= p1 && Math.abs(dx) >= p2;
    case "*": return (dx === 0 || dy === 0 || slant) && Math.max(Math.abs(dx), Math.abs(dy)) <= p1 && Math.max(Math.abs(dx), Math.abs(dy)) >= p2;
    case "C": return d <= p1 && d >= p2;
    case "O": return d === p1;
    case "X":
    case "Q": return (dx === 0 || dy === 0) && d <= p1 && d >= p2;
    case "G": return Math.max(Math.abs(dx), Math.abs(dy)) <= p1;
    case "+": return slant && Math.abs(dx) <= p1 && Math.abs(dx) >= p2;
    case "L": return (east ? dy === 0 : dx === 0) && ahead > 0 && ahead <= p1;
    // Cone opening away from the caster (shovels), and half circle whose two arms come back beside the caster (scythes).
    case "V": return ahead > 0 && ahead <= p1 && Math.abs(side) <= ahead;
    case "U": return ahead < 0 && -ahead <= p1 && Math.abs(side) === -ahead;
    case "T": return (east ? dx === 0 : dy === 0) && d <= p1;
    default: return false;
  }
}

/** Isometric position of a cell centre, for a cell of width w. */
export const iso = (c: Cell, w: number) => ({ x: ((c.x - c.y) * w) / 2, y: ((c.x + c.y) * w) / 4 });

/**
 * The cell a finger means at a point of the board (same units as `iso`). A cell is a thin diamond, small on a phone: when the one
 * touched cannot be used, the nearest usable one right beside it (`ok`) is taken instead.
 */
export function cellAt(x: number, y: number, w: number, ok: (c: Cell) => boolean, field = TRAINING): Cell | null {
  const away = (c: Cell) => { const p = iso(c, w); return Math.abs(x - p.x) / (w / 2) + Math.abs(y - p.y) / (w / 4); };
  const near = field.cells.map((c) => ({ c, d: away(c) })).filter((n) => n.d <= 1.8).sort((a, b) => a.d - b.d);
  if (!near.length) return null;
  return (near.find((n) => ok(n.c)) ?? near[0]).c;
}
