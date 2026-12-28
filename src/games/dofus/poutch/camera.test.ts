import { describe, expect, it } from "vitest";
import { clampView, closeView, groupView, keepIn, MAX_ZOOM, wholeView, worldAt, zoomAt, type Box } from "./camera";

const box: Box = { l: 0, t: 0, r: 600, b: 400 };
const wide = { w: 1200, h: 500 };
const phone = { w: 390, h: 350 };

describe("the view on the arena", () => {
  it("shows the whole arena, centred", () => {
    expect(wholeView(wide, box)).toEqual({ x: 300, y: 200, k: 1.25 });
    expect(wholeView(phone, box).k).toBeCloseTo(0.65);
  });
  it("never blows a small arena up past the limit", () => {
    expect(wholeView({ w: 4000, h: 3000 }, box).k).toBe(MAX_ZOOM);
  });
  it("comes close on a phone, with both fighters in sight when they fit", () => {
    const v = closeView(phone, box, { x: 200, y: 200 }, { x: 320, y: 210 });
    expect(v.k).toBe(1);
    expect(v.x).toBe(260);
  });
  it("steps back a little to keep both in sight", () => {
    const v = closeView(phone, { ...box, r: 900 }, { x: 200, y: 200 }, { x: 590, y: 200 });
    expect(v.k).toBeCloseTo(0.8);
    expect(v.x).toBeCloseTo(395);
  });
  it("follows who plays, close, when the two are too far apart", () => {
    const v = closeView(phone, { ...box, r: 1200 }, { x: 200, y: 200 }, { x: 1000, y: 200 });
    expect(v).toMatchObject({ x: 200, k: 1 });
  });
  it("keeps a whole team fight in sight, as close as it can", () => {
    const far = { ...box, r: 900 };
    const seen = (v: { x: number; k: number }, x: number) => Math.abs(x - v.x) * v.k <= phone.w / 2;
    const v = groupView(phone, far, [{ x: 200, y: 200 }, { x: 590, y: 200 }, { x: 400, y: 240 }]);
    expect(v.k).toBeCloseTo(0.8);
    expect([200, 590].every((x) => seen(v, x))).toBe(true);
    expect(groupView(phone, far, [{ x: 0, y: 0 }, { x: 900, y: 400 }])).toEqual(wholeView(phone, far));
    expect(groupView(phone, far, [{ x: 300, y: 200 }]).k).toBe(1);
  });
  it("is the whole arena when that is already close enough", () => {
    expect(closeView(wide, box, { x: 10, y: 10 }, { x: 20, y: 20 })).toEqual(wholeView(wide, box));
  });
  it("does not slide past the edge, and centres what is smaller than the screen", () => {
    expect(clampView({ x: -500, y: 0, k: 1 }, phone, box)).toEqual({ x: 195, y: 175, k: 1 });
    expect(clampView({ x: 0, y: 0, k: 1 }, wide, box)).toEqual({ x: 300, y: 200, k: 1 });
  });
  it("zooms around the fingers: what is under them stays there", () => {
    const from = { x: 300, y: 200, k: 1 };
    const at = { x: 50, y: 20 };
    const to = zoomAt(from, phone, box, 1.3, at);
    expect(to.k).toBeCloseTo(1.3);
    expect(worldAt(to, at).x).toBeCloseTo(worldAt(from, at).x);
    expect(worldAt(to, at).y).toBeCloseTo(worldAt(from, at).y);
  });
  it("zooms out no further than the whole arena", () => {
    expect(zoomAt({ x: 300, y: 200, k: 1 }, phone, box, 0.01, { x: 0, y: 0 }).k).toBeCloseTo(0.65);
  });
});

describe("a label near the edge", () => {
  const v = { x: 100, y: 100, k: 2 };
  const free = { w: 360, h: 400 };
  const label = { w: 120, up: 20, down: 10 };
  it("stays where it is when it fits", () => expect(keepIn(v, free, { x: 110, y: 90 }, label)).toEqual({ x: 110, y: 90 }));
  it("slides inside, 8 px away from the edge", () => {
    // Half of the screen is 180 px: the middle of the label stops at 180 - 8 - 60 = 112 px, so 56 of the arena.
    expect(keepIn(v, free, { x: 300, y: 100 }, label)).toEqual({ x: 156, y: 100 });
    expect(keepIn(v, free, { x: 0, y: 100 }, label)).toEqual({ x: 44, y: 100 });
    expect(keepIn(v, free, { x: 100, y: -200 }, label)).toEqual({ x: 100, y: 14 });
    expect(keepIn(v, free, { x: 100, y: 900 }, label)).toEqual({ x: 100, y: 191 });
  });
  it("is centred when it is wider than the screen", () => expect(keepIn(v, free, { x: 300, y: 100 }, { ...label, w: 500 }).x).toBe(100));
});
