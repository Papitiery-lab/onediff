import { PGlite } from "@electric-sql/pglite";
import { describe, expect, it } from "vitest";
import type { Db } from "@/core/db";
import { rankHistory, rankScore, recordRanks, summarize } from "./history";

const entry = (tier: string, rank: string, lp: number) => ({ queueType: "RANKED_SOLO_5x5", tier, rank, leaguePoints: lp, wins: 10, losses: 9 });

describe("rank history", () => {
  it("keeps one line per day and finds the best rank", async () => {
    const pg = new PGlite();
    const db: Db = { query: async (text, params) => (await pg.query(text, params)).rows as never };
    await recordRanks(db, "lol", "p1", [entry("GOLD", "II", 10)]);
    await recordRanks(db, "lol", "p1", [entry("GOLD", "II", 50)]);
    const rows = await rankHistory(db, "lol", "p1");
    expect(rows).toHaveLength(1);
    expect(rows[0].lp).toBe(50);
    expect(summarize(rows, "RANKED_SOLO_5x5").peak?.tier).toBe("GOLD");
    expect(await rankHistory(db, "tft", "p1")).toHaveLength(0);
  });
  it("orders ranks", () => {
    expect(rankScore({ tier: "GOLD", division: "I", lp: 0 })).toBeGreaterThan(rankScore({ tier: "GOLD", division: "II", lp: 99 }));
    expect(rankScore({ tier: "DIAMOND", division: "IV", lp: 0 })).toBeGreaterThan(rankScore({ tier: "PLATINUM", division: "I", lp: 99 }));
    expect(rankScore({ tier: "MASTER", division: "I", lp: 100 })).toBeGreaterThan(rankScore({ tier: "DIAMOND", division: "I", lp: 99 }));
  });
});
