import { Suspense } from "react";
import { autoSeo } from "@/core/site/seo";
import { GameDayTip, CreatorOpinions } from "@/core/tips/creator-tips";
import { getTranslations } from "next-intl/server";
import { BracketTabs, FloorTabs, parseBracket, parseFloor, PvpTiers } from "@/games/wow/components/pvp-tiers";
import { WowSources } from "@/games/wow/components/wow-parts";

export async function generateMetadata() {
  return autoSeo("/wow/pvp/tier-list", (await getTranslations("Wow"))("pvpTierTitle"));
}

async function Body({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [t, sp] = await Promise.all([getTranslations("Wow"), searchParams]);
  const bracket = parseBracket(sp.mode);
  const floor = parseFloor(sp.min);
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-3xl font-semibold tracking-tight">{t("pvpTierTitle")}</h1>
        <p className="max-w-prose text-muted-foreground">{t("pvpTierIntro")}</p>
      </header>
      <BracketTabs base="/wow/pvp/tier-list" bracket={bracket} />
      <FloorTabs base="/wow/pvp/tier-list" bracket={bracket} floor={floor} />
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted/60" />}>
        <PvpTiers bracket={bracket} floor={floor} />
      </Suspense>
      <CreatorOpinions game="wow" tags={["pvp"]} limit={6} />
      <WowSources />
    </div>
  );
}

export default function Page(props: PageProps<"/[locale]/wow/pvp/tier-list">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted/60" />}>
      <Body searchParams={props.searchParams} />
    </Suspense>
  );
}
