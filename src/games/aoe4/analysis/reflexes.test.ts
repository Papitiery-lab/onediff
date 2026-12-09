import { describe, expect, it } from "vitest";
import type { GameSummary } from "@/games/aoe4/aoe4world/types";
import { guardedDefenseReadings, reflexReadings } from "./reflexes";

type Item = { type: string; icon: string; finished: number[]; constructed?: number[]; destroyed?: number[] };
const item = (type: string, key: string, finished: number[], destroyed: number[] = []) => ({ type, icon: `icons/races/x/${key}`, finished, constructed: [], destroyed });
const player = (profileId: number, team: number, buildOrder: Item[], extra: object = {}) => ({
  profileId,
  team,
  name: `p${profileId}`,
  civilization: "english",
  result: "win",
  buildOrder,
  actions: { feudalAge: [240] },
  ...extra,
});
const game = (...players: ReturnType<typeof player>[]) => ({ gameId: 1, duration: 1800, players }) as unknown as GameSummary;
const villagers = (deaths: number[]) => item("Unit", "villager", Array.from({ length: 30 }, (_, i) => 20 + i * 20), deaths);

describe("reflexes (Martin, 09/12)", () => {
  const knights = item("Unit", "knight", [400, 420, 440, 460]);
  it("asks for spearmen when heavy cavalry in Feudal Age kills villagers", () => {
    const r = reflexReadings(game(player(1, 1, [villagers([470, 480, 490])]), player(2, 2, [knights])), 1);
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ key: "cav-answer", good: false, tone: "bad", villagersLost: 3 });
  });
  it("counts spearmen in the next 2 minutes as the right answer", () => {
    const r = reflexReadings(game(player(1, 1, [villagers([]), item("Unit", "spearman", [470, 480, 490])]), player(2, 2, [knights])), 1);
    expect(r[0]).toMatchObject({ key: "cav-answer", good: true });
  });
  it("says nothing when no answer cost nothing", () => {
    expect(reflexReadings(game(player(1, 1, [villagers([])]), player(2, 2, [knights])), 1)).toEqual([]);
  });

  const towers = item("Building", "outpost", [300, 330]);
  it("reads a tower rush in 1v1 and blames a tower answered by a tower", () => {
    const r = reflexReadings(game(player(1, 1, [villagers([320, 340, 360]), item("Building", "outpost", [350])]), player(2, 2, [towers])), 1);
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ key: "tower-rush", good: false });
  });
  it("praises new gold and archers without a tower", () => {
    const me = player(1, 1, [villagers([320, 340, 360]), item("Building", "mining_camp", [380]), item("Unit", "archer", [400, 420, 440])]);
    const r = reflexReadings(game(me, player(2, 2, [towers])), 1);
    expect(r[0]).toMatchObject({ key: "tower-rush", good: true });
  });
  it("does not read a tower rush in team games (no positions: towers there are mostly defensive)", () => {
    const r = reflexReadings(game(player(1, 1, [villagers([320, 340, 360])]), player(3, 1, []), player(2, 2, [towers]), player(4, 2, [])), 1);
    expect(r.filter((x) => x.key === "tower-rush")).toEqual([]);
  });
  it("drops « the defenses paid » during a tower rush", () => {
    const paid = { key: "defenses-paid", tone: "good", title: "", detail: "" } as never;
    const rush = { key: "tower-rush", tone: "bad", good: false } as never;
    expect(guardedDefenseReadings([paid], [rush])).toEqual([rush]);
    expect(guardedDefenseReadings([paid], [])).toEqual([paid]);
  });
});
