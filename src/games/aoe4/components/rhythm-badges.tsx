import { io } from "next/cache";
import { loadStartTimes } from "@/games/aoe4/gamification/load";
import { rhythmBadges } from "@/games/aoe4/gamification/rhythm";
import { BadgeGrid } from "./badge-grid";
import { getTranslations } from "next-intl/server";


/** Rhythm badges: when and how much the player plays, on the last weeks. */
export async function RhythmBadges({ profileIds }: { profileIds: number[] }) {
  const t = await getTranslations("Aoe4RhythmBadges");
  const { times } = await loadStartTimes(profileIds);
  // The badges depend on the current time: read it at request time, not while prerendering.
  await io();
  const badges = rhythmBadges(times, new Date());
  const earned = badges.filter((b) => b.earned).length;
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        {earned > 0 ? `${earned} badge${earned > 1 ? "s" : ""} de rythme en ce moment. ` : ""}
        {t("theyFollowWhenAndHow")}</p>
      <BadgeGrid badges={badges} />
    </div>
  );
}
