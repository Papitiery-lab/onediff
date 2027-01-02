/**
 * Reads the end screen of a fight, tab « Statistiques », from a picture the player chose. Everything happens on their device: no picture is sent or kept, and the
 * names of the players are not on that tab. The heads of the classes stand on blue or red tiles, one column each; the numbers of the player are in gold.
 * Pure functions on raw pixels, so that they can be tried without a browser.
 */
import { LINE_KEYS, SOURCES, type LineKey, type Split } from "../fights";

export type Picture = { data: Uint8ClampedArray | Uint8Array; width: number; height: number };
export type Box = { x: number; y: number; w: number; h: number };
export type Tile = Box & { side: "blue" | "red" };

const TILES = { blue: [62, 102, 131], red: [117, 80, 84] } as const;
/** How far a pixel may be from the colour of a tile: captures saved as JPEG drift a little. */
const DRIFT = 18;

/** The tiles of the heads, from left to right: squares of the same size on one line. */
export function tilesOf(p: Picture): Tile[] {
  const { data, width: w, height: h } = p;
  const mark = new Uint8Array(w * h);
  for (let i = 0, j = 0; i < mark.length; i++, j += 4) {
    const near = (c: readonly number[]) => Math.abs(data[j] - c[0]) < DRIFT && Math.abs(data[j + 1] - c[1]) < DRIFT && Math.abs(data[j + 2] - c[2]) < DRIFT;
    if (near(TILES.blue)) mark[i] = 1; else if (near(TILES.red)) mark[i] = 2;
  }
  const found: Tile[] = [];
  const stack: number[] = [];
  for (let i = 0; i < mark.length; i++) {
    const kind = mark[i];
    if (!kind) continue;
    let x0 = w, x1 = 0, y0 = h, y1 = 0, n = 0;
    stack.push(i); mark[i] = 0;
    while (stack.length) {
      const q = stack.pop()!;
      const x = q % w, y = (q - x) / w;
      n++;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      if (x > 0 && mark[q - 1] === kind) { mark[q - 1] = 0; stack.push(q - 1); }
      if (x < w - 1 && mark[q + 1] === kind) { mark[q + 1] = 0; stack.push(q + 1); }
      if (y > 0 && mark[q - w] === kind) { mark[q - w] = 0; stack.push(q - w); }
      if (y < h - 1 && mark[q + w] === kind) { mark[q + w] = 0; stack.push(q + w); }
    }
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
    if (bw < 14 || bw > 160 || Math.abs(bw - bh) > Math.max(2, bw * 0.12) || n < bw * bh * 0.3) continue;
    found.push({ x: x0, y: y0, w: bw, h: bh, side: kind === 1 ? "blue" : "red" });
  }
  // The largest group on one line, all of one size.
  let best: Tile[] = [];
  for (const a of found) {
    const line = found.filter((b) => Math.abs(b.y - a.y) <= Math.max(2, a.h * 0.08) && Math.abs(b.w - a.w) <= Math.max(2, a.w * 0.1));
    if (line.length > best.length) best = line;
  }
  return best.length >= 2 && best.length <= 6 ? best.sort((a, b) => a.x - b.x) : [];
}

/** Pixels on the side of a picture that stands for a head. */
export const GRID = 16;
/** A box of the picture, averaged into n × n colours. */
export function shrink(p: Picture, b: Box, n: number): Float32Array {
  const out = new Float32Array(n * n * 3);
  const PER = 3;
  for (let gy = 0; gy < n; gy++) for (let gx = 0; gx < n; gx++) for (let c = 0; c < 3; c++) {
    let s = 0;
    for (let sy = 0; sy < PER; sy++) for (let sx = 0; sx < PER; sx++) s += at(p, b.x + ((gx + (sx + 0.5) / PER) / n) * b.w - 0.5, b.y + ((gy + (sy + 0.5) / PER) / n) * b.h - 0.5, c);
    out[(gy * n + gx) * 3 + c] = s / (PER * PER);
  }
  return out;
}
/** A colour between the pixels. */
function at(p: Picture, x: number, y: number, c: number): number {
  const cx = Math.min(p.width - 1, Math.max(0, x)), cy = Math.min(p.height - 1, Math.max(0, y));
  const x0 = Math.floor(cx), y0 = Math.floor(cy), x1 = Math.min(p.width - 1, x0 + 1), y1 = Math.min(p.height - 1, y0 + 1);
  const v = (xx: number, yy: number) => p.data[(yy * p.width + xx) * 4 + c];
  const fx = cx - x0, fy = cy - y0;
  return (v(x0, y0) * (1 - fx) + v(x1, y0) * fx) * (1 - fy) + (v(x0, y1) * (1 - fx) + v(x1, y1) * fx) * fy;
}

