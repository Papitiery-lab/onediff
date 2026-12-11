"use client";

import { useEffect, useState } from "react";
import type { QuickAccount } from "@/app/api/mes-comptes/route";

// One request per page load, shared by every player search on the page.
const pending: Partial<Record<"aoe4" | "sc2", Promise<QuickAccount[]>>> = {};
const load = (game: "aoe4" | "sc2") =>
  (pending[game] ??= fetch(`/api/mes-comptes?game=${game}`, { cache: "no-store" })
    .then((r) => (r.ok ? (r.json() as Promise<{ accounts: QuickAccount[] }>) : { accounts: [] }))
    .then((j) => j.accounts)
    .catch(() => {
      delete pending[game];
      return [];
    }));

/** The player's own and favorite AoE IV accounts, offered first in player searches. */
export function useQuickAccounts(enabled: boolean, game: "aoe4" | "sc2" = "aoe4"): QuickAccount[] {
  const [accounts, setAccounts] = useState<QuickAccount[]>([]);
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    load(game).then((a) => live && setAccounts(a));
    return () => {
      live = false;
    };
  }, [enabled, game]);
  return accounts;
}

/** Forget the cached list (after adding or removing a favorite). */
export function refreshQuickAccounts() {
  delete pending.aoe4;
  delete pending.sc2;
}
