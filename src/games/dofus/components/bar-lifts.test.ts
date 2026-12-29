import { expect, it } from "vitest";
import { barLifts, type Over } from "./bar-lifts";

const bar = (n: number, x: number, y: number, h = 6): Over => ({ n, x, y, w: 34, h });

it("leaves alone those that do not touch", () => expect([...barLifts([bar(0, 0, 0), bar(1, 40, 0), bar(2, 0, 20)]).values()]).toEqual([0, 0, 0]));
it("raises those behind until nothing is covered, however tight the group", () => {
  const list = [bar(0, 0, 0), bar(1, 10, -3), bar(2, 20, -5, 20), bar(3, -10, -8)];
  const lifts = barLifts(list);
  expect(lifts.get(0)).toBe(0);
  const now = list.map((o) => ({ ...o, y: o.y - lifts.get(o.n)! }));
  for (const a of now) for (const b of now) if (a.n < b.n && Math.abs(a.x - b.x) < 34) expect(a.y >= b.y + b.h || b.y >= a.y + a.h).toBe(true);
});
