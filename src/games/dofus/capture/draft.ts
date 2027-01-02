import { LINE_KEYS, MODES, type Fight, type FightFacts, type Mode } from "../fights";
import type { Report, Summary } from "./read";

/** What a picture fills in the form. Classes that cannot be told are empty: the player taps them. */
export type Draft = { mode: Mode; mine: string; ally: string[]; opp: string[]; facts: FightFacts; /** Who won, when the game wrote it; null from the statistics, where nothing says it. */ win: boolean | null; /** Players the game left out of the picture. */ missing: number; };

/** The fight of a picture, seen from the player; null when none of the columns is theirs (a fight they watched). */
export function draftOf(r: Report, me = r.players.findIndex((x) => x.me)): Draft | null {
  if (!r.players[me]) return null;
  const side = r.players[me].side;
  const mates = r.players.map((_, i) => i).filter((i) => i !== me && r.players[i].side === side);
  const foes = r.players.map((_, i) => i).filter((i) => r.players[i].side !== side);
  // The game sometimes leaves a player out: the larger team gives the mode.
  const size = Math.min(3, Math.max(mates.length + 1, foes.length, 1));
  const mode = MODES[size - 1];
  const places = [me, ...Array.from({ length: size - 1 }, (_, k) => mates[k] ?? -1), ...Array.from({ length: size }, (_, k) => foes[k] ?? -1)];
  const cls = (i: number) => (i < 0 ? "" : r.players[i].cls);
  const facts: FightFacts = {};
  if (r.secs) facts.secs = r.secs;
  if (r.turns) facts.turns = r.turns;
  for (const k of LINE_KEYS) { const l = r.lines[k]; if (l?.some((n) => n !== null)) facts[k] = places.map((i) => (i < 0 ? null : l[i])); }
  const split = r.splits?.[me];
  if (split) facts.split = split;
  return { mode, mine: cls(me), ally: places.slice(1, size).map(cls), opp: places.slice(size).map(cls), facts, win: r.told ? side === "blue" : null, missing: places.filter((i) => i < 0).length };
}

/** The « Summary » tab as the other one: winners first, no numbers, and nobody marked as the player. */
export const reportOf = (s: Summary): Report => ({ secs: s.secs, turns: s.turns, told: true, lines: {}, players: [...s.winners.map((cls) => ({ cls, side: "blue" as const, me: false })), ...s.losers.map((cls) => ({ cls, side: "red" as const, me: false }))] });
/** Which one is the player, from the class and the teammates of their last fight; -1 when it may be several of them, or none. */
export function likelyMe(r: Report, mine: string, ally: string[]): number {
  const mates = ally.filter(Boolean);
  const all = r.players.map((_, i) => i).filter((i) => mine && r.players[i].cls === mine);
  if (all.length < 2) return all[0] ?? -1;
  const close = all.filter((i) => mates.length > 0 && mates.every((c) => r.players.some((x, k) => k !== i && x.side === r.players[i].side && x.cls === c)));
  return close.length === 1 ? close[0] : -1;
}

/** Whether this fight is already in the log: same length, same number of turns, same numbers. */
export const alreadyIn = (fights: Fight[], facts: FightFacts): boolean => Boolean(sameFight(fights, facts));
/** The same fight in the log, if any. */
export function sameFight(fights: Fight[], facts: FightFacts): Fight | undefined {
  if (!facts.secs || !facts.turns) return undefined;
  return fights.find(({ facts: f }) => f?.secs === facts.secs && f?.turns === facts.turns && LINE_KEYS.every((k) => {
    const old = f?.[k], now = facts[k];
    return !old || !now || old.every((n, i) => n === null || now[i] == null || n === now[i]);
  }));
}

/** When the picture was taken, when that makes sense: a screenshot added in the evening keeps the time of its fight. */
export function whenOf(modified: number, now: number): string {
  const ok = modified > now - 60 * 86_400_000 && modified <= now;
  return new Date(ok ? modified : now).toISOString();
}
