"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "@/i18n/navigation";

const KEY = "1diff.wow.ah";

/**
 * Remembers the player's faction and server type (this browser only). Opening the page with no choice in the address
 * goes to the last choice; any choice made is saved.
 */
export function AhRemember({ camp, mode, explicit }: { camp: string; mode: string; explicit: boolean }) {
  const router = useRouter();
  const path = usePathname();
  useEffect(() => {
    try {
      if (!explicit) {
        const saved = JSON.parse(localStorage.getItem(KEY) ?? "null") as { camp?: string; mode?: string } | null;
        if (saved && (saved.camp !== camp || saved.mode !== mode) && saved.camp && saved.mode) {
          router.replace(`${path}?camp=${encodeURIComponent(saved.camp)}&mode=${encodeURIComponent(saved.mode)}`);
          return;
        }
      }
      localStorage.setItem(KEY, JSON.stringify({ camp, mode }));
    } catch {
      /* storage blocked: the page still works, nothing is remembered */
    }
  }, [camp, mode, explicit, router, path]);
  return null;
}
