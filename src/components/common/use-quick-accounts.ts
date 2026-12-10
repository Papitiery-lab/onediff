"use client";

import { useEffect, useState } from "react";
import type { QuickAccount, QuickRiot } from "@/app/api/mes-comptes/route";

// One request per page load, shared by every player search on the page.
type Quick = { accounts: QuickAccount[]; riot: QuickRiot[] };
let pending: Promise<Quick> | null = null;
const load = () =>
  (pending ??= fetch("/api/mes-comptes", { cache: "no-store" })
    .then((r) => (r.ok ? (r.json() as Promise<Partial<Quick>>) : ({} as Partial<Quick>)))
    .then((j): Quick => ({ accounts: j.accounts ?? [], riot: j.riot ?? [] }))
    .catch(() => {
      pending = null;
      return { accounts: [], riot: [] } as Quick;
    }));

/** The player's own and favorite AoE IV accounts, offered first in player searches. */
export function useQuickAccounts(enabled: boolean): QuickAccount[] {
  const [accounts, setAccounts] = useState<QuickAccount[]>([]);
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    load().then((a) => live && setAccounts(a.accounts));
    return () => {
      live = false;
    };
  }, [enabled]);
  return accounts;
}

/** Forget the cached list (after adding or removing a favorite). */
export function refreshQuickAccounts() {
  pending = null;
}

/** The player's own and favorite Riot IDs (LoL, TFT), offered first in the Riot player searches. */
export function useQuickRiot(enabled: boolean): QuickRiot[] {
  const [riot, setRiot] = useState<QuickRiot[]>([]);
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    load().then((a) => live && setRiot(a.riot));
    return () => {
      live = false;
    };
  }, [enabled]);
  return riot;
}
