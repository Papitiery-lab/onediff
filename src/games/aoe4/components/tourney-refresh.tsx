"use client";

import { useEffect } from "react";
import { useRouter } from "@/i18n/navigation";

/** Reads the tournament again every 20 seconds while the tab is shown, so a score entered in a room appears by itself. */
export function TourneyRefresh({ seconds = 20 }: { seconds?: number }) {
  const router = useRouter();
  useEffect(() => {
    const id = window.setInterval(() => {
      // Not while someone is typing a score or a name: a refresh would not lose it, but it distracts.
      const typing = document.activeElement instanceof HTMLInputElement;
      if (document.visibilityState === "visible" && !typing) router.refresh();
    }, seconds * 1000);
    return () => window.clearInterval(id);
  }, [router, seconds]);
  return null;
}
