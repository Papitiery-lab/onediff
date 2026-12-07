import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { seoMetadata } from "@/core/site/seo";
import { Link } from "@/i18n/navigation";
import type { Lang } from "@/i18n/format";
import { speciesByName, speciesName } from "@/games/pokemon/dex";
import { CopyButton } from "@/games/pokemon/components/copy-button";
import { SaveReferenceTeam } from "@/games/pokemon/components/save-reference-team";
import { MonSprite } from "@/games/pokemon/components/marks";
import { PokemonSources } from "@/games/pokemon/components/sources";
import { getReplicaTeams } from "@/games/pokemon/replica/client";
import { VICTORY_ROAD_REPLICA } from "@/games/pokemon/replica/victoryroad";

export async function generateMetadata() {
  const [t, locale] = await Promise.all([getTranslations("Pokemon"), getLocale()]);
  return seoMetadata({ path: "/pokemon-champions/equipes", locale, title: t("replicaTitle"), description: t("replicaIntro") });
}

export default function Teams() {
  return (
    <div className="space-y-6">
      <Header />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted/60" />}>
        <List />
      </Suspense>
      <PokemonSources replica />
    </div>
  );
}

async function Header() {
  const t = await getTranslations("Pokemon");
  return (
    <header className="space-y-2">
      <h1 className="text-4xl font-semibold tracking-tight">{t("replicaTitle")}</h1>
      <p className="text-muted-foreground">{t("replicaIntro")}</p>
      <p className="text-sm text-muted-foreground">{t("replicaHow")}</p>
    </header>
  );
}

async function List() {
  const [t, lang, page] = await Promise.all([getTranslations("Pokemon"), getLocale() as Promise<Lang>, getReplicaTeams()]);
  if (!page) return <p className="text-muted-foreground">{t("replicaDown")}</p>;
  return (
    <div className="space-y-8">
      {page.sections.map((sec) => (
        <section key={sec.title} className="space-y-3">
          <h2 className="text-2xl font-bold tracking-tight">{sec.title}</h2>
          <ul className="space-y-2">
            {sec.teams.slice(0, 24).map((tm) => (
              <li key={`${tm.code}-${tm.player}-${tm.event}`} className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-border bg-card px-4 py-3">
                <span className="min-w-0 basis-56 flex-1">
                  <span className="block truncate font-semibold">{tm.player}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {tm.eventUrl ? <a className="underline underline-offset-2" href={tm.eventUrl}>{tm.event}</a> : tm.event} · {tm.result} · {tm.date}
                  </span>
                </span>
                <span className="flex items-center">
                  {tm.mons.map((n, i) => {
                    const sp = speciesByName(n);
                    return sp ? (
                      <Link key={i} href={`/pokemon-champions/pokemon/${sp.id}`} title={speciesName(sp, lang)}>
                        <MonSprite species={sp} size={40} />
                      </Link>
                    ) : (
                      <span key={i} className="px-1 text-xs">{n}</span>
                    );
                  })}
                </span>
                <span className="flex items-center gap-2">
                  <code className="rounded-md bg-muted px-2 py-1 font-mono text-sm tracking-wider">{tm.code}</code>
                  <CopyButton text={tm.code} label={t("copyCode")} done={t("codeCopied")} />
                  <SaveReferenceTeam name={`${tm.player} · ${tm.event}`} code={tm.code} species={tm.mons.map((n) => speciesByName(n)?.id).filter((x): x is string => !!x)} />
                  {tm.paste && (
                    <a className="text-xs font-medium text-brand-text hover:underline" href={tm.paste}>{t("showdownPaste")}</a>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <p className="text-xs text-muted-foreground">
        {t("replicaCredit")}{" "}
        <a className="underline underline-offset-2" href={VICTORY_ROAD_REPLICA}>Victory Road</a>
      </p>
    </div>
  );
}
