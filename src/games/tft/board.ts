// The TFT board: 8 rows of 7 hexagons (odd rows shifted half a hex to the right). The top four rows are the enemy half,
// the bottom four ours. A team is stored with LOCAL coordinates (r 0 = front line, c 0..6) so it fits either side.

export const COLS = 7;
export const ROWS = 8;
export const HALF = 4;
export type Side = "a" | "b";
export type Cell = { row: number; col: number };

/** A champion on a team, with its place on the team's half, its stars and its items. */
export type PlacedUnit = { champ: string; r: number; c: number; star: 1 | 2 | 3; items: string[] };
export const MAX_ITEMS = 3;

export const toGlobal = (side: Side, r: number, c: number): Cell => ({ row: side === "a" ? HALF + r : HALF - 1 - r, col: c });
export const toLocal = (row: number, col: number): { side: Side; r: number; c: number } =>
  row >= HALF ? { side: "a", r: row - HALF, c: col } : { side: "b", r: HALF - 1 - row, c: col };

const cube = (row: number, col: number) => {
  const x = col - (row - (row & 1)) / 2;
  return { x, y: -x - row, z: row };
};
export function hexDistance(a: Cell, b: Cell): number {
  const p = cube(a.row, a.col);
  const q = cube(b.row, b.col);
  return Math.max(Math.abs(p.x - q.x), Math.abs(p.y - q.y), Math.abs(p.z - q.z));
}
export function neighbors({ row, col }: Cell): Cell[] {
  const odd = row & 1;
  const d = odd
    ? [[0, 1], [0, -1], [-1, 1], [-1, 0], [1, 1], [1, 0]]
    : [[0, 1], [0, -1], [-1, 0], [-1, -1], [1, 0], [1, -1]];
  return d.map(([dr, dc]) => ({ row: row + dr, col: col + dc })).filter((n) => n.row >= 0 && n.row < ROWS && n.col >= 0 && n.col < COLS);
}

/** Where to put champions that have no place yet: melee in front, long range at the back, centre first. */
export function autoPlace(champs: { id: string; range: number }[], taken: PlacedUnit[] = []): PlacedUnit[] {
  const used = new Set(taken.map((u) => `${u.r}:${u.c}`));
  const order = [3, 2, 4, 1, 5, 0, 6];
  const out: PlacedUnit[] = [];
  for (const ch of [...champs].sort((a, b) => a.range - b.range)) {
    const want = Math.min(HALF - 1, Math.max(0, ch.range <= 1 ? 0 : ch.range - 1));
    let spot: { r: number; c: number } | null = null;
    for (const r of [want, ...Array.from({ length: HALF }, (_, i) => i).filter((i) => i !== want).sort((a, b) => Math.abs(a - want) - Math.abs(b - want))]) {
      const c = order.find((col) => !used.has(`${r}:${col}`));
      if (c !== undefined) {
        spot = { r, c };
        break;
      }
    }
    if (!spot) break;
    used.add(`${spot.r}:${spot.c}`);
    out.push({ champ: ch.id, r: spot.r, c: spot.c, star: 1, items: [] });
  }
  return out;
}

/** A team in a link: "champ:star:r:c:item+item" units joined by commas; a bare id is accepted (placed automatically). */
export const encodeTeam = (units: PlacedUnit[]) => units.map((u) => `${u.champ}:${u.star}:${u.r}:${u.c}${u.items.length ? `:${u.items.join("+")}` : ""}`).join(",");
export function decodeTeam(raw: string | undefined, known: Set<string>, rangeOf: (id: string) => number, max = HALF * COLS): PlacedUnit[] {
  const placed: PlacedUnit[] = [];
  const loose: string[] = [];
  for (const token of (raw ?? "").split(",")) {
    const [champ, star, r, c, items] = token.split(":");
    if (!known.has(champ) || placed.length + loose.length >= max) continue;
    const rr = Number(r);
    const cc = Number(c);
    const ok = Number.isInteger(rr) && Number.isInteger(cc) && rr >= 0 && rr < HALF && cc >= 0 && cc < COLS && !placed.some((u) => u.r === rr && u.c === cc);
    if (ok) placed.push({ champ, r: rr, c: cc, star: ([1, 2, 3] as const).find((s) => s === Number(star)) ?? 1, items: (items ?? "").split("+").filter(Boolean).slice(0, MAX_ITEMS) });
    else if (!loose.includes(champ) && !placed.some((u) => u.champ === champ)) loose.push(champ);
  }
  return [...placed, ...autoPlace(loose.map((id) => ({ id, range: rangeOf(id) })), placed)];
}