/** A head of a class, GRID × GRID pixels of red, green, blue and opacity. */
export type Head = { cls: string; px: Uint8Array };
/** The class of a tile. `sure`: how much closer it is than the next class, 0 to 1. */
export function classOf(p: Picture, tile: Tile, heads: Head[]): { cls: string; off: number; sure: number } {
  return classOn(p, tile, TILES[tile.side], heads);
}
/** The same, on any plain colour. */
export function classOn(p: Picture, tile: Box, back: readonly number[], heads: Head[]): { cls: string; off: number; sure: number } {
  const seen = shrink(p, tile, GRID);
  const best = new Map<string, number>();
  for (const { cls, px } of heads) {
    let s = 0;
    for (let i = 0; i < GRID * GRID; i++) {
      const a = px[i * 4 + 3] / 255;
      for (let c = 0; c < 3; c++) s += Math.abs(seen[i * 3 + c] - (px[i * 4 + c] * a + back[c] * (1 - a)));
    }
    s /= GRID * GRID * 3;
    if (s < (best.get(cls) ?? Infinity)) best.set(cls, s);
  }
  const [first, second] = [...best].sort((a, b) => a[1] - b[1]);
  return { cls: first[0], off: first[1], sure: 1 - first[1] / Math.max(1e-6, second[1]) };
}

