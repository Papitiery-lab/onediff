"use client";

import { useCallback, useEffect, useRef, useState } from "react";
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
  /** Played against another 1DIFF player (invitation link), not against the site or in the game. */
  duel?: boolean;
  /** For a training battle: what the log says went well and what to work on (counts, written out on the page). */
  review?: Review;
  /** Season it counts for (the calendar month "2026-12" when absent). */
  season?: string;
  /** Entered in one tap as a ranked game (see QuickResults). */
  ranked?: boolean;
  /** Read from a pasted log or replay (Pokémon Showdown) instead of being played here or typed by hand. */
  imported?: boolean;
};

export const TEAMS_KEY = "1diff:pokemon:teams";
export const BATTLES_KEY = "1diff:pokemon:battles";
const OLD_RESULTS_KEY = "1diff:pokemon:results";

export const MODE_PICKS: Record<Mode, { picks: number; lead: number }> = { solo: { picks: 3, lead: 1 }, double: { picks: 4, lead: 2 } };

export function read<T>(key: string, fallback: T): T {
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? "null");
    return v ?? fallback;
  } catch {
    return fallback;
  }
}

export type Gone = { id: string; at: string };

/** When a copy was last changed. `at` may be the date of what it tells (a fight), which a correction leaves alone: `edited` then says when it was corrected. */
export const changedAt = (x: { at: string; edited?: unknown }): string => (typeof x.edited === "string" && x.edited > x.at ? x.edited : x.at);

/** Union of two lists by id, the most recently changed copy winning, newest first. */
export function mergeById<T extends { id: string; at: string }>(a: T[], b: T[], max = 200): T[] {
  const by = new Map<string, T>();
  for (const x of [...a, ...b]) {
    const old = by.get(x.id);
    if (!old || changedAt(x) > changedAt(old)) by.set(x.id, x);
  }
  return [...by.values()].sort((x, y) => (x.at < y.at ? 1 : -1)).slice(0, max);
}

/** Deletions of two devices: the latest date per id, the ones older than `days` days dropped. */
export function mergeGone(a: Gone[], b: Gone[], now = Date.now(), days = 90): Gone[] {
  const by = new Map<string, Gone>();
  for (const g of [...a, ...b]) {
    const old = by.get(g.id);
    if (!old || g.at > old.at) by.set(g.id, g);
  }
  return [...by.values()].filter((g) => now - Date.parse(g.at) < days * 86_400_000).slice(0, 400);
}

/** The merged list without what was deleted after its last change: a deleted entry does not come back from another device. */
export function mergeLists<T extends { id: string; at: string }>(local: T[], remote: T[], gone: Gone[], max = 200): T[] {
  const when = new Map(gone.map((g) => [g.id, g.at]));
  return mergeById(local, remote, max + gone.length).filter((x) => !(when.has(x.id) && (when.get(x.id) as string) >= changedAt(x))).slice(0, max);
}

/**
 * A list kept in localStorage, and on the player's 1DIFF account when `api` is given and they are signed in: what the
 * browser holds is merged with the account's list on load (nothing saved before signing in is lost, and what was
 * deleted on one device stays deleted on the other), then every change is sent. Signed out, the call answers 401 and
 * the browser copy is all there is. `ready` turns true once the list has been read (the first render has no access to it).
 */
