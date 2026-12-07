"use client";

import { useCallback, useEffect, useState } from "react";
import type { PlacedUnit } from "./board";

/** Teams the player keeps, in the browser (no account needed). */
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

export function useSavedTeams() {
  const [teams, setTeams] = useState<SavedTeam[]>([]);
  useEffect(() => {
    // The first render has no access to localStorage.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTeams(read());
  }, []);
  const write = useCallback((next: SavedTeam[]) => {
    setTeams(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* private mode: the list lives until the page is closed */
    }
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
  return { teams, save, remove, rename };
}