/** Width and height of the picture that stands for a figure. */
export const GW = 8, GH = 12;
export type Glyph = { px: number[]; /** Width over height. */ ratio: number; h: number; x: number; w: number; /** A part of its width, when two figures touch. */ part: (from: number, to: number) => Glyph | null };
/** What is written on one line of a box, cut into signs. Frames and rules, taller than the signs, are left out. */
export function glyphsOf(p: Picture, b: Box, tall: number): { signs: Glyph[]; gold: number } {
  const x0 = Math.max(0, Math.round(b.x)), y0 = Math.max(0, Math.round(b.y)), x1 = Math.min(p.width, Math.round(b.x + b.w)), y1 = Math.min(p.height, Math.round(b.y + b.h));
  const w = x1 - x0, h = y1 - y0;
  if (w < 3 || h < 3) return { signs: [], gold: 0 };
  const v = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const j = ((y + y0) * p.width + x + x0) * 4; v[y * w + x] = Math.max(p.data[j], p.data[j + 1], p.data[j + 2]); }
  const back = [...v].sort((a, c) => a - c)[Math.floor(v.length * 0.3)];
  // Whole shapes first: a frame or a rule goes away in one piece.
  const label = new Int32Array(w * h);
  const shapes: { x0: number; x1: number; y0: number; y1: number; max: number }[] = [{ x0: 0, x1: 0, y0: 0, y1: 0, max: 0 }];
  for (let i = 0; i < v.length; i++) {
    if (label[i] || v[i] < back + 34) continue;
    const s = { x0: w, x1: 0, y0: h, y1: 0, max: 0 };
    const id = shapes.push(s) - 1;
    const stack = [i]; label[i] = id;
    while (stack.length) {
      const q = stack.pop()!;
      const x = q % w, y = (q - x) / w;
      s.x0 = Math.min(s.x0, x); s.x1 = Math.max(s.x1, x); s.y0 = Math.min(s.y0, y); s.y1 = Math.max(s.y1, y); s.max = Math.max(s.max, v[q]);
      for (const r of [x > 0 ? q - 1 : -1, x < w - 1 ? q + 1 : -1, q - w, q + w]) if (r >= 0 && r < v.length && !label[r] && v[r] >= back + 34) { label[r] = id; stack.push(r); }
    }
  }
  const ok = shapes.map((s, i) => i > 0 && s.y1 - s.y0 + 1 <= tall);
  let max = 0;
  for (let i = 1; i < shapes.length; i++) if (ok[i]) max = Math.max(max, shapes[i].max);
  if (max < back + 40) return { signs: [], gold: 0 };
  const level = back + (max - back) * 0.42;
  const ink = (x: number, y: number) => ok[label[y * w + x]] && v[y * w + x] >= level;
  /** The sign between two columns. */
  const sign = (a: number, z: number): Glyph | null => {
    let top = h, low = -1;
    for (let q = a; q < z; q++) for (let y = 0; y < h; y++) if (ink(q, y)) { top = Math.min(top, y); low = Math.max(low, y); }
    if (low < 0) return null;
    const gw = z - a, gh = low - top + 1;
    const px: number[] = [];
    for (let gy = 0; gy < GH; gy++) for (let gx = 0; gx < GW; gx++) {
      const sx = x0 + a + ((gx + 0.5) / GW) * gw - 0.5, sy = y0 + top + ((gy + 0.5) / GH) * gh - 0.5;
      const m = Math.max(at(p, sx, sy, 0), at(p, sx, sy, 1), at(p, sx, sy, 2));
      px.push(Math.min(1, Math.max(0, (m - back) / (max - back))));
    }
    return { px, ratio: gw / gh, h: gh, x: x0 + a, w: gw, part: (from, to) => sign(a + from, a + to) };
  };
  const signs: Glyph[] = [];
  let red = 0, seen = 0;
  const col = (q: number) => { let any = false; for (let y = 0; y < h; y++) if (ink(q, y)) { any = true; const j = ((y + y0) * p.width + q + x0) * 4; red += p.data[j] - p.data[j + 2]; seen++; } return any; };
  for (let x = 0; x < w; x++) {
    const a = x;
    while (x < w && col(x)) x++;
    if (x > a) signs.push(sign(a, x)!);
  }
  return { signs, gold: seen ? red / seen : 0 };
}

/** The mean shape of a figure, as the game writes it (`b`: bold). */
export type Mark = { c: string; b?: boolean; ratio: number; px: number[] };
/** The figure a sign looks like, and how far it is from it. */
export function figureOf(g: Glyph, marks: Mark[]): { c: string; off: number } {
  let c = "", off = Infinity;
  for (const m of marks) {
    let s = 0;
    for (let i = 0; i < m.px.length; i++) s += (g.px[i] - m.px[i]) ** 2;
    const d = s / m.px.length + 0.35 * (g.ratio - m.ratio) ** 2;
    if (d < off) { off = d; c = m.c; }
  }
  return { c, off };
}
/** Further than this from every figure, a sign is something else. */
const FAR = 0.075;

/** The figures of a sign: several when they touch, cut where they look most like figures. */
function figuresIn(g: Glyph, marks: Mark[], most = 4): { text: string; off: number } {
  const one = figureOf(g, marks);
  let best = { text: one.c, off: one.off };
  if (g.ratio < 0.95 || most < 2) return best;
  for (let k = Math.ceil(g.h * 0.28); k <= Math.min(g.w - 2, Math.ceil(g.h * 0.95)); k++) {
    const a = g.part(0, k), z = g.part(k, g.w);
    if (!a || !z || a.h < g.h * 0.8) continue;
    const f = figureOf(a, marks);
    if (f.off > FAR || f.off >= best.off) continue;
    const r = figuresIn(z, marks, most - 1);
    const off = Math.max(f.off, r.off);
    if (off < best.off) best = { text: f.c + r.text, off };
  }
  return best;
}
/** The number the signs write, or null when one of them cannot be told. */
function numberIn(signs: Glyph[], marks: Mark[], s: number): number | null {
  const tall = signs.filter((g) => g.h > s * 0.19);
  // « --- »: nothing was done.
  if (!tall.length) return signs.length ? 0 : null;
  let out = "";
  for (const g of tall) { const f = figuresIn(g, marks); if (f.off > FAR) return null; out += f.text; }
  return out.length <= 7 ? Number(out) : null;
}

