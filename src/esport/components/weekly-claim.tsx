"use client";

import { Gift } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { useState } from "react";
import { toast } from "@/components/common/toaster";
import { notifyCoinsChanged } from "@/components/common/coin-balance";

/** The weekly 1Coins bonus button. */
export function WeeklyClaim({ amount }: { amount: number }) {
  const t = useTranslations("Predictions");
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function claim() {
    setBusy(true);
    try {
      const r = await fetch("/api/pronostics/prime", { method: "POST" });
      if (!r.ok) throw new Error();
      toast(t("weeklyDone", { n: amount }));
      notifyCoinsChanged();
      router.refresh();
    } catch {
      toast(t("error"));
      setBusy(false);
    }
  }
  return (
    <button
      type="button"
      onClick={claim}
      disabled={busy}
      className="inline-flex h-9 items-center gap-2 rounded-lg bg-mustard px-3 text-sm font-medium text-background transition-transform hover:scale-[1.03] disabled:opacity-60"
    >
      <Gift className="size-4" aria-hidden />
      {t("weeklyClaim", { n: amount })}
    </button>
  );
}
