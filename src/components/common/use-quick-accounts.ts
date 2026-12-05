"use client";

import { useEffect, useState } from "react";
import type { QuickAccount } from "@/app/api/mes-comptes/route";

// One request per page load, shared by every player search on the page.
let pending: Promise<QuickAccount[]> | null = null;
const load = () =>
  (pending ??= fetch("/api/mes-comptes", { cache: "no-store" })
    .then((r) => (r.ok ? (r.json() as Promise<{ accounts: QuickAccount[] }>) : { accounts: [] }))
    .then((j) => j.accounts)
    .catch(() => {
      pending = null;
      return [];
    }));

/** The player's own and favorite AoE IV accounts, offered first in player searches. */
export function useQuickAccounts(enabled: boolean): QuickAccount[] {
  const [accounts, setAccounts] = useState<QuickAccount[]>([]);
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    load().then((a) => live && setAccounts(a));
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