/** Length of the fight in seconds, and number of turns: « 14:07 • 7 », on the line above the heads, to the right. */
export function clockOf(p: Picture, tiles: Tile[], marks: Mark[], s = unitOf(tiles)): { secs: number | null; turns: number | null } {
  const from = tiles[tiles.length - 1].x + s * 1.5;
  return clockIn(p, { x: from, y: tiles[0].y - s * 1.62, w: p.width - from, h: s * 0.74 }, marks, s);
}
function clockIn(p: Picture, b: Box, marks: Mark[], s: number): { secs: number | null; turns: number | null } {
  const { signs } = glyphsOf(p, b, s * 0.6);
  for (let i = 0; i + 4 < signs.length; i++) {
    const near = signs.slice(i, i + 5);
    if (near.some((g, k) => k > 0 && g.x - near[k - 1].x - near[k - 1].w > s * 0.14)) continue;
    const two = near[2];
    if (two.ratio > 0.45 || two.h > s * 0.27 || two.w > s * 0.12) continue;
    const d = [near[0], near[1], near[3], near[4]].map((g) => figureOf(g, marks));
    if (d.some((f) => f.off > FAR)) continue;
    const [a, b, c, e] = d.map((f) => Number(f.c));
    let turns = "";
    // After the little diamond, until the next gap.
    const rest = signs.slice(i + 5);
    for (let k = 1; k < rest.length; k++) {
      if (k > 1 && rest[k].x - rest[k - 1].x - rest[k - 1].w > s * 0.14) break;
      const f = figureOf(rest[k], marks);
      if (f.off > FAR || rest[k].h < s * 0.19) break;
      turns += f.c;
    }
    return { secs: c < 6 ? (a * 10 + b) * 60 + c * 10 + e : null, turns: turns && Number(turns) > 0 && Number(turns) < 100 ? Number(turns) : null };
  }
  return { secs: null, turns: null };
}

/** The side of a tile, measured on the whole line: finer than one tile once the picture was resized. Columns are 97 pixels apart for tiles of 36. */
export function unitOf(tiles: Tile[]): number {
  const fine = (tiles[tiles.length - 1].x - tiles[0].x) / (tiles.length - 1) / (97 / 36);
  return Math.abs(fine / tiles[0].w - 1) < 0.08 ? fine : tiles[0].w;
}

/** Icons of the lines, from top to bottom: kills, damage dealt and taken, healing given and received, shields given and received, AP, MP. */
const ORDER = "koohhssam";
/** The icon of each main line, and where it is. The details under a line have none. */
export function iconsOf(p: Picture, tiles: Tile[], s = unitOf(tiles)): { y: number; kind: string }[] {
  const x0 = Math.round(tiles[0].x - s * 7.5), x1 = Math.round(tiles[0].x - s * 6.75);
  if (x0 < 0) return [];
  const out: { y: number; kind: string }[] = [];
  let run: number[][] = [], start = 0;
  const end = (y: number) => {
    if (y - start >= s * 0.16 && y - start <= s * 0.7 && run.length > s * s * 0.03) {
      const [r, g, b] = [0, 1, 2].map((c) => run.reduce((n, q) => n + q[c], 0) / run.length);
      const kind = Math.max(r, g, b) - Math.min(r, g, b) < 34 ? "k" : r > b + 90 && g > r * 0.5 ? "o" : r > b + 90 ? "h" : b > g + 30 && r > g + 15 ? "s" : b > r + 60 ? "a" : g > r + 40 ? "m" : "";
      if (kind) out.push({ y: (start + y) / 2, kind });
    }
    run = [];
  };
  for (let y = Math.round(tiles[0].y + s * 1.2); y <= p.height; y++) {
    const row: number[][] = [];
    if (y < p.height) for (let x = x0; x <= x1; x++) {
      const j = (y * p.width + x) * 4;
      const q = [p.data[j], p.data[j + 1], p.data[j + 2]];
      const hi = Math.max(...q);
      if (hi > 130 || hi - Math.min(...q) > 55) row.push(q);
    }
    if (row.length) { if (!run.length) start = y; run.push(...row); } else if (run.length) end(y);
  }
  return out;
}

