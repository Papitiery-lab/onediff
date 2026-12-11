import { describe, expect, it } from "vitest";
import { countBuilds } from "./builds";
import type { TierMatch } from "./stats";

const pl = (o: Record<string, unknown>) => ({ championId: 1, teamPosition: "TOP", win: true, teamId: 100, summoner1Id: 4, summoner2Id: 14, item0: 3078, item1: 3047, item2: 0, perks: { styles: [{ selections: [{ perk: 8010 }] }, { style: 8300, selections: [] }] }, ...o });
const roles = ["TOP", "JUNGLE", "MIDDLE", "BOTTOM", "UTILITY"];
const m = (): TierMatch =>
  ({
    metadata: { matchId: "EUW1_1" },
    info: {
      queueId: 420, gameVersion: "16.23.1", gameDuration: 1800,
      participants: [
        ...roles.map((r, i) => pl({ championId: i + 1, teamPosition: r })),
        ...roles.map((r, i) => pl({ championId: 10 + i, teamPosition: r, teamId: 200, win: false })),
      ],
    },
  }) as unknown as TierMatch;

describe("countBuilds", () => {
  it("counts runes, items, spells and the lane opponent per champion and role", () => {
    const rows = countBuilds([m()], "16.23");
    const top = rows.filter((r) => r.championId === 1 && r.role === "TOP");
    expect(top.find((r) => r.kind === "keystone")).toMatchObject({ key: "8010", games: 1, wins: 1 });
    expect(top.filter((r) => r.kind === "item").map((r) => r.key).sort()).toEqual(["3047", "3078"]);
    expect(top.find((r) => r.kind === "spells")?.key).toBe("14-4".split("-").map(Number).sort((a, b) => a - b).join("-"));
    expect(top.find((r) => r.kind === "vs")).toMatchObject({ key: "10", wins: 1 });
    expect(rows.find((r) => r.championId === 10 && r.kind === "vs")).toMatchObject({ key: "1", wins: 0 });
  });
  it("ignores games of another patch", () => {
    expect(countBuilds([m()], "16.22")).toEqual([]);
  });
});
