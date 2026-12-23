/* eslint-disable @next/next/no-img-element -- Raider.io avatars */
import { classLabel, realmLabel } from "@/games/wow/classes";
import { autoSeo } from "@/core/site/seo";
import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { Link, redirect } from "@/i18n/navigation";
import { EmptyState } from "@/components/common/empty-state";
import { MyCharacters } from "@/games/wow/components/my-characters";
import { FavoriteList } from "@/games/wow/components/favorites";
import { CharacterSearch, NotFoundHelp, WowSources } from "@/games/wow/components/wow-parts";
import { characterPath, foreverPath, isForeverUrl, isRegion, parseCharacter } from "@/games/wow/model";
import { searchCharacters } from "@/games/wow/raiderio";

export async function generateMetadata() {
  return autoSeo("/wow/personnage", (await getTranslations("Wow"))("characterTitle"));
}

async function Search({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  if (!q) return null;
  const r = typeof sp.region === "string" ? sp.region.toLowerCase() : "eu";
  const region = isRegion(r) ? r : "eu";
  const forever = sp.version === "forever" || isForeverUrl(q);
  const [t, locale] = await Promise.all([getTranslations("Wow"), getLocale()]);
  // "name-realm", "name surname" or an armory address: straight to the sheet.
  const direct = parseCharacter(q, region);
  if (direct) redirect({ href: forever ? foreverPath(direct) : characterPath(direct), locale });
  if (forever) return <EmptyState>{t("foreverNeedsSurname")}</EmptyState>;
  // A pseudo alone: every character of that name, from Raider.io.
  const hits = await searchCharacters(q);
  if (hits === null) return <EmptyState>{t("rioDown")}</EmptyState>;
  const mine = typeof sp.region === "string" ? hits.filter((h) => h.region === region) : hits;
  const list = mine.length > 0 ? mine : hits;
  if (list.length === 1) redirect({ href: characterPath({ region: list[0].region as typeof region, realm: list[0].realmSlug, name: list[0].name }), locale });
  if (list.length === 0) return <NotFoundHelp message={t("noHit", { q })} name={q} />;
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">{t("hitsTitle", { n: list.length, q })}</h2>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((h) => (
          <li key={`${h.region}-${h.realmSlug}-${h.name}`}>
            <Link href={characterPath({ region: h.region as typeof region, realm: h.realmSlug, name: h.name })} className="flex items-center gap-3 rounded-xl border border-border bg-card p-3 transition-colors hover:border-brand/60">
              {h.thumbnail ? <img src={h.thumbnail} alt="" width={44} height={44} className="size-11 rounded-lg" /> : <span className="size-11 rounded-lg bg-muted" />}
              <span className="min-w-0">
                <span className="block truncate font-medium">{h.name}</span>
                <span className="block truncate text-sm text-muted-foreground">
                  {realmLabel(h.realm)} · {h.region.toUpperCase()} · {classLabel(h.cls, locale)}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default async function Page({ searchParams }: PageProps<"/[locale]/wow/personnage">) {
  const t = await getTranslations("Wow");
  return (
    <section className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-4xl font-semibold tracking-tight">{t("characterTitle")}</h1>
        <p className="max-w-prose text-muted-foreground">{t("characterIntro")}</p>
      </header>
      <CharacterSearch />
      <p className="mx-auto max-w-[1040px] text-sm text-muted-foreground">{t("searchHint")}</p>
      <MyCharacters />
      <FavoriteList />
      <Suspense fallback={<div className="h-24 animate-pulse rounded-xl bg-muted/60" />}>
        <Search searchParams={searchParams} />
      </Suspense>
      <WowSources />
    </section>
  );
}