export type Report = {
  /** Blue stands for the winners: only for a report made from the lists of winners and losers. On the statistics, the colours are only those of the two teams: the player was red in a fight they won and in two they lost. */
  told?: boolean;
  secs: number | null;
  turns: number | null;
  /** From left to right; `cls` is empty when the head cannot be told. */
  players: { cls: string; side: "blue" | "red"; me: boolean }[];
  /** What each player did, in the same order; null where a number cannot be read. Only the lines on the picture. */
  lines: Partial<Record<LineKey, (number | null)[]>>;
  /** Where the damage of each player comes from, when that line was open; null where it cannot be told for sure. */
  splits?: (Split | null)[];
};
/** The details under « Total damage dealt », 27 pixels apart for tiles of 36. They must add up to the total: a figure read wrong never goes through. */
function splitsOf(p: Picture, tiles: Tile[], s: number, y: number, totals: (number | null)[], marks: Mark[]): (Split | null)[] {
  return tiles.map((t, k) => {
    const n = SOURCES.map((_, i) => {
      const { signs } = glyphsOf(p, { x: t.x + s / 2 - s * 1.25, y: y + ((45 + 27 * i) / 36 - 0.34) * s, w: s * 2.5, h: s * 0.68 }, s * 0.45);
      // « --- » is so dim that it may not show at all.
      return signs.length ? numberIn(signs, marks, s) : 0;
    });
    if (!totals[k] || n.some((x) => x === null) || n.reduce<number>((a, x) => a + x!, 0) !== totals[k]) return null;
    return Object.fromEntries(SOURCES.map((c, i) => [c, n[i]])) as Split;
  });
}
/** Tiles smaller than this, in pixels: the figures are too small to be told for sure. The game shows them at 36. */
const SMALL = 26;
/** Everything the picture says; null when it is not that screen, « small » when it was shrunk too much to be read without mistakes. */
export function readReport(p: Picture, heads: Head[], marks: Mark[]): Report | "small" | null {
  const tiles = tilesOf(p);
  if (!tiles.length) return null;
  const s = unitOf(tiles);
  const seen = tiles.map((t) => classOf(p, t, heads));
  // Two heads at least must be those of classes: otherwise it is another picture with coloured squares.
  const good = seen.map((c) => c.off < 34 && c.sure > 0.1);
  if (good.filter(Boolean).length < 2) return null;
  // A column that was missed leaves a hole in the line.
  if (s < SMALL || tiles.some((t, k) => k > 0 && Math.abs(t.x - tiles[k - 1].x - (s * 97) / 36) > s * 0.3)) return "small";
  const icons = iconsOf(p, tiles, s);
  const gold = tiles.map(() => 0);
  const rows = icons.map(({ y }) => tiles.map((t, k) => {
    const g = glyphsOf(p, { x: t.x + s / 2 - s * 1.25, y: y - s * 0.4, w: s * 2.5, h: s * 0.8 }, s * 0.45);
    if (g.gold > 35) gold[k]++;
    return numberIn(g.signs, marks, s);
  }));
  const mine = gold.indexOf(Math.max(...gold));
  const lines: Report["lines"] = {};
  const kinds = icons.map((i) => i.kind).join("");
  const places = [...ORDER].map((_, i) => i).filter((i) => kinds.length && ORDER.startsWith(kinds, i));
  // A picture scrolled down may start anywhere: the lines are named only when one reading is possible.
  if (places.length === 1) rows.forEach((r, i) => { const line = LINE_KEYS[places[0] + i - 1]; if (line) lines[line] = r; });
  // The line is open when the next one is far below, or off the picture.
  const at = icons.findIndex((_, i) => places.length === 1 && LINE_KEYS[places[0] + i - 1] === "dealt");
  const open = at >= 0 && (!icons[at + 1] || icons[at + 1].y - icons[at].y > s * 5);
  const splits = open ? splitsOf(p, tiles, s, icons[at].y, rows[at], marks) : [];
  return {
    ...(splits.some(Boolean) ? { splits } : {}),
    ...clockOf(p, tiles, marks, s),
    players: tiles.map((t, k) => ({ cls: good[k] ? seen[k].cls : "", side: t.side, me: gold[k] > 0 && k === mine })),
    lines,
  };
}

