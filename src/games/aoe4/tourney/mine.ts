import { compute, type Board } from "./engine";
import type { TourneyState } from "./store";

/**
 * Where one entrant stands in a tournament (Martin 23/12, "Mes tournois"): not started, being played (with the match to
 * play now, if any) or over (with the place when the format gives one).
 */
export type Standing = {
  phase: "upcoming" | "live" | "done";
  /** The match this entrant can play now. */
  next: { matchId: string; opponent: string | null; room: string | null } | null;
  /** Still in the tournament but out of the title race (elimination formats). */
  out: boolean;
  /** 1 champion, 2 finalist, 3 and 4 from the third-place match, or the rank in the final table. Null when unknown. */
  place: number | null;
  wins: number;
  losses: number;
};

/** A tournament is over once its title is decided. */
export const isOver = (board: Board) => board.champion !== null;

export function standing(state: TourneyState, e: number): Standing {
  if (!state.started) return { phase: "upcoming", next: null, out: false, place: null, wins: 0, losses: 0 };
  const board = compute(state.config, state.entrants.length, state.results);
  const mine = board.matches.filter((m) => m.entrants.includes(e));
  const wins = mine.filter((m) => m.status === "done" && m.winner === e).length;
  const lost = mine.filter((m) => m.status === "done" && m.loser === e);
  const over = isOver(board);
  const ready = over ? undefined : mine.find((m) => m.status === "ready");
  const other = ready ? ready.entrants.find((x) => x !== e) ?? null : null;
  const kind = state.config.kind;
  const out = !over && !ready && ((kind === "single" && lost.length >= 1) || (kind === "double" && lost.length >= 2) || (kind === "groups" && lost.some((m) => m.stage !== "G")));
  let place: number | null = null;
  if (over) {
    const final = board.finalId ? board.matches.find((m) => m.id === board.finalId) : null;
    const third = board.matches.find((m) => m.stage === "T" && m.status === "done");
    if (board.champion === e) place = 1;
    else if (final?.loser === e) place = 2;
    else if (third?.winner === e) place = 3;
    else if (third?.loser === e) place = 4;
    else if (kind === "roundrobin" || kind === "swiss") {
      const rank = board.tables[0]?.rows.findIndex((r) => r.e === e) ?? -1;
      place = rank >= 0 ? rank + 1 : null;
    }
  }
  return {
    phase: over ? "done" : "live",
    next: ready ? { matchId: ready.id, opponent: other !== null ? (state.entrants[other]?.name ?? null) : null, room: state.rooms[ready.id]?.room ?? null } : null,
    out, place, wins, losses: lost.length,
  };
}
