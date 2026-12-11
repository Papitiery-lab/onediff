"use client";

import { useEffect, useState } from "react";
import type { QuickAccount, QuickRiot } from "@/app/api/mes-comptes/route";

type Game = "aoe4" | "sc2";
type Quick = { accounts: QuickAccount[]; riot: QuickRiot[] };

// One request per game and page load, shared by every player search on the page (the Riot IDs ride along with any of them).
const pending: Partial<Record<Game, Promise<Quick>>> = {};
const load = (game: Game) =>
  (pending[game] ??= fetch(`/api/mes-comptes?game=${game}`, { cache: "no-store" })
    .then((r) => (r.ok ? (r.json() as Promise<Partial<Quick>>) : ({} as Partial<Quick>)))
    .then((j): Quick => ({ accounts: j.accounts ?? [], riot: j.riot ?? [] }))
    .catch(() => {
      delete pending[game];
      return { accounts: [], riot: [] } as Quick;
    }));

/** The player's own and favorite accounts (AoE IV or StarCraft II), offered first in player searches. */
export function useQuickAccounts(enabled: boolean, game: Game = "aoe4"): QuickAccount[] {
  const [accounts, setAccounts] = useState<QuickAccount[]>([]);
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    load(game).then((a) => live && setAccounts(a.accounts));
    return () => {
      live = false;
    };
  }, [enabled, game]);
  return accounts;
}

/** Forget the cached lists (after adding or removing a favorite). */
export function refreshQuickAccounts() {
  delete pending.aoe4;
  delete pending.sc2;
}

/** The player's own and favorite Riot IDs (LoL, TFT), offered first in the Riot player searches. */
export function useQuickRiot(enabled: boolean): QuickRiot[] {
  const [riot, setRiot] = useState<QuickRiot[]>([]);
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    load("aoe4").then((a) => live && setRiot(a.riot));
    return () => {
      live = false;
    };
  }, [enabled]);
  return riot;
}
