import { getLocale, getTranslations } from "next-intl/server";
import { PageBand } from "@/components/common/page-band";
import { Suspense } from "react";
import { Link } from "@/i18n/navigation";
import { seoMetadata } from "@/core/site/seo";
import { gameDay, num, type Lang } from "@/i18n/format";
import { getTournaments } from "@/games/pokemon/limitless/client";
import { PokemonSources } from "@/games/pokemon/components/sources";

export async function generateMetadata() {
  const [t, locale] = await Promise.all([getTranslations("Pokemon"), getLocale()]);
  return seoMetadata({ path: "/pokemon-champions/esport", locale, title: t("esportTitle"), description: t("esportIntro") });
}

export default function Esport() {
  return (
    <div className="space-y-6">
      <Header />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted/60" />}>
        <List />
      </Suspense>
      <PokemonSources limitless />
    </div>
  );
}

async function Header() {
  const t = await getTranslations("Pokemon");
  return (
    <header className="space-y-2">
      <PageBand tone="pkm" title={t("esportTitle")} />
      <p className="text-muted-foreground">{t("esportIntro")}</p>
    </header>
  );
}

async function List() {
  const [t, lang, list] = await Promise.all([getTranslations("Pokemon"), getLocale() as Promise<Lang>, getTournaments(150)]);
  if (!list) return <p className="text-muted-foreground">{t("limitlessDown")}</p>;
  const big = list.filter((x) => x.players >= 32);
  const shown = (big.length >= 5 ? big : list).slice(0, 40);
  return (
    <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
      {shown.map((x) => (
        <li key={x.id}>
          <Link href={`/pokemon-champions/esport/${x.id}`} className="flex flex-col gap-1 px-4 py-3 transition-colors hover:bg-muted/60 sm:flex-row sm:items-center sm:gap-3">
            {/* On a phone the name comes first and may wrap; date and player count sit under it. */}
            <span className="order-1 min-w-0 font-medium sm:order-2 sm:flex-1 sm:truncate">{x.name}</span>
            <span className="order-2 flex items-center justify-between gap-3 text-xs text-muted-foreground sm:contents">
              <span className="sm:order-1 sm:w-24 sm:shrink-0 sm:text-sm">{gameDay(x.date, lang)}</span>
              {x.format && <span className="hidden rounded-full bg-muted px-2 py-0.5 text-xs font-semibold sm:order-3 sm:inline">{x.format}</span>}
              <span className="font-mono tabular-nums sm:order-4 sm:w-24 sm:shrink-0 sm:text-right">{t("players", { n: num(x.players, lang) })}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
