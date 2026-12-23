import { Suspense } from "react";
import { autoSeo } from "@/core/site/seo";
import { getLocale, getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/common/empty-state";
import { redirect } from "@/i18n/navigation";
import { ForeverMine } from "@/games/wow/components/forever-mine";
import { CharacterSearch, WowSources } from "@/games/wow/components/wow-parts";
import { foreverPath, isRegion, parseCharacter } from "@/games/wow/model";

export async function generateMetadata() {
  return autoSeo("/wow/forever/personnage", (await getTranslations("Wow"))("foreverGoSheet"));
}

/** A WoW Forever search stays on Forever: a guild goes to its roster, a "name surname" to its sheet, anything else gets a hint here. */
async function Search({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  if (!q) return null;
  const r = typeof sp.region === "string" ? sp.region.toLowerCase() : "eu";
  const region = isRegion(r) ? r : "eu";
  const [t, locale] = await Promise.all([getTranslations("Wow"), getLocale()]);
  if (sp.type === "guilde") redirect({ href: `/wow/forever/guilde/${region}/${encodeURIComponent(q)}`, locale });
  const direct = parseCharacter(q, region);
  if (direct) redirect({ href: foreverPath(direct), locale });
  return <EmptyState>{t("foreverNeedsSurname")}</EmptyState>;
}

export default async function Page({ searchParams }: PageProps<"/[locale]/wow/forever/personnage">) {
  const t = await getTranslations("Wow");
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold tracking-tight">{t("foreverGoSheet")}</h1>
      <ForeverMine empty={t("foreverMineEmpty")} />
      <CharacterSearch forever />
      <Suspense fallback={<div className="h-16 animate-pulse rounded-xl bg-muted/60" />}>
        <Search searchParams={searchParams} />
      </Suspense>
      <WowSources />
    </div>
  );
}
