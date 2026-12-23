"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";

const KEY = "1diff.pronostics.how";

/**
 * The three steps of the predictions: shown in full until the player has voted once (or when signed out), then one
 * folded line, "How it works", whose open or closed state is remembered on this device (audit 23/12).
 */
export function HowItWorks({ voted, children }: { voted: boolean; children: ReactNode }) {
  const t = useTranslations("Predictions");
  const [open, setOpen] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one read of localStorage after hydration
    setOpen(localStorage.getItem(KEY) === "1");
  }, []);
  if (!voted) return <>{children}</>;
  return (
    <details
      open={open}
      onToggle={(e) => {
        const o = (e.currentTarget as HTMLDetailsElement).open;
        setOpen(o);
        try {
          localStorage.setItem(KEY, o ? "1" : "0");
        } catch {
          /* private mode */
        }
      }}
      className="text-sm"
    >
      <summary className="cursor-pointer py-1 font-medium text-muted-foreground hover:text-foreground">{t("howTitle")}</summary>
      <div className="pt-2">{children}</div>
    </details>
  );
}
