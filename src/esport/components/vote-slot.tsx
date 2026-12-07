import { cache } from "react";
import { getTranslations } from "next-intl/server";
import { currentUser } from "@/core/account/current";
import { hasDatabase } from "@/core/db";
import type { PredGame, PredMatch } from "@/core/predictions/games";
import { votingState } from "@/core/predictions/scoring";
import { picksIn, wallet } from "@/core/predictions/store";
import { cn } from "@/lib/utils";
import { PredictButtons } from "./predict";

/** Votes and wallet of the signed-in player in a tournament, read once per request however many matches show. */
const votesOf = cache(async (game: string, tournament: string) => {
  const c = await currentUser();
  if (!c) return null;
  const [picks, w] = await Promise.all([picksIn(c.db, c.user.id, game, tournament), wallet(c.db, c.user.id)]);
  return { picks, available: w.available };
});

/** The vote strip under a match of a list: buttons while it is open, the player's own vote and result afterwards. */
export async function VoteSlot({ game, tournament, match, now, className }: { game: PredGame; tournament: string; match: PredMatch; now: number; className?: string }) {
  if (!hasDatabase()) return null;
  const state = votingState(match, now);
  const v = await votesOf(game, tournament);
  const mine = v?.picks.get(match.key) ?? null;
  if (state !== "open" && !mine) return null;
  const t = await getTranslations("Predictions");
  if (state !== "open" && mine)
    return (
      <p className={cn("border-t border-border px-4 py-1.5 text-xs text-muted-foreground", className)}>
        {t("yourPick", { name: mine.pickName })}{" "}
        {mine.status === "won" && <span className="font-medium text-success">{mine.stake > 0 ? t("wonBet", { points: mine.points, coins: mine.payout - mine.stake }) : t("won", { points: mine.points })}</span>}
        {mine.status === "lost" && <span>{mine.stake > 0 ? t("lostBet", { coins: mine.stake }) : t("lost")}</span>}
        {mine.status === "void" && <span>{t("void")}</span>}
        {mine.status === "pending" && <span>{mine.stake > 0 ? t("pendingBet", { coins: mine.stake }) : t("pending")}</span>}
      </p>
    );
  return (
    <div className={cn("border-t border-border", className)}>
      <PredictButtons
        compact
        game={game}
        tournament={tournament}
        matchKey={match.key}
        sides={[match.opponents[0]!, match.opponents[1]!]}
        initial={mine?.pick ?? null}
        initialStake={mine?.stake ?? 0}
        available={v?.available ?? 0}
        signedIn={Boolean(v)}
      />
    </div>
  );
}
