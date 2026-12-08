import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { BracketTabs, parseBracket, PvpGuide } from "@/games/wow/components/pvp-tiers";
import { WowSources } from "@/games/wow/components/wow-parts";

export async function generateMetadata() {
  return { title: (await getTranslations("Wow"))("pvpTitle") };
}

export default async function Page(props: PageProps<"/[locale]/wow/guides/pvp">) {
  const [t, sp] = await Promise.all([getTranslations("Wow"), props.searchParams]);
  const bracket = parseBracket(sp.mode);
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-4xl font-semibold tracking-tight">{t("pvpTitle")}</h1>
        <p className="max-w-prose text-muted-foreground">{t("pvpIntro")}</p>
      </header>
      <BracketTabs base="/wow/guides/pvp" bracket={bracket} />
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted/60" />}>
        <PvpGuide bracket={bracket} />
      </Suspense>
      <WowSources />
    </div>
  );
}
