"use client";

import { useCallback, useEffect, useState } from "react";
import type { PlacedUnit } from "./board";

/** Teams the player keeps: in the browser, and in their 1DIFF account when signed in (merged on load). */
export type SavedTeam = { id: string; name: string; units: PlacedUnit[]; at: string };
const KEY = "1diff:tft:teams";

function read(): SavedTeam[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

const API = "/api/tft/equipes";

function store(next: SavedTeam[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* private mode: the list lives until the page is closed */
  }
}

/** Union of two lists by id (the most recent copy wins), newest first, 60 at most. */
export function mergeTeams(a: SavedTeam[], b: SavedTeam[]): SavedTeam[] {
  const by = new Map<string, SavedTeam>();
  for (const t of [...a, ...b]) {
    const old = by.get(t.id);
    if (!old || t.at > old.at) by.set(t.id, t);
  }
  return [...by.values()].sort((x, y) => (x.at < y.at ? 1 : -1)).slice(0, 60);
}

export function useSavedTeams() {
  const [teams, setTeams] = useState<SavedTeam[]>([]);
  const [synced, setSynced] = useState(false);
  useEffect(() => {
    // The first render has no access to localStorage.
    const local = read();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTeams(local);
    let alive = true;
    fetch(API, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { teams?: SavedTeam[] } | null) => {
        if (!alive || !d?.teams) return;
        const merged = mergeTeams(read(), d.teams);
        setTeams(merged);
        store(merged);
        setSynced(true);
        if (merged.length !== d.teams.length) void fetch(API, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ teams: merged }) }).catch(() => {});
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  const write = useCallback((next: SavedTeam[]) => {
    setTeams(next);
    store(next);
    // Signed out: the call answers 401 and the browser copy is all there is.
    void fetch(API, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ teams: next }) }).catch(() => {});
  }, []);
  const save = useCallback(
    (name: string, units: PlacedUnit[]) => {
      const label = name.trim() || `Équipe ${read().length + 1}`;
      const next = [{ id: Math.random().toString(36).slice(2, 10), name: label.slice(0, 40), units, at: new Date().toISOString() }, ...read()].slice(0, 60);
      write(next);
      return next[0];
    },
    [write],
  );
  const remove = useCallback((id: string) => write(read().filter((t) => t.id !== id)), [write]);
  const rename = useCallback((id: string, name: string) => write(read().map((t) => (t.id === id ? { ...t, name: name.trim().slice(0, 40) || t.name } : t))), [write]);
  return { teams, save, remove, rename, synced };
}
