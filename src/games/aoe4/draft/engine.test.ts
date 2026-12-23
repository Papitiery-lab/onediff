import { describe, expect, it } from "vitest";
import { apply, availableBans, availablePicks, createDraft, join, lineup, phase, pickTurn, tick, viewFor, type DraftState, type Side } from "./engine";

const MAPS = ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j", "k", "l", "m", "n"];
const CIVS = Array.from({ length: 22 }, (_, i) => `civ${i}`);
const r0 = () => 0;

function playSteps(s: DraftState, now = 0): DraftState {
  let cur = s;
  for (let p = phase(cur); p.kind === "step"; p = phase(cur)) {
    const side = p.step.side;
    const value = p.step.kind === "civBan" ? cur.civPool.find((c) => !cur.civBans[0].includes(c) && !cur.civBans[1].includes(c))! : cur.mapPool.find((m) => !cur.mapBans[0].includes(m) && !cur.mapBans[1].includes(m) && !cur.maps.includes(m))!;
    cur = apply(cur, side, p.step.kind === "civBan" ? { type: "civBan", value } : { type: "map", value }, now, r0);
  }
  return cur;
}

/** Plays a game's picks in turn order: each side takes its next civilization when its turn comes. */
function picks(s: DraftState, a: string[], b: string[]): DraftState {
  const queue: [string[], string[]] = [[...a], [...b]];
  let cur = s;
  for (let p = phase(cur); p.kind === "pick2"; p = phase(cur)) cur = apply(cur, p.turn, { type: "pick", value: queue[p.turn].shift()! }, 0);
  return cur;
}

