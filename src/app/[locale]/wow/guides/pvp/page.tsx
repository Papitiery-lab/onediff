import { Suspense } from "react";
import { autoSeo } from "@/core/site/seo";
import { getTranslations } from "next-intl/server";
import { BracketTabs, parseBracket, PvpGuide } from "@/games/wow/components/pvp-tiers";
import { WowSources } from "@/games/wow/components/wow-parts";

export async function generateMetadata() {
  return autoSeo("/wow/guides/pvp", (await getTranslations("Wow"))("pvpTitle"));
}

async function Body({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [t, sp] = await Promise.all([getTranslations("Wow"), searchParams]);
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

export default function Page(props: PageProps<"/[locale]/wow/guides/pvp">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted/60" />}>
      <Body searchParams={props.searchParams} />
    </Suspense>
  );
}
