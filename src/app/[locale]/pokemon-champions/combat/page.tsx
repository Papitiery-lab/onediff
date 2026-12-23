import { Suspense } from "react";
import { PageBand } from "@/components/common/page-band";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages, getTranslations } from "next-intl/server";
import { seoMetadata } from "@/core/site/seo";
import { PokemonSources } from "@/games/pokemon/components/sources";
import { TeamBattle } from "@/games/pokemon/components/team-battle";
import { arenaReferences } from "@/games/pokemon/arena/references";
import { currentUser } from "@/core/account/current";

export async function generateMetadata() {
  const [t, locale] = await Promise.all([getTranslations("Pokemon"), getLocale()]);
  return seoMetadata({ path: "/pokemon-champions/combat", locale, title: t("arenaTitle"), description: t("arenaIntro") });
}

export default function TeamBattlePage({ searchParams }: PageProps<"/[locale]/pokemon-champions/combat">) {
  return (
    <div className="space-y-6">
      <Header />
      <Suspense fallback={<div className="h-72 animate-pulse rounded-xl bg-muted/60" />}>
        <Body searchParams={searchParams} />
      </Suspense>
      <PokemonSources smogon replica />
    </div>
  );
}

async function Header() {
  const t = await getTranslations("Pokemon");
  return (
    <header className="space-y-2">
      <PageBand tone="pkm" title={t("arenaTitle")} />
      <p className="text-muted-foreground">{t("arenaIntro")}</p>
    </header>
  );
}

/** The reference teams, the page's texts and whether the visitor is signed in (battles between players need it). */
async function Body({ searchParams }: { searchParams: PageProps<"/[locale]/pokemon-champions/combat">["searchParams"] }) {
  const [references, messages, user, sp] = await Promise.all([arenaReferences(), getMessages(), currentUser().catch(() => null), searchParams]);
  const opp = typeof sp.opp === "string" && references.some((r) => r.id === `r-${sp.opp}`) ? `r-${sp.opp}` : undefined;
  // The battle screen's texts go to this page only, not to every page of the site.
  return (
    <NextIntlClientProvider messages={{ PokemonArena: messages.PokemonArena }}>
      <TeamBattle references={references} signedIn={!!user} initialOpp={opp} />
    </NextIntlClientProvider>
  );
}
