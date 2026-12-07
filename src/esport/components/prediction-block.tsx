import { getTranslations } from "next-intl/server";
import { currentUser } from "@/core/account/current";
import { hasDatabase } from "@/core/db";
import { votingState } from "@/core/predictions/scoring";
import { picksIn, wallet } from "@/core/predictions/store";
import type { Match } from "@/esport/liquipedia/tournament";
import { Link } from "@/i18n/navigation";
import { PredictButtons } from "./predict";

/** The vote block of a match page: buttons while the match is open, the player's own vote and result afterwards. */
export async function PredictionBlock({ tournament, m, now }: { tournament: string; m: Match; now: number }) {
  if (!hasDatabase()) return null;
  const [t, c] = await Promise.all([getTranslations("Predictions"), currentUser()]);
  const state = votingState(m, now);
  const mine = c ? (await picksIn(c.db, c.user.id, "aoe4", tournament)).get(m.key) ?? null : null;
  const w = c ? await wallet(c.db, c.user.id) : null;
  if (state === "unknown" && !mine) return null;
  if (state !== "open" && !mine) return null;

  return (
    <section className="min-w-0 space-y-2">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-semibold">{t("title")}</h2>
        <Link href="/aoe4/esport/pronostics" className="text-xs text-brand-text hover:underline">
          {t("ranking")} →
        </Link>
      </div>
      {state === "open" ? (
        <>
          <p className="text-sm text-muted-foreground">{t("pitch")}</p>
          <PredictButtons tournament={tournament} matchKey={m.key} sides={[m.opponents[0]!, m.opponents[1]!]} initial={mine?.pick ?? null} initialStake={mine?.stake ?? 0} available={w?.available ?? 0} signedIn={Boolean(c)} />
        </>
      ) : (
        mine && (
          <p className="text-sm">
            {t("yourPick", { name: mine.pickName })}{" "}
            {mine.status === "won" && (
              <span className="font-medium text-success">{mine.stake > 0 ? t("wonBet", { points: mine.points, coins: mine.payout - mine.stake }) : t("won", { points: mine.points })}</span>
            )}
            {mine.status === "lost" && <span className="text-muted-foreground">{mine.stake > 0 ? t("lostBet", { coins: mine.stake }) : t("lost")}</span>}
            {mine.status === "void" && <span className="text-muted-foreground">{t("void")}</span>}
            {mine.status === "pending" && <span className="text-muted-foreground">{mine.stake > 0 ? t("pendingBet", { coins: mine.stake }) : t("pending")}</span>}
          </p>
        )
      )}
    </section>
  );
}
