/** What stands over the head of a fighter: `y` is its top, in pixels of the board. */
export type Over = { n: number; x: number; y: number; w: number; h: number };

const GAP = 1.5;
/** How far up each one goes so that none covers another. Those in front stay where they are, those behind rise. */
export function barLifts(list: Over[]): Map<number, number> {
  const out = new Map<number, number>();
  const set: Over[] = [];
  for (const o of [...list].sort((a, b) => b.y - a.y || a.x - b.x)) {
    let y = o.y;
    for (let again = true; again; ) {
      const on = set.find((s) => Math.abs(s.x - o.x) < (s.w + o.w) / 2 + GAP && y < s.y + s.h + GAP && y + o.h + GAP > s.y);
      again = !!on;
      if (on) y = on.y - o.h - GAP - 0.01;
    }
    set.push({ ...o, y });
    out.set(o.n, o.y - y);
  }
  return out;
}
