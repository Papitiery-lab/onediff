import { getTranslations } from "next-intl/server";
import { MASTERY_LADDER } from "@/games/aoe4/gamification/mastery";
import { MasteryBadge } from "./mastery-badge";

/** "How it works" for masteries and style badges, folded by default. */
export async function GamificationHelp() {
  const tx = await getTranslations("Aoe4GamiHelp");
  const t = await getTranslations("Aoe4Gamification");
  return (
    <details className="rounded-xl border bg-card p-4 text-sm">
      <summary className="cursor-pointer font-medium">{tx("howItWorks")}</summary>
      <div className="mt-3 space-y-4 text-muted-foreground">
        <div className="space-y-2">
          <p className="font-medium text-foreground">{tx("civilizationMasteries")}</p>
          <p>
            {tx("aMasteryMeasuresYourLoyalty")}</p>
          <ul className="flex flex-wrap gap-4">
            {MASTERY_LADDER.tiers.map((t) => (
              <li key={t.key} className="flex items-center gap-2">
                <MasteryBadge tier={t.key} size={24} />
                <span>
                  {t.label.fr} : {t.min} {tx("games")}</span>
              </li>
            ))}
          </ul>
          <p>
            {tx("afterConquerorANewLevel")}{" "}{MASTERY_LADDER.topStep} {tx("gamesConquerorIiIiiA")}</p>
        </div>
        <div className="space-y-2">
          <p className="font-medium text-foreground">{tx("styleBadges")}</p>
          <p>
            {tx("2TcBoomerFastCastle")}</p>
        </div>
        <div className="space-y-2">
          <p className="font-medium text-foreground">{tx("rhythmBadges")}</p>
          <p>
            {tx("theyLookAtWhenAnd")}</p>
        </div>
        <div className="space-y-2">
          <p className="font-medium text-foreground">{tx("badgesOfTheWeek")}</p>
          <p>
            {tx("progressIsEarnedEveryWeek")}</p>
        </div>
        <div className="space-y-2">
          <p className="font-medium text-foreground">{tx("leagues")}</p>
          <p>
            {tx("everyNewLeagueReachedIn")}</p>
        </div>
        <div className="space-y-2">
          <p className="font-medium text-foreground">{tx("playHabits")}</p>
          <p>
            {tx("gapFreeProductionVillagersOn")}</p>
        </div>
        <div className="space-y-2">
          <p className="font-medium text-foreground">{t("helpMetaTitle")}</p>
          <p>{t("helpMeta")}</p>
        </div>
        <div className="space-y-2">
          <p className="font-medium text-foreground">{tx("andComparedWithOtherPlayers")}</p>
          <p>
            {tx("soonEachMasteryWillAlso")}</p>
        </div>
      </div>
    </details>
  );
}
