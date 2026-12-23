"use client";

import { Check, ChevronDown } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState, type ReactNode } from "react";
import { toast } from "@/components/common/toaster";
import { notifyCoinsChanged } from "@/components/common/coin-balance";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

const CHIPS = [0, 50, 100, 250];

/** The two buttons to vote for a match, with an optional 1Coins stake. A visible "Withdraw my vote" button (and pressing the picked side again) removes it. */
export function PredictButtons({
  game = "aoe4",
  compact = false,
  tournament,
  matchKey,
  sides,
  initial,
  initialStake,
  available: initialAvailable,
  signedIn,
}: {
  game?: string;
  compact?: boolean;
  tournament: string;
  matchKey: string;
  sides: [string, string];
  initial: 1 | 2 | null;
  initialStake: number;
  /** Coins free to bet, counting what this bet already holds. */
  available: number;
  signedIn: boolean;
}) {
  const t = useTranslations("Predictions");
  const [pick, setPick] = useState<1 | 2 | null>(initial);
  const [stake, setStake] = useState(initialStake);
  const [available, setAvailable] = useState(initialAvailable);
  const [busy, setBusy] = useState(false);
  /** The amount typed in the free field (Martin, 07/12: any amount, not only the chips). */
  const [typed, setTyped] = useState("");
  const max = available + (pick ? stake : 0);

  async function send(nextPick: 1 | 2 | null, nextStake: number) {
    if (busy) return;
    const before = { pick, stake };
    setPick(nextPick);
    setStake(nextStake);
    setBusy(true);
    try {
      const r = await fetch("/api/pronostics", {
        method: nextPick ? "POST" : "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ game, tournament, matchKey, pick: nextPick, stake: nextStake }),
      });
      if (r.status === 409) {
        const e = (await r.json().catch(() => ({}))) as { error?: string };
        throw new Error(e.error);
      }
      if (!r.ok) throw new Error(String(r.status));
      const d = (await r.json()) as { available?: number };
      if (nextPick && typeof d.available === "number") setAvailable(d.available);
      else if (!nextPick) setAvailable(available + before.stake);
      notifyCoinsChanged();
      toast(nextPick ? (nextStake > 0 ? t("savedBet", { name: sides[nextPick - 1], stake: nextStake }) : t("saved", { name: sides[nextPick - 1] })) : t("withdrawn"));
    } catch (e) {
      setPick(before.pick);
      setStake(before.stake);
      toast(e instanceof Error && e.message === "insufficient" ? t("notEnough") : t("error"));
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
  const chips = [...CHIPS.filter((c) => c <= max), ...(max > 250 ? [max] : [])].filter((c, i, l) => l.indexOf(c) === i);
  return (
    <div className={cn(compact ? "space-y-2 p-3" : "space-y-3")}>
      <div role="group" aria-label={t("vote")} className="grid grid-cols-2 gap-2">
        {([1, 2] as const).map((side) => {
          const on = pick === side;
          return (
            <button
              key={side}
              type="button"
              aria-pressed={on}
              disabled={busy}
              onClick={() => send(on ? null : side, on ? 0 : stake)}
              className={cn(
                compact ? "flex min-h-10 items-center justify-center gap-1.5 rounded-lg border px-2 py-1 text-xs font-medium transition-colors" : "flex min-h-11 items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium transition-colors",
                on ? "border-brand bg-brand/15 text-foreground" : "border-border hover:border-info hover:bg-info/10",
              )}
            >
              {on && <Check className="size-4 text-brand-text" aria-hidden />}
              <span className="min-w-0 break-words text-center leading-tight">{sides[side - 1]}</span>
            </button>
          );
        })}
      </div>
      {pick ? (
        <button type="button" disabled={busy} onClick={() => send(null, 0)} className="inline-flex min-h-10 items-center rounded-md border border-border px-3 text-xs font-medium text-muted-foreground hover:border-danger hover:text-danger disabled:opacity-50">
          {t("withdraw")}
        </button>
      ) : null}
      <StakeFold fold={Boolean(compact)} open={stake > 0} label={t("stakeLabel")} amount={stake > 0 ? String(stake) : ""}>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-muted-foreground">{t("stakeLabel")}</span>
        {chips.map((c) => (
          <button
            key={c}
            type="button"
            disabled={busy || (!pick && c > 0)}
            onClick={() => (pick ? send(pick, c) : setStake(c))}
            aria-pressed={stake === c}
            className={cn("h-10 rounded-md border px-2.5 text-xs tabular-nums transition-colors disabled:opacity-50", stake === c ? "border-mustard bg-mustard/15" : "border-border hover:border-mustard")}
          >
            {c === 0 ? t("noStake") : c === max && c > 250 ? t("allIn", { n: c }) : c}
          </button>
        ))}
        <span className="ml-auto text-xs text-muted-foreground tabular-nums">{t("available", { n: available })}</span>
      </div>
      <form
        className="flex flex-wrap items-center gap-2 text-sm"
        onSubmit={(e) => {
          e.preventDefault();
          const n = Math.min(max, Math.max(0, Math.floor(Number(typed))));
          if (!Number.isFinite(n) || typed.trim() === "") return;
          setTyped(String(n));
          if (pick) send(pick, n);
          else setStake(n);
        }}
      >
        <label htmlFor={`stake-${matchKey}`} className="text-muted-foreground">
          {t("stakeCustom")}
        </label>
        <input
          id={`stake-${matchKey}`}
          type="number"
          inputMode="numeric"
          min={0}
          max={max}
          step={1}
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          placeholder={String(stake || "")}
          disabled={busy}
          className="h-10 w-28 rounded-md border border-border bg-background px-2 text-sm tabular-nums"
        />
        <button type="submit" disabled={busy || typed.trim() === ""} className="h-10 rounded-md border border-mustard px-3 text-xs font-medium hover:bg-mustard/15 disabled:opacity-50">
          {t("stakeApply")}
        </button>
        {pick === null && stake > 0 && <span className="text-xs text-muted-foreground">{t("stakeReady", { n: stake })}</span>}
      </form>
      </StakeFold>
    </div>
  );
}

/** In a list of matches the stake controls start folded (a match was 270 px tall): one line "Stake" that opens them. Always in the page, folded or not. */
function StakeFold({ fold, open, label, amount, children }: { fold: boolean; open: boolean; label: string; amount: string; children: ReactNode }) {
  if (!fold) return <>{children}</>;
  return (
    <details open={open} className="group space-y-2">
      <summary className="flex min-h-10 cursor-pointer list-none items-center gap-2 text-xs text-muted-foreground hover:text-foreground [&::-webkit-details-marker]:hidden">
        <ChevronDown aria-hidden className="size-4 transition-transform group-open:rotate-180" />
        {label}
        {amount && <span className="font-medium text-mustard-text tabular-nums">{amount}</span>}
      </summary>
      <div className="space-y-2">{children}</div>
    </details>
  );
}
