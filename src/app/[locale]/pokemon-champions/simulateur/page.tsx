import { Suspense } from "react";
import { PageBand } from "@/components/common/page-band";
import { getLocale, getTranslations } from "next-intl/server";
import { seoMetadata } from "@/core/site/seo";
import { speciesById, toId } from "@/games/pokemon/dex";
import { BattleSimulator } from "@/games/pokemon/components/battle-simulator";
import { PokemonSources } from "@/games/pokemon/components/sources";
import { getMeta } from "@/games/pokemon/stats/client";

export async function generateMetadata() {
  const [t, locale] = await Promise.all([getTranslations("Pokemon"), getLocale()]);
  return seoMetadata({ path: "/pokemon-champions/simulateur", locale, title: t("simTitle"), description: t("simIntro") });
}

export default function Simulator({ searchParams }: PageProps<"/[locale]/pokemon-champions/simulateur">) {
  return (
    <div className="space-y-6">
      <Header />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted/60" />}>
        <Body searchParams={searchParams} />
      </Suspense>
      <PokemonSources smogon />
    </div>
  );
}

async function Header() {
  const t = await getTranslations("Pokemon");
  return (
    <header className="space-y-2">
      <PageBand tone="pkm" title={t("simTitle")} />
      <p className="text-muted-foreground">{t("simIntro")}</p>
    </header>
  );
}

/** `?a=garchomp&b=incineroar` picks the two Pokémon; otherwise the two most played of the ladder. */
async function Body({ searchParams }: { searchParams: PageProps<"/[locale]/pokemon-champions/simulateur">["searchParams"] }) {
  const sp = await searchParams;
  const meta = await getMeta();
  const top = (meta?.mons ?? []).map((m) => toId(m.name)).filter((id) => speciesById(id) && !speciesById(id)!.mega);
  const pick = (v: unknown, fallback: string) => (typeof v === "string" && speciesById(v) ? v : fallback);
  const a = pick(sp.a, top[0] ?? "garchomp");
  const b = pick(sp.b, top.find((x) => x !== a) ?? "incineroar");
  return <BattleSimulator initial={[a, b]} />;
}
