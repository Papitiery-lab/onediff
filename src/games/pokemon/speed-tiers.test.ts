import { describe, expect, it } from "vitest";
import { SPECIES, statValue } from "./dex";
import { speedTiers } from "./speed-tiers";

describe("speedTiers", () => {
  it("lists Speed at 0 points, 32 points and 32 points with a Speed nature, fastest first", () => {
    const [slow, fast] = [...SPECIES.filter((s) => !s.mega)].sort((a, b) => a.stats[5] - b.stats[5]).filter((_, i, all) => i === 0 || i === all.length - 1);
    const rows = speedTiers([{ id: slow.id, usage: 10 }, { id: fast.id, usage: 5 }, { id: "nope", usage: 1 }]);
    expect(rows.map((r) => r.species.id)).toEqual([fast.id, slow.id]);
    expect(rows[0].plus).toBe(statValue("spe", fast.stats[5], 32, 1));
    expect(rows[0].max).toBeLessThan(rows[0].plus);
    expect(rows[0].none).toBeLessThan(rows[0].max);
    expect(rows[0].scarf).toBe(Math.floor(rows[0].plus * 1.5));
  });
});
