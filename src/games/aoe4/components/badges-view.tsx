import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { BadgeShowcase } from "@/games/aoe4/components/badge-showcase";
import { CivMasteries } from "@/games/aoe4/components/civ-masteries";
import { GamificationHelp } from "@/games/aoe4/components/gamification-help";
import { MetaBadges } from "@/games/aoe4/components/meta-badges";
import { RhythmBadges } from "@/games/aoe4/components/rhythm-badges";
import { StyleBadges } from "@/games/aoe4/components/style-badges";

/**
 * Every badge of a player on one page (Martin, 22/12: "avoir accès dans un menu à tous les badges du joueur
 * qu'on cherche"): the best ones first, then play style, masteries, rhythm and meta. `own`: the signed-in
 * player's accounts added up, whose style tiers are kept in the 1DIFF account.
 */
export async function BadgesView({ ids, own = false }: { ids: number[]; own?: boolean }) {
  const t = await getTranslations("Aoe4Progress");
  const wait = (text: string) => <p className="animate-pulse text-sm text-muted-foreground">{text}</p>;
  return (
    <>
      <Suspense fallback={wait("…")}>
        <BadgeShowcase profileIds={ids} own={own} href="#style" />
      </Suspense>
      <section id="style" className="scroll-mt-24 space-y-3">
        <h2 className="text-lg font-semibold">{t(own ? "yourPlayStyle" : "playStyle")}</h2>
        <Suspense fallback={wait(t("readingYourLatestGames"))}>
          <StyleBadges profileIds={ids} own={own} />
        </Suspense>
      </section>
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">{t("civilizationMasteries")}</h2>
        <Suspense fallback={wait(t("computingYourMasteries"))}>
          <CivMasteries profileIds={ids} />
        </Suspense>
      </section>
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">{t(own ? "yourRhythm" : "rhythm")}</h2>
        <Suspense fallback={wait(t("readingYourPlaySchedule"))}>
          <RhythmBadges profileIds={ids} />
        </Suspense>
      </section>
      <Suspense fallback={null}>
        <MetaBadges profileIds={ids} />
      </Suspense>
      <GamificationHelp />
    </>
  );
}