describe("draft engine", () => {
  it("lays out a BO9: 2 map bans each, 8 picks in turn, a decider, 2 civ bans each", () => {
    const s = createDraft({ format: 9, timer: 30, mapPool: MAPS, civPool: CIVS });
    expect(s.steps.filter((x) => x.kind === "mapBan")).toHaveLength(4);
    expect(s.steps.filter((x) => x.kind === "mapPick")).toHaveLength(8);
    expect(s.steps.filter((x) => x.kind === "civBan")).toHaveLength(4);
    const done = playSteps(join(s, 0));
    expect(done.games).toHaveLength(9);
    expect(new Set(done.maps).size).toBe(9);
    expect(done.log.at(-1)?.kind).toBe("civBan");
    expect(done.log.findIndex((l) => l.kind === "decider")).toBe(12);
    expect(done.log.some((l) => l.kind === "decider")).toBe(true);
  });

  it("refuses a move out of turn or an unavailable map", () => {
    const s = join(createDraft({ format: 3, timer: 0, mapPool: MAPS, civPool: CIVS }), 0);
    expect(() => apply(s, 1, { type: "map", value: "a" }, 0)).toThrow();
    const s2 = apply(s, 0, { type: "map", value: "a" }, 0);
    expect(() => apply(s2, 1, { type: "map", value: "a" }, 0)).toThrow();
  });

  it("picks in turn and in the open, never the civ the other took, then plays the civ left after the snipe", () => {
    let s = playSteps(join(createDraft({ format: 3, timer: 0, mapPool: MAPS, civPool: CIVS, civBans: 0 }), 0));
    expect(phase(s)).toEqual({ kind: "pick2", game: 0, turn: 0 });
    // Not the guest's turn yet.
    expect(() => apply(s, 1, { type: "pick", value: "civ12" }, 0)).toThrow("turn");
    s = apply(s, 0, { type: "pick", value: "civ10" }, 0);
    // Everyone sees it at once, and the other side can no longer take it.
    expect(viewFor(s, 1).games[0].picks[0]).toEqual(["civ10"]);
    expect(viewFor(s, null).games[0].picks[0]).toEqual(["civ10"]);
    expect(pickTurn(s, 0)).toBe(1);
    expect(() => apply(s, 1, { type: "pick", value: "civ10" }, 0)).toThrow("pick");
    // The host aims at a civ at the same moment: it is the guest's turn, the host is refused whatever the civ.
    expect(() => apply(s, 0, { type: "pick", value: "civ12" }, 0)).toThrow("turn");
    // Snake order: host, guest, guest, host.
    s = apply(s, 1, { type: "pick", value: "civ12" }, 0);
    expect(pickTurn(s, 0)).toBe(1);
    s = apply(s, 1, { type: "pick", value: "civ13" }, 0);
    expect(pickTurn(s, 0)).toBe(0);
    expect(() => apply(s, 0, { type: "pick", value: "civ10" }, 0)).toThrow("pick");
    expect(() => apply(s, 0, { type: "pick", value: "civ13" }, 0)).toThrow("pick");
    s = apply(s, 0, { type: "pick", value: "civ11" }, 0);
    expect(phase(s).kind).toBe("snipe");
    s = apply(s, 0, { type: "snipe", value: "civ12" }, 0);
    expect(viewFor(s, 1).games[0].snipes[0]).toBe("hidden");
    s = apply(s, 1, { type: "snipe", value: "civ11" }, 0);
    expect(s.games[0].civs).toEqual(["civ10", "civ13"]);
  });

  it("makes a ban a player's own: it takes the civ from the opponent only", () => {
    let s = join(createDraft({ format: 1, timer: 0, mapPool: MAPS.slice(0, 1), civPool: CIVS, civBans: 2 }), 0);
    s = apply(s, 0, { type: "civBan", value: "civ0" }, 0);
    // The guest may ban the same civilization, and the host cannot ban it twice.
    s = apply(s, 1, { type: "civBan", value: "civ0" }, 0);
    expect(availableBans(s, 0)).not.toContain("civ0");
    expect(() => apply(s, 0, { type: "civBan", value: "civ0" }, 0)).toThrow("civ");
    s = apply(s, 0, { type: "civBan", value: "civ1" }, 0);
    s = apply(s, 1, { type: "civBan", value: "civ2" }, 0);
    expect(s.civBans).toEqual([["civ0", "civ1"], ["civ0", "civ2"]]);
    // The host banned civ1: the guest cannot pick it, the host still can. And the other way round for civ2.
    expect(availablePicks(s, 0)).toContain("civ1");
    expect(availablePicks(s, 1)).not.toContain("civ1");
    expect(availablePicks(s, 1)).toContain("civ2");
    expect(availablePicks(s, 0)).not.toContain("civ2");
    expect(() => apply(s, 0, { type: "pick", value: "civ2" }, 0)).toThrow("pick");
    s = apply(s, 0, { type: "pick", value: "civ1" }, 0);
    expect(() => apply(s, 1, { type: "pick", value: "civ1" }, 0)).toThrow("pick");
    expect(apply(s, 1, { type: "pick", value: "civ2" }, 0).games[0].picks[1]).toEqual(["civ2"]);
  });

  it("counts a game when both report the same winner, and ends a BO3 at 2 wins", () => {
    let s = playSteps(join(createDraft({ format: 3, timer: 0, mapPool: MAPS, civPool: CIVS }), 0));
    const game = (st: DraftState, winner: Side) => {
      st = picks(st, ["civ14", "civ15"], ["civ16", "civ17"]);
      st = apply(st, 0, { type: "snipe", value: "civ16" }, 0);
      st = apply(st, 1, { type: "snipe", value: "civ14" }, 0);
      st = apply(st, 0, { type: "report", winner }, 0);
      return apply(st, 1, { type: "report", winner }, 0);
    };
    s = game(s, 0);
    expect(s.games[0].winner).toBe(0);
    // Game 2 is opened by the guest. A civ a player already played is refused to that player, won or lost…
    expect(phase(s)).toEqual({ kind: "pick2", game: 1, turn: 1 });
    expect(() => apply(s, 1, { type: "pick", value: "civ17" }, 0)).toThrow("pick");
    // …but the opponent may take it: the guest picks civ15, which the host played.
    s = apply(s, 1, { type: "pick", value: "civ15" }, 0);
    expect(() => apply(s, 0, { type: "pick", value: "civ15" }, 0)).toThrow("pick");
    // civ14 was sniped, never played: the host may pick it again.
    s = picks(s, ["civ14", "civ19"], ["civ20"]);
    s = apply(s, 0, { type: "snipe", value: "civ15" }, 0);
    s = apply(s, 1, { type: "snipe", value: "civ19" }, 0);
    expect(s.games[1].civs).toEqual(["civ14", "civ20"]);
    // Disagreement: nothing counted.
    s = apply(s, 0, { type: "report", winner: 0 }, 0);
    s = apply(s, 1, { type: "report", winner: 1 }, 0);
    expect(s.games[1].winner).toBeNull();
    s = apply(s, 1, { type: "report", winner: 0 }, 0);
    expect(phase(s)).toEqual({ kind: "done", winner: 0 });
  });

  it.each([3, 5, 9] as const)("never lets a player pick again a civ they played, over a whole BO%s that goes the distance", (format) => {
    let s = playSteps(join(createDraft({ format, timer: 0, mapPool: MAPS, civPool: CIVS, civBans: 4 }), 0));
    const playedBy: [string[], string[]] = [[], []];
    for (let g = 0; g < format; g++) {
      // Each side always takes the first civilizations the server offers it.
      for (let p = phase(s); p.kind === "pick2"; p = phase(s)) {
        for (const c of playedBy[p.turn]) expect(() => apply(s, p.turn, { type: "pick", value: c }, 0)).toThrow("pick");
        const free = availablePicks(s, p.turn, p.game);
        // The largest number of bans and a full series still leave a real choice.
        expect(free.length).toBeGreaterThanOrEqual(5);
        s = apply(s, p.turn, { type: "pick", value: free[0] }, 0);
      }
      s = apply(s, 0, { type: "snipe", value: s.games[g].picks[1]![0] }, 0);
      s = apply(s, 1, { type: "snipe", value: s.games[g].picks[0]![0] }, 0);
      for (const side of [0, 1] as Side[]) playedBy[side].push(...lineup(s.games[g], side));
      // Wins alternate so the series lasts every game.
      const winner = (g % 2) as Side;
      s = apply(apply(s, 0, { type: "report", winner }, 0), 1, { type: "report", winner }, 0);
    }
    expect(phase(s).kind).toBe("done");
    for (const side of [0, 1] as Side[]) {
      expect(new Set(playedBy[side]).size).toBe(format);
      // Nothing played was banned against that player.
      expect(playedBy[side].some((c) => s.civBans[side === 0 ? 1 : 0].includes(c))).toBe(false);
    }
  });

  it("plays a random choice when the timer runs out, step after step", () => {
    const s = join(createDraft({ format: 1, timer: 10, mapPool: MAPS.slice(0, 5), civPool: CIVS }), 1000);
    const later = tick(s, 1000 + 10_000 * 60, r0);
    expect(phase(later).kind).toBe("report");
    expect(later.log.every((l) => l.auto || l.kind === "decider")).toBe(true);
    expect(later.games[0].civs).not.toBeNull();
  });

  it("fits small pools: no map bans when the pool equals the format", () => {
    const s = createDraft({ format: 5, timer: 0, mapPool: MAPS.slice(0, 5), civPool: CIVS });
    expect(s.steps.filter((x) => x.kind === "mapBan")).toHaveLength(0);
    expect(() => createDraft({ format: 7, timer: 0, mapPool: MAPS.slice(0, 5), civPool: CIVS })).toThrow();
  });

  it("drafts 3v3: 4 civs per team in turn, one sniped, the team plays the other 3", () => {
    let s = playSteps(join(createDraft({ format: 3, timer: 0, mapPool: MAPS, civPool: CIVS, teamSize: 3 }), 0));
    s = picks(s, ["civ10", "civ11", "civ12", "civ13"], ["civ14", "civ15", "civ16", "civ17"]);
    expect(viewFor(s, 1).games[0].picks[0]).toEqual(["civ10", "civ11", "civ12", "civ13"]);
    expect(phase(s).kind).toBe("snipe");
    s = apply(s, 0, { type: "snipe", value: "civ14" }, 0);
    s = apply(s, 1, { type: "snipe", value: "civ12" }, 0);
    expect(lineup(s.games[0], 0)).toEqual(["civ10", "civ11", "civ13"]);
    expect(lineup(s.games[0], 1)).toEqual(["civ15", "civ16", "civ17"]);
    s = apply(apply(s, 0, { type: "report", winner: 1 }, 0), 1, { type: "report", winner: 1 }, 0);
    // A team may play a civ again in the next game (the guest opens game 2).
    s = apply(s, 1, { type: "pick", value: "civ15" }, 0);
    expect(s.games[1].picks[1]).toEqual(["civ15"]);
  });

  it("picks a full random lineup for a team when the timer runs out", () => {
    const s = join(createDraft({ format: 1, timer: 10, mapPool: MAPS.slice(0, 5), civPool: CIVS, teamSize: 2 }), 1000);
    const later = tick(s, 1000 + 10_000 * 60, r0);
    expect(phase(later).kind).toBe("report");
    expect(lineup(later.games[0], 0)).toHaveLength(2);
    expect(new Set(lineup(later.games[0], 1)).size).toBe(2);
  });
  it("lets the host choose the civilization bans", () => {
    const bans = (civBans?: number | null) => createDraft({ format: 5, timer: 0, mapPool: MAPS, civPool: CIVS, civBans }).steps.filter((x) => x.kind === "civBan").length;
    expect(bans()).toBe(4);
    expect(bans(0)).toBe(0);
    expect(bans(3)).toBe(6);
    // Anything out of the list falls back to the usual rule.
    expect(bans(9)).toBe(4);
    const noBan = playSteps(join(createDraft({ format: 3, timer: 0, mapPool: MAPS, civPool: CIVS, civBans: 0 }), 0, r0));
    expect(phase(noBan).kind).toBe("pick2");
  });
});