const BAR = [60, 54, 48] as const;
/** The bars of the « Summary » tab, one per player, from top to bottom: wide, all alike, one above the other. */
export function barsOf(p: Picture): Box[] {
  const { data, width: w, height: h } = p;
  const is = (x: number, y: number) => { const j = (y * w + x) * 4; return Math.abs(data[j] - BAR[0]) < 8 && Math.abs(data[j + 1] - BAR[1]) < 7 && Math.abs(data[j + 2] - BAR[2]) < 7 && data[j] - data[j + 2] > 6; };
  let best: Box[] = [];
  for (let x = 1; x < w / 3; x++) {
    const runs: Box[] = [];
    for (let y = 0, from = -1; y <= h; y++) {
      const on = y < h && is(x, y);
      if (on && from < 0) from = y;
      if (on || from < 0) continue;
      const tall = y - from, top = from;
      from = -1;
      if (tall < 30 || tall > 200) continue;
      // Near its foot the bar is plain, from one end to the other.
      const line = y - 1 - Math.round(tall * 0.06);
      let end = x, miss = 0;
      for (let k = x; k < w && miss < tall * 0.3; k++) if (is(k, line)) { end = k; miss = 0; } else miss++;
      if (end - x > tall * 17 && end - x < tall * 24) runs.push({ x, y: top, w: end - x + 1, h: tall });
    }
    const alike = runs.filter((r) => Math.abs(r.h - runs[0].h) <= Math.max(2, r.h * 0.06));
    // A corner or a soft edge hides some of them: the column that shows the most, and the first of those.
    if (alike.length >= 2 && alike.length === runs.length && runs.length > best.length) best = runs;
  }
  return best;
}

/** What the « Summary » tab says: who won, who lost, and how long it took. It does not say which one is the player. */
export type Summary = { secs: number | null; turns: number | null; winners: string[]; losers: string[] };
/** The « Summary » tab, for the fights the game leaves without statistics. Null when it is not that screen, « small » when it was shrunk too much. */
export function readSummary(p: Picture, heads: Head[], marks: Mark[]): Summary | "small" | null {
  const bars = barsOf(p);
  if (bars.length < 2 || bars.length > 6) return null;
  // Everything is measured on the width of a bar: 1057 pixels in the game.
  const u = bars[0].w / 1057;
  const middle = (b: Box) => b.y + b.h / 2;
  // Two bars of one side are 61 pixels apart. The widest gap parts the winners, on top, from the losers.
  const gaps = bars.slice(1).map((b, k) => middle(b) - middle(bars[k]));
  const cut = gaps.findIndex((g) => g > 100 * u) + 1;
  if (!cut || gaps.some((g, k) => k !== cut - 1 && Math.abs(g - 61 * u) > 6 * u) || cut > 3 || bars.length - cut > 3) return null;
  const size = 40 * u;
  const seen = bars.map((b) => {
    let best = { cls: "", off: Infinity, sure: 0 };
    for (const dx of [-1, 0, 1]) for (const dy of [-1, 0, 1]) {
      const c = classOn(p, { x: b.x + 16 * u + dx, y: middle(b) - size / 2 + dy, w: size, h: size }, BAR, heads);
      if (c.off < best.off) best = c;
    }
    return best.off < 16 && best.sure > 0.3 ? best.cls : "";
  });
  if (seen.filter(Boolean).length < 2) return null;
  if (36 * u < SMALL) return "small";
  const right = bars[0].x + bars[0].w * 0.8;
  const clock = clockIn(p, { x: right, y: middle(bars[0]) - 160 * u, w: p.width - right, h: 27 * u }, marks, 36 * u);
  return { ...clock, winners: seen.slice(0, cut), losers: seen.slice(cut) };
}
