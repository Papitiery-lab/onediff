import { describe, expect, it, vi } from "vitest";
import type { Act } from "./brain";
import { firstAnswer } from "./ask";

const act: Act[] = [{ who: 0, walk: { x: 1, y: 1 } }];
const never = () => new Promise<Act[]>(() => {});
const broken = async (): Promise<Act[]> => { throw new Error("file gone"); };

describe("the answer of the computer", () => {
  it("takes the first way that answers, and does not try the next", async () => {
    const next = vi.fn(async () => []);
    expect(await firstAnswer([{ ask: async () => act, wait: 50 }, { ask: next, wait: 50 }])).toEqual({ acts: act, way: 0 });
    expect(next).not.toHaveBeenCalled();
  });
  it("goes to the next way when one fails, or never answers", async () => {
    for (const bad of [broken, never, () => { throw new Error("no worker here"); }]) expect(await firstAnswer([{ ask: bad, wait: 20 }, { ask: async () => act, wait: 50 }])).toEqual({ acts: act, way: 1 });
  });
  it("passes the turn when nothing answers: a fight never stays stuck", async () => {
    expect(await firstAnswer([{ ask: never, wait: 20 }, { ask: broken, wait: 20 }])).toEqual({ acts: [], way: -1 });
  });
});
