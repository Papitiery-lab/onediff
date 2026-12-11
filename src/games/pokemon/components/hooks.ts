"use client";

import { useEffect, useState } from "react";
import type { Preset } from "../presets";

/** Cache of the attacks each Pokémon can learn, fetched on demand (the whole table is too heavy for the page). */
const learnCache = new Map<string, string[]>();
export function useLearnset(species: string | undefined) {
  const [moves, setMoves] = useState<string[]>(() => (species ? (learnCache.get(species) ?? []) : []));
  useEffect(() => {
    if (!species) return;
    const hit = learnCache.get(species);
    if (hit) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setMoves(hit);
      return;
    }
    let live = true;
    fetch(`/api/pokemon/learnset/${species}`)
      .then((r) => (r.ok ? r.json() : { moves: [] }))
      .then((j: { moves: string[] }) => {
        learnCache.set(species, j.moves);
        if (live) setMoves(j.moves);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [species]);
  return moves;
}


const presetCache = new Map<string, Preset>();
/** The usual set of a Pokémon (ranked ladder statistics): item, ability, nature, points and attacks. Null when it can't be fetched. */
export async function fetchPreset(id: string, full = false): Promise<Preset | null> {
  const cacheKey = full ? `${id}:full` : id;
  const hit = presetCache.get(cacheKey);
  if (hit) return hit;
  try {
    const r = await fetch(`/api/pokemon/preset/${id}${full ? "?full=1" : ""}`);
    if (!r.ok) return null;
    const { preset } = (await r.json()) as { preset: Preset | null };
    if (preset) presetCache.set(cacheKey, preset);
    return preset;
  } catch {
    return null;
  }
}

/** The attacks of several Pokémon (a team), fetched once each: a Pokémon not loaded yet is simply missing. */
export function useLearnsets(species: string[]) {
  const [data, setData] = useState<Record<string, string[]>>({});
  const key = species.join(",");
  useEffect(() => {
    let live = true;
    for (const id of key ? key.split(",") : []) {
      const hit = learnCache.get(id);
      if (hit) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setData((d) => (d[id] === hit ? d : { ...d, [id]: hit }));
        continue;
      }
      fetch(`/api/pokemon/learnset/${id}`)
        .then((r) => (r.ok ? r.json() : { moves: [] }))
        .then((j: { moves: string[] }) => {
          learnCache.set(id, j.moves);
          if (live) setData((d) => ({ ...d, [id]: j.moves }));
        })
        .catch(() => {});
    }
    return () => {
      live = false;
    };
  }, [key]);
  return data;
}
