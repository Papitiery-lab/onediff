"use client";

import { Coins } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Link } from "@/i18n/navigation";

/** Event fired after a bet, a withdrawal or a bonus: the balance in the header reloads itself. */
export const COINS_CHANGED = "1diff:coins-changed";
export const notifyCoinsChanged = () => window.dispatchEvent(new Event(COINS_CHANGED));

/** The signed-in member's 1Coins, next to the account icon. Links to the predictions page. */
export function CoinBalance({ initial, pending }: { initial: number; pending: number }) {
  const t = useTranslations("CoinBalance");
  const [w, setW] = useState({ balance: initial, pending });
  // The parent gives the component a key made of these numbers: a new server render remounts it with fresh ones.
  useEffect(() => {
    let alive = true;
    const reload = () =>
      fetch("/api/pronostics/solde", { cache: "no-store" })
        .then((r) => (r.ok ? (r.json() as Promise<{ balance: number; pending: number }>) : null))
        .then((d) => alive && d && setW(d))
        .catch(() => {});
    window.addEventListener(COINS_CHANGED, reload);
    return () => {
      alive = false;
      window.removeEventListener(COINS_CHANGED, reload);
    };
  }, []);
  // The header shows what is free to bet; what is at stake shows in the label (audit 23/12).
  const n = new Intl.NumberFormat(t("locale")).format(Math.max(w.balance - w.pending, 0));
  return (
    <Link
      href="/pronostics"
      aria-label={t("label", { n, pending: w.pending })}
      title={t("label", { n, pending: w.pending })}
      className="inline-flex h-9 shrink-0 items-center gap-1 rounded-full border border-mustard/60 bg-mustard/10 px-2 max-[360px]:px-1.5 text-xs font-semibold text-foreground tabular-nums transition-colors hover:bg-mustard/20 sm:gap-1.5 sm:px-2.5 sm:text-sm"
    >
      <Coins className="size-3.5 text-mustard-text max-[360px]:hidden sm:size-4" aria-hidden />
      <span className="font-mono">{n}</span>
    </Link>
  );
}
