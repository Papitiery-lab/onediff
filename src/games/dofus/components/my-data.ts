"use client";

import { read, useStored } from "@/games/pokemon/components/my-data";
import type { Build } from "../model";
import { cleanFight, type Fight } from "../fights";

/** The player's builds and Kolizéum fights: in the browser, and on their 1DIFF account when signed in (same sync as the Pokémon teams). */
export const BUILDS_KEY = "1diff:dofus:builds";
export const FIGHTS_KEY = "1diff:dofus:fights";
/** Last class and mode used in the quick form, so the next fight takes two taps. */
export const LAST_KEY = "1diff:dofus:last";

export const useBuilds = () =>
  useStored<Build>(BUILDS_KEY, () => read<Build[]>(BUILDS_KEY, []).filter((b) => b && typeof b.id === "string" && b.slots && typeof b.slots === "object"), { url: "/api/dofus/builds", field: "builds", max: 60 });

export const useFights = () =>
  useStored<Fight & { at: string }>(FIGHTS_KEY, () => read<unknown[]>(FIGHTS_KEY, []).map(cleanFight).filter((f): f is Fight => f !== null), { url: "/api/dofus/combats", field: "fights", max: 500 });

/** A build of La Forge being tried at the Poutch, not saved: the address says `?b=essai`. It lasts as long as the tab. */
export const TRIAL = "essai";
const TRIAL_KEY = "1diff:dofus:essai";
export const sendTrial = (b: Build) => { try { sessionStorage.setItem(TRIAL_KEY, JSON.stringify(b)); return true; } catch { return false; } };
export function readTrial(): Build | null {
  try { const b = JSON.parse(sessionStorage.getItem(TRIAL_KEY) ?? "null"); return b && b.slots && typeof b.slots === "object" ? b : null; } catch { return null; }
}

export const newId = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : String(Date.now() + Math.random()));
