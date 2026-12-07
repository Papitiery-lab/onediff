import { getLocale, getTranslations } from "next-intl/server";
import { getPlayer } from "@/games/aoe4/aoe4world/client";
import { rankLevelLabel } from "@/games/aoe4/aoe4world/stats";
import { AOE4_LADDERS, ladderPeak } from "@/games/aoe4/gamification/leagues";
import { RankBadge } from "./rank-badge";

/** Best league reached on each ranked ladder, over all the player's accounts and seasons (Martin, 07/12/2026). */
export async function LeagueCards({ profileIds }: { profileIds: number[] }) {
  const [t, locale, players] = await Promise.all([getTranslations("Aoe4Habits"), getLocale(), Promise.all(profileIds.map((id) => getPlayer(id).catch(() => null)))]);
  const lang = locale === "en" ? "en" : "fr";
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">{t("leaguesLead")}</p>
      <ul className="grid gap-3 sm:grid-cols-2">
        {AOE4_LADDERS.map((ladder) => {
          const step = ladderPeak(players, ladder);
          const level = step ? step.replace("-", "_") : null;
          return (
            <li key={ladder} className="flex items-center gap-4 rounded-xl border bg-card p-4">
              <RankBadge level={level} size={52} label={false} />
              <div>
                <p className="text-xs text-muted-foreground">{t(`ladder.${ladder}`)}</p>
                <p className="font-semibold">{level ? t("bestLeague", { league: rankLevelLabel(level, lang) ?? level }) : t("unranked")}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
