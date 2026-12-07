import { Battle, toID } from "@pkmn/sim";
import { championsDex, FORMAT, forfeit, playerLines, snapshot, toSets } from "./engine";
import { ARENA_VERSION, type ArenaRequest, type ArenaSet, type Snapshot } from "./types";
import type { Mode } from "../components/my-data";

/**
 * A battle between two 1DIFF players, played through a link. The server keeps only the seed, the two teams and the
 * list of choices: each call replays them with the same seed, so the battle comes out the same every time, and each
 * player only ever sees their own side (exact HP, items) and the other side as the game shows it.
 * The host is p1, the friend who opens the link is p2.
 */
export type DuelSide = "p1" | "p2";
export type DuelChoice = { side: DuelSide; choice: string };
export type DuelData = {
  mode: Mode;
  seed: string;
  p1: { name: string; sets: ArenaSet[] };
  p2: { name: string; sets: ArenaSet[] } | null;
  choices: DuelChoice[];
};

/** What one player sees: the lines from `from` on, the picture, and what they must answer (null: nothing yet). */
export type DuelView = { engine: number; v: number; lines: string[]; total: number; snap: Snapshot; request: ArenaRequest | null; foeDone: boolean; ended: boolean; winner: DuelSide | "" };

export function rebuild(d: DuelData): Battle {
  championsDex();
  if (!d.p2) throw new Error("no opponent yet");
  const battle = new Battle({ formatid: toID(FORMAT[d.mode]), seed: d.seed as never });
  battle.setPlayer("p1", { name: d.p1.name, team: toSets(d.p1.sets) });
  battle.setPlayer("p2", { name: d.p2.name, team: toSets(d.p2.sets) });
  for (const c of d.choices) {
    if (battle.ended) break;
    if (c.choice === "forfeit") forfeit(battle, c.side);
    else battle.choose(c.side, c.choice);
  }
  return battle;
}

/** Can `side` answer now? */
export function open(battle: Battle, side: DuelSide): boolean {
  const s = battle[side];
  return !battle.ended && !!s?.activeRequest && !s.activeRequest.wait && !s.isChoiceDone();
}

/**
 * Plays one choice of `side`: true when the simulator takes it. "forfeit" always works while the battle goes on.
 * The caller saves the choice only when it is taken, so a wrong one never gets into the replay.
 */
export function play(battle: Battle, side: DuelSide, choice: string): boolean {
  if (battle.ended) return false;
  if (choice === "forfeit") {
    forfeit(battle, side);
    return true;
  }
  if (!open(battle, side)) return false;
  return battle.choose(side, choice);
}

/** p1 ↔ p2 in a protocol line, so the guest reads the battle as "p1" like on the page against 1DIFF. */
export function swapSides(line: string): string {
  return line.replace(/\bp([12])([a-d]?)(?=[:|,]|$)/g, (_, n: string, pos: string) => `p${n === "1" ? "2" : "1"}${pos}`);
}

export function viewFor(battle: Battle, side: DuelSide, from = 0, v = 0): DuelView {
  const me = side === "p1" ? 0 : 1;
  const all = playerLines(battle.log, side).filter((l) => !l.startsWith("|t:|"));
  const lines = (side === "p2" ? all.map(swapSides) : all).slice(Math.max(0, from));
  const request = open(battle, side) ? (JSON.parse(JSON.stringify(battle[side]!.activeRequest)) as ArenaRequest) : null;
  const foe = battle[side === "p1" ? "p2" : "p1"]!;
  const winner = battle.winner === battle.p1.name ? "p1" : battle.winner === battle.p2.name ? "p2" : "";
  return {
    engine: ARENA_VERSION,
    v,
    lines,
    total: all.length,
    snap: snapshot(battle, all.includes("|start"), me),
    request,
    foeDone: !open(battle, foe.id as DuelSide),
    ended: battle.ended,
    winner,
  };
}

const STATS = ["hp", "atk", "def", "spa", "spd", "spe"] as const;
const short = (x: unknown, n: number) => (typeof x === "string" ? x.slice(0, n) : "");

/** A team sent by a page, cleaned: 3 to 6 known Pokémon, 4 attacks at most, 0 to 32 points per stat. */
export function cleanTeam(raw: unknown): ArenaSet[] | null {
  if (!Array.isArray(raw)) return null;
  const sets = raw.slice(0, 6).map((s: Record<string, unknown>) => ({
    species: short(s?.species, 40),
    item: short(s?.item, 40),
    ability: short(s?.ability, 40),
    nature: short(s?.nature, 20),
    moves: Array.isArray(s?.moves) ? s.moves.slice(0, 4).map((m: unknown) => short(m, 40)).filter(Boolean) : [],
    points: Object.fromEntries(STATS.map((k) => [k, Math.max(0, Math.min(32, Math.floor(Number((s?.points as Record<string, unknown>)?.[k]) || 0)))])) as ArenaSet["points"],
  }));
  if (sets.length < 3) return null;
  try {
    if (toSets(sets).length < 3) return null;
  } catch {
    return null;
  }
  return sets;
}

export { ARENA_VERSION };
