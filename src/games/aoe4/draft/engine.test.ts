import { describe, expect, it } from "vitest";
import { apply, createDraft, join, lineup, phase, tick, viewFor, type DraftState, type Side } from "./engine";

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

  it("keeps secret picks from the opponent and spectators, then plays the civ left after the snipe", () => {
    let s = playSteps(join(createDraft({ format: 3, timer: 0, mapPool: MAPS, civPool: CIVS }), 0));
    expect(phase(s).kind).toBe("pick2");
    s = apply(s, 0, { type: "pick2", values: ["civ10", "civ11"] }, 0);
    expect(viewFor(s, 1).games[0].picks[0]).toBe("hidden");
    expect(viewFor(s, null).games[0].picks[0]).toBe("hidden");
    expect(viewFor(s, 0).games[0].picks[0]).toEqual(["civ10", "civ11"]);
    expect(JSON.stringify(viewFor(s, 1).games)).not.toContain("civ10");
    s = apply(s, 1, { type: "pick2", values: ["civ12", "civ13"] }, 0);
    expect(phase(s).kind).toBe("snipe");
    s = apply(s, 0, { type: "snipe", value: "civ12" }, 0);
    expect(viewFor(s, 1).games[0].snipes[0]).toBe("hidden");
    s = apply(s, 1, { type: "snipe", value: "civ11" }, 0);
    expect(s.games[0].civs).toEqual(["civ10", "civ13"]);
  });

  it("counts a game when both report the same winner, and ends a BO3 at 2 wins", () => {
    let s = playSteps(join(createDraft({ format: 3, timer: 0, mapPool: MAPS, civPool: CIVS }), 0));
    const game = (st: DraftState, winner: Side) => {
      st = apply(st, 0, { type: "pick2", values: ["civ14", "civ15"] }, 0);
      st = apply(st, 1, { type: "pick2", values: ["civ16", "civ17"] }, 0);
      st = apply(st, 0, { type: "snipe", value: "civ16" }, 0);
      st = apply(st, 1, { type: "snipe", value: "civ14" }, 0);
      st = apply(st, 0, { type: "report", winner }, 0);
      expect(st.games.find((g) => g.reports[0] !== null && g.winner === null || g.winner !== null)).toBeTruthy();
      return apply(st, 1, { type: "report", winner }, 0);
    };
    s = game(s, 0);
    expect(s.games[0].winner).toBe(0);
    // A civ already played is no longer available to that player.
    expect(() => apply(s, 0, { type: "pick2", values: ["civ15", "civ18"] }, 0)).toThrow();
    s = apply(s, 0, { type: "pick2", values: ["civ18", "civ19"] }, 0);
    s = apply(s, 1, { type: "pick2", values: ["civ16", "civ20"] }, 0);
    s = apply(s, 0, { type: "snipe", value: "civ16" }, 0);
    s = apply(s, 1, { type: "snipe", value: "civ19" }, 0);
    // Disagreement: nothing counted.
    s = apply(s, 0, { type: "report", winner: 0 }, 0);
    s = apply(s, 1, { type: "report", winner: 1 }, 0);
    expect(s.games[1].winner).toBeNull();
    s = apply(s, 1, { type: "report", winner: 0 }, 0);
    expect(phase(s)).toEqual({ kind: "done", winner: 0 });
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

  it("drafts 3v3: 4 secret civs per team, one sniped, the team plays the other 3", () => {
    let s = playSteps(join(createDraft({ format: 3, timer: 0, mapPool: MAPS, civPool: CIVS, teamSize: 3 }), 0));
    expect(() => apply(s, 0, { type: "pick2", values: ["civ10", "civ11"] }, 0)).toThrow();
    s = apply(s, 0, { type: "pick2", values: ["civ10", "civ11", "civ12", "civ13"] }, 0);
    expect(viewFor(s, 1).games[0].picks[0]).toBe("hidden");
    s = apply(s, 1, { type: "pick2", values: ["civ10", "civ14", "civ15", "civ16"] }, 0);
    s = apply(s, 0, { type: "snipe", value: "civ14" }, 0);
    s = apply(s, 1, { type: "snipe", value: "civ12" }, 0);
    expect(lineup(s.games[0], 0)).toEqual(["civ10", "civ11", "civ13"]);
    expect(lineup(s.games[0], 1)).toEqual(["civ10", "civ15", "civ16"]);
    s = apply(apply(s, 0, { type: "report", winner: 1 }, 0), 1, { type: "report", winner: 1 }, 0);
    // A team may play a civ again in the next game.
    s = apply(s, 1, { type: "pick2", values: ["civ10", "civ15", "civ16", "civ17"] }, 0);
    expect(s.games[1].picks[1]).toHaveLength(4);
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