export function useStored<T extends { id: string; at: string }>(key: string, load: () => T[], api?: { url: string; field: string; max: number }) {
  const [list, setList] = useState<T[]>([]);
  const [ready, setReady] = useState(false);
  const latest = useRef<T[]>([]);
  const gone = useRef<Gone[]>([]);
  const goneKey = `${key}:deleted`;
  const push = useCallback(
    (next: T[]) => {
      if (!api) return;
      void fetch(api.url, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ [api.field]: next, deleted: gone.current }) }).catch(() => {});
    },
    [api],
  );
  useEffect(() => {
    const local = load();
    latest.current = local;
    gone.current = api ? mergeGone(read<Gone[]>(goneKey, []), []) : [];
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setList(local);
    setReady(true);
    if (!api) return;
    let alive = true;
    fetch(api.url, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: (Record<string, T[]> & { deleted?: Gone[] }) | null) => {
        const remote = d?.[api.field];
        if (!alive || !Array.isArray(remote)) return;
        gone.current = mergeGone(gone.current, Array.isArray(d?.deleted) ? (d.deleted as Gone[]) : []);
        const merged = mergeLists(latest.current, remote, gone.current, api.max);
        latest.current = merged;
        setList(merged);
        try {
          localStorage.setItem(key, JSON.stringify(merged));
          localStorage.setItem(goneKey, JSON.stringify(gone.current));
        } catch {}
        if (merged.some((m) => !remote.some((r) => r.id === m.id && changedAt(r) === changedAt(m))) || remote.some((r) => !merged.some((m) => m.id === r.id))) push(merged);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
    // `load` only reads the browser's storage.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const update = useCallback(
    (fn: (cur: T[]) => T[]) => {
      const before = latest.current;
      const next = fn(before);
      if (api) {
        const kept = new Set(next.map((x) => x.id));
        const now = new Date().toISOString();
        gone.current = mergeGone(gone.current, before.filter((x) => !kept.has(x.id)).map((x) => ({ id: x.id, at: now })));
      }
      latest.current = next;
      setList(next);
      try {
        localStorage.setItem(key, JSON.stringify(next));
        if (api) localStorage.setItem(goneKey, JSON.stringify(gone.current));
      } catch {}
      push(next);
    },
    [key, goneKey, api, push],
  );
  return [list, update, ready] as const;
}

export const useTeams = () =>
  useStored<SavedTeam>(TEAMS_KEY, () => read<SavedTeam[]>(TEAMS_KEY, []).filter((t) => t && Array.isArray(t.sets)), { url: "/api/pokemon/equipes", field: "teams", max: 60 });

export const useBattles = () =>
  useStored<Battle>(BATTLES_KEY, () => {
    const now = read<Battle[]>(BATTLES_KEY, []);
    if (now.length) return now;
    // The first version of the log had a win or a loss, the Pokémon sent first and a free note: keep those.
    return read<{ id: string; at: string; win: boolean; lead: string[]; opponent: string; note: string }[]>(OLD_RESULTS_KEY, []).map((e) => ({
      id: e.id, at: e.at, mode: "double" as const, win: e.win, teamId: "", picks: [], lead: e.lead ?? [], opp: [], oppLead: [], oppName: e.opponent ?? "", timeline: e.note ? [e.note] : [], lesson: "",
    }));
  }, { url: "/api/pokemon/combats", field: "battles", max: 200 });

export const newId = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : String(Date.now() + Math.random()));

/** A team from species only (a reference team): each Pokémon gets its first ability and no other choice yet. */
export const setsFromSpecies = (ids: string[]): SetData[] =>
  ids.flatMap((id) => {
    const sp = speciesById(id);
    return sp ? [{ species: id, item: "", ability: sp.abilities[0] ?? "", nature: "", moves: [], points: emptyPoints() }] : [];
  });

/** The saved team chosen for a duel, kept for the tab until the result is logged (the host picks on one page, the duel is played on another). */
const duelTeamKey = (lobbyId: string) => `1diff:pokemon:duel-team:${lobbyId}`;
export function rememberDuelTeam(lobbyId: string, arenaTeamId: string) {
  try {
    sessionStorage.setItem(duelTeamKey(lobbyId), arenaTeamId.startsWith("saved:") ? arenaTeamId.slice(6) : "");
  } catch {}
}
export function duelTeamOf(lobbyId: string): string {
  try {
    return sessionStorage.getItem(duelTeamKey(lobbyId)) ?? "";
  } catch {
    return "";
  }
}
