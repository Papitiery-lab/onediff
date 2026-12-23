import { Suspense } from "react";
import { PageBand } from "@/components/common/page-band";
import { getLocale, getTranslations } from "next-intl/server";
import { seoMetadata } from "@/core/site/seo";
import { speciesById, speciesByName } from "@/games/pokemon/dex";
import { PokemonSources } from "@/games/pokemon/components/sources";
import { TeamBuilder } from "@/games/pokemon/components/team-builder";
import { buildPartners } from "@/games/pokemon/partners";
import { getReplicaTeams } from "@/games/pokemon/replica/client";
import { getMeta } from "@/games/pokemon/stats/client";
import { importTeam } from "@/games/pokemon/showdown";
import { decodeTeam } from "@/games/pokemon/team-check";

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
      <PageBand tone="pkm" title={t("builderTitle")} />
      <p className="text-muted-foreground">{t("builderIntro")}</p>
    </header>
  );
}

async function Body({ searchParams }: { searchParams: PageProps<"/[locale]/pokemon-champions/constructeur">["searchParams"] }) {
  const [sp, meta, replica] = await Promise.all([searchParams, getMeta(), getReplicaTeams()]);
  const add = typeof sp.add === "string" && speciesById(sp.add) ? sp.add : undefined;
  // Who goes well with whom: the ladder's teammates, else the reference teams.
  const partners = buildPartners(meta, (replica?.sections ?? []).flatMap((s) => s.teams.map((t) => t.mons)));
  // The most played Pokémon of the month, else the ones most seen in the reference teams.
  const popular = meta?.mons.length
    ? { month: meta.month, list: meta.mons.flatMap((m) => { const id = speciesByName(m.name)?.id; return id ? [{ id, usage: m.usage }] : []; }).slice(0, 36) }
    : undefined;
  // A shared team: the link carries the Showdown export, read here with the same parser as the import box.
  const shared = typeof sp.team === "string" && sp.team.length < 6000 ? decodeTeam(sp.team) : null;
  const initialTeam = shared ? importTeam(shared).slice(0, 6) : undefined;
  return <TeamBuilder initialAdd={add} initialTeam={initialTeam} partners={partners} popular={popular} />;
}
