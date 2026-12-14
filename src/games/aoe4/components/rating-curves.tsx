import { getTranslations } from "next-intl/server";
import { getPlayerGames } from "@/games/aoe4/aoe4world/client";
import { pointsFromGames } from "@/games/aoe4/aoe4world/rating-history";
import { MmrSteps } from "./mmr-steps";

const LADDERS = ["rm_solo", "rm_team"] as const;

/**
 * Ranking points of the latest ranked games, solo and team (Martin, 14/12: "un graphique d'augmentation du MMR
 * et/ou des classements" on the progress page; the staircase only lived on the Games tab). Points, not MMR:
 * they are what the game shows; this season only. A ladder with fewer than two rated games is left out.
 */
export async function RatingCurves({ id }: { id: number }) {
  const t = await getTranslations("Aoe4Progress");
  const lists = await Promise.all(LADDERS.map((l) => getPlayerGames(id, { limit: 50, leaderboard: l }).catch(() => ({ games: [] }))));
  // The current season only: points start over at each new season, a jump across two seasons would mean nothing.
  const season = (games: { season?: number }[]) => Math.max(0, ...games.map((g) => g.season ?? 0));
  const curves = LADDERS.map((l, i) => {
    const s = season(lists[i].games);
    return { ladder: l, points: pointsFromGames(lists[i].games.filter((g) => !s || g.season === s), id).slice(-30) };
  }).filter((c) => c.points.length >= 2);
  if (!curves.length) return <p className="text-sm text-muted-foreground">{t("ratingCurvesEmpty")}</p>;
  return (
    <div className={curves.length > 1 ? "grid gap-3 lg:grid-cols-2" : ""}>
      {curves.map((c) => (
        <MmrSteps key={c.ladder} points={c.points} label={t("ratingCurve", { ladder: c.ladder === "rm_team" ? "team" : "solo" })} />
      ))}
    </div>
  );
}
