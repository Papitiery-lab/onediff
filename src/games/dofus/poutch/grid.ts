/** Placement grid for the Poutch: a diamond of square cells, distance = |dx| + |dy| as in the game. Our own code. */
export type Cell = { x: number; y: number };
export const SIZE = 12;

export const key = (c: Cell) => `${c.x},${c.y}`;
export const same = (a: Cell, b: Cell) => a.x === b.x && a.y === b.y;
export const inside = (c: Cell, size = SIZE) => c.x >= 0 && c.y >= 0 && c.x < size && c.y < size;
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

export type Reach = "ok" | "range" | "line" | "sight" | "occupied";
export type RangeRule = { min: number; max: number; line?: boolean; sight?: boolean };

/** Whether a spell with this range can target `to` from `from`. */
export function reach(rule: RangeRule, from: Cell, to: Cell, obstacles: ReadonlySet<string>): Reach {
  const d = dist(from, to);
  if (d < rule.min || d > rule.max) return "range";
  if (rule.line && !aligned(from, to)) return "line";
  if (rule.sight !== false && !sees(from, to, obstacles)) return "sight";
  return "ok";
}

/** Isometric position of a cell centre for an SVG of cell width w. */
export function iso(c: Cell, w: number) {
  return { x: ((c.x - c.y) * w) / 2, y: ((c.x + c.y) * w) / 4 };
}
