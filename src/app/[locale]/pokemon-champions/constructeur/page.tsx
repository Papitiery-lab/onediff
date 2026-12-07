import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { seoMetadata } from "@/core/site/seo";
import { speciesById } from "@/games/pokemon/dex";
import { PokemonSources } from "@/games/pokemon/components/sources";
import { TeamBuilder } from "@/games/pokemon/components/team-builder";

export async function generateMetadata() {
  const [t, locale] = await Promise.all([getTranslations("Pokemon"), getLocale()]);
  return seoMetadata({ path: "/pokemon-champions/constructeur", locale, title: t("builderTitle"), description: t("builderIntro") });
}

export default function Builder({ searchParams }: PageProps<"/[locale]/pokemon-champions/constructeur">) {
  return (
    <div className="space-y-6">
      <Header />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted/60" />}>
        <Body searchParams={searchParams} />
      </Suspense>
      <PokemonSources />
    </div>
  );
}

async function Header() {
  const t = await getTranslations("Pokemon");
  return (
    <header className="space-y-2">
      <h1 className="text-4xl font-semibold tracking-tight">{t("builderTitle")}</h1>
      <p className="text-muted-foreground">{t("builderIntro")}</p>
    </header>
  );
}

async function Body({ searchParams }: { searchParams: PageProps<"/[locale]/pokemon-champions/constructeur">["searchParams"] }) {
  const sp = await searchParams;
  const add = typeof sp.add === "string" && speciesById(sp.add) ? sp.add : undefined;
  return <TeamBuilder initialAdd={add} />;
}
