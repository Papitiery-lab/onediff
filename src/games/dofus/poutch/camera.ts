/**
 * What the screen shows of the arena. A view is the point of the arena at the centre of the free part of the screen (between the bars),
 * and how large the arena is drawn. Points of the screen are counted from that same centre.
 */
export type Box = { l: number; t: number; r: number; b: number };
export type View = { x: number; y: number; k: number };
type Size = { w: number; h: number };
type Point = { x: number; y: number };

export const MAX_ZOOM = 1.7;
/** Close enough for a cell to be tapped with a finger. */
const CLOSE = 1;
/** How far it steps back to keep both fighters in sight: a second tap confirms, so a smaller cell is still safe. */
const FARTHEST = 0.62;

const wholeK = (free: Size, box: Box) => Math.min(MAX_ZOOM, free.w / (box.r - box.l), free.h / (box.b - box.t));

/** Never slides past the edge of the arena; what is smaller than the screen is centred. */
export function clampView({ x, y, k }: View, free: Size, box: Box): View {
  const hold = (v: number, lo: number, hi: number, half: number) => (hi - lo <= 2 * half ? (lo + hi) / 2 : Math.min(hi - half, Math.max(lo + half, v)));
  return { x: hold(x, box.l, box.r, free.w / 2 / k), y: hold(y, box.t, box.b, free.h / 2 / k), k };
}

export const wholeView = (free: Size, box: Box): View => ({ x: (box.l + box.r) / 2, y: (box.t + box.b) / 2, k: wholeK(free, box) });

/** Close to who plays, with the other in sight when both fit. */
export function closeView(free: Size, box: Box, who: Point, other: Point): View {
  const whole = wholeView(free, box);
  if (whole.k >= CLOSE) return whole;
  const both = Math.min(CLOSE, (free.w * 0.8) / Math.abs(who.x - other.x), (free.h * 0.7) / Math.abs(who.y - other.y));
  if (both < FARTHEST) return clampView({ ...who, k: CLOSE }, free, box);
  return clampView({ x: (who.x + other.x) / 2, y: (who.y + other.y) / 2, k: Math.max(both, whole.k) }, free, box);
}

/** Everyone in sight, as close as that allows. */
export function groupView(free: Size, box: Box, all: Point[]): View {
  const whole = wholeView(free, box);
  if (whole.k >= CLOSE || !all.length) return whole;
  const [xs, ys] = [all.map((p) => p.x), all.map((p) => p.y)];
  const [l, r, t, b] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const k = Math.max(whole.k, Math.min(CLOSE, (free.w * 0.8) / (r - l), (free.h * 0.7) / (b - t)));
  return clampView({ x: (l + r) / 2, y: (t + b) / 2, k }, free, box);
}

export const worldAt = (v: View, p: Point): Point => ({ x: v.x + p.x / v.k, y: v.y + p.y / v.k });

/** Where to write a label meant for `p` so that it stays whole on the screen. `w`, `up`, `down`: its size in pixels, around that point. */
export function keepIn(v: View, free: Size, p: Point, label: { w: number; up: number; down: number }, gap = 8): Point {
  const hold = (n: number, lo: number, hi: number) => (lo > hi ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, n)));
  const side = free.w / 2 - gap - label.w / 2;
  return {
    x: v.x + hold((p.x - v.x) * v.k, -side, side) / v.k,
    y: v.y + hold((p.y - v.y) * v.k, -free.h / 2 + gap + label.up, free.h / 2 - gap - label.down) / v.k,
  };
}

/** Zooms around a point of the screen, which keeps showing the same place unless the edge is reached. */
export function zoomAt(v: View, free: Size, box: Box, by: number, p: Point): View {
  const k = Math.min(MAX_ZOOM, Math.max(wholeK(free, box), v.k * by));
  const held = worldAt(v, p);
  return clampView({ x: held.x - p.x / k, y: held.y - p.y / k, k }, free, box);
}
