"use client";

import { Check } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Link } from "@/i18n/navigation";
import { toast } from "@/components/common/toaster";
import { cn } from "@/lib/utils";

/** The two buttons to vote for a match. Press the picked side again to withdraw the vote. */
export function PredictButtons({ tournament, matchKey, sides, initial, signedIn }: { tournament: string; matchKey: string; sides: [string, string]; initial: 1 | 2 | null; signedIn: boolean }) {
  const t = useTranslations("Predictions");
  const [pick, setPick] = useState<1 | 2 | null>(initial);
  const [busy, setBusy] = useState(false);

  async function choose(side: 1 | 2) {
    if (busy) return;
    const next = pick === side ? null : side;
    const before = pick;
    setPick(next);
    setBusy(true);
    try {
      const r = await fetch("/api/pronostics", {
        method: next ? "POST" : "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tournament, matchKey, pick: next }),
      });
      if (!r.ok) throw new Error(String(r.status));
      toast(next ? t("saved", { name: sides[next - 1] }) : t("withdrawn"));
    } catch {
      setPick(before);
      toast(t("error"));
    } finally {
      setBusy(false);
    }
  }

  if (!signedIn)
    return (
      <p className="text-sm text-muted-foreground">
        <Link href="/compte" className="text-brand-text underline underline-offset-2">
          {t("signIn")}
        </Link>
      </p>
    );
  return (
    <div role="group" aria-label={t("vote")} className="grid grid-cols-2 gap-2">
      {([1, 2] as const).map((side) => {
        const on = pick === side;
        return (
          <button
            key={side}
            type="button"
            aria-pressed={on}
            disabled={busy}
            onClick={() => choose(side)}
            className={cn(
              "flex min-h-11 items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium transition-colors",
              on ? "border-brand bg-brand/15 text-foreground" : "border-border hover:border-info hover:bg-info/10",
            )}
          >
            {on && <Check className="size-4 text-brand-text" aria-hidden />}
            <span className="truncate">{sides[side - 1]}</span>
          </button>
        );
      })}
    </div>
  );
}
