"use client";

import { useCallback, useEffect, useState } from "react";
import { speciesById } from "../dex";
import { emptyPoints, type SetData } from "../showdown";
import type { Review } from "../arena/review";

/**
 * The player's own data, kept in the browser (no account yet): saved teams and the log of battles.
 * Nintendo shares no match history for Pokémon Champions, so every result is entered by hand.
 */
export type SavedTeam = {
  id: string;
  name: string;
  sets: SetData[];
  /** The game's rental code, when the team was saved in the game. */
  code: string;
  source: "builder" | "reference" | "import";
  at: string;
};
export type Mode = "solo" | "double";
export type Battle = {
  id: string;
  at: string;
  mode: Mode;
  win: boolean;
  /** Saved team used ("" when none). */
  teamId: string;
  /** The Pokémon brought to the battle (3 in solo, 4 in doubles) and the ones sent first. */
  picks: string[];
  lead: string[];
  /** The opponent's team (up to 6) and what they sent first. */
  opp: string[];
  oppLead: string[];
  oppName: string;
  /** What happened, one event per line, and what to do better next time. */
  timeline: string[];
  lesson: string;
  /** Played on 1DIFF against the site's scripted opponent (team battle page), not in the game. */
  training?: boolean;
  /** For a training battle: what the log says went well and what to work on (counts, written out on the page). */
  review?: Review;
  /** Read from a pasted log or replay (Pokémon Showdown) instead of being played here or typed by hand. */
  imported?: boolean;
};

export const TEAMS_KEY = "1diff:pokemon:teams";
export const BATTLES_KEY = "1diff:pokemon:battles";
const OLD_RESULTS_KEY = "1diff:pokemon:results";

export const MODE_PICKS: Record<Mode, { picks: number; lead: number }> = { solo: { picks: 3, lead: 1 }, double: { picks: 4, lead: 2 } };

function read<T>(key: string, fallback: T): T {
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? "null");
    return v ?? fallback;
  } catch {
    return fallback;
  }
}

/** A list kept in localStorage: `ready` turns true once it has been read (the first render has no access to it). */
function useStored<T>(key: string, load: () => T[]) {
  const [list, setList] = useState<T[]>([]);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setList(load());
    setReady(true);
    // `load` only reads the browser's storage.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const update = useCallback(
    (fn: (cur: T[]) => T[]) => {
      setList((cur) => {
        const next = fn(cur);
        try {
          localStorage.setItem(key, JSON.stringify(next));
        } catch {}
        return next;
      });
    },
    [key],
  );
  return [list, update, ready] as const;
}

export const useTeams = () =>
  useStored<SavedTeam>(TEAMS_KEY, () => read<SavedTeam[]>(TEAMS_KEY, []).filter((t) => t && Array.isArray(t.sets)));

export const useBattles = () =>
  useStored<Battle>(BATTLES_KEY, () => {
    const now = read<Battle[]>(BATTLES_KEY, []);
    if (now.length) return now;
    // The first version of the log had a win or a loss, the Pokémon sent first and a free note: keep those.
    return read<{ id: string; at: string; win: boolean; lead: string[]; opponent: string; note: string }[]>(OLD_RESULTS_KEY, []).map((e) => ({
      id: e.id, at: e.at, mode: "double" as const, win: e.win, teamId: "", picks: [], lead: e.lead ?? [], opp: [], oppLead: [], oppName: e.opponent ?? "", timeline: e.note ? [e.note] : [], lesson: "",
    }));
  });

export const newId = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : String(Date.now() + Math.random()));

/** A team from species only (a reference team): each Pokémon gets its first ability and no other choice yet. */
export const setsFromSpecies = (ids: string[]): SetData[] =>
  ids.flatMap((id) => {
    const sp = speciesById(id);
    return sp ? [{ species: id, item: "", ability: sp.abilities[0] ?? "", nature: "", moves: [], points: emptyPoints() }] : [];
  });
