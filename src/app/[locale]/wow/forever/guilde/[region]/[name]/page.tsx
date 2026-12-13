import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/common/empty-state";
import { Link } from "@/i18n/navigation";
import type { Lang } from "@/i18n/format";
import { getForeverGuild, getRaceNames } from "@/games/wow/blizzard";
import { isRegion } from "@/games/wow/model";
import { ClassIcon } from "@/games/wow/components/class-icon";
import { FavoriteButton } from "@/games/wow/components/favorites";
import { WowSources } from "@/games/wow/components/wow-parts";

export async function generateMetadata({ params }: PageProps<"/[locale]/wow/forever/guilde/[region]/[name]">) {
  return { title: decodeURIComponent((await params).name) };
}

async function GuildPage({ params }: { params: Promise<{ region: string; name: string }> }) {
  const { region, name: rawName } = await params;
  if (!isRegion(region)) notFound();
  const name = decodeURIComponent(rawName);
  const [t, lang] = await Promise.all([getTranslations("Wow"), getLocale() as Promise<Lang>]);
  const loc = lang === "fr" ? "fr_FR" : "en_GB";
  const [g, races] = await Promise.all([getForeverGuild(region, name, loc), getRaceNames(loc)]);
  if (!g)
    return (
      <div className="space-y-4">
        <EmptyState>{t("guildNotFound")}</EmptyState>
        <Link href="/wow/forever/guilde" className="text-sm font-medium text-brand-text hover:underline">
          {t("guildSearch")}
        </Link>
      </div>
    );
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{g.name}</h1>
        <p className="text-muted-foreground">{[region.toUpperCase(), "Forever", g.faction, t("guildMembers", { n: g.members })].filter(Boolean).join(" · ")}</p>
        <div className="mt-3">
          <FavoriteButton fav={{ href: `/wow/forever/guilde/${region}/${encodeURIComponent(name)}`, label: `<${g.name}>`, sub: `Forever · ${region.toUpperCase()}` }} />
        </div>
      </header>
      {g.roster.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-lg font-semibold">{t("guildRoster")}</h2>
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {g.roster.slice(0, 300).map((m) => (
              <li key={m.slug}>
                <Link href={`/wow/forever/${region}/${encodeURIComponent(m.slug)}`} className="flex items-center gap-2.5 rounded-lg border border-border bg-card px-3 py-2 text-sm transition hover:border-brand">
                  {m.cls ? <Suspense fallback={<span className="size-7 shrink-0" />}><ClassIcon cls={m.cls} size={28} /></Suspense> : <span className="size-7 shrink-0" />}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{m.name}</span>
                    <span className="block truncate text-xs text-muted-foreground">{[m.cls, m.raceId ? races[m.raceId] : null, m.faction ? m.faction.charAt(0) + m.faction.slice(1).toLowerCase() : null].filter(Boolean).join(" · ")}</span>
                  </span>
                  <span className="shrink-0 text-right text-xs text-muted-foreground">
                    <span className="block">{m.rank === 0 ? `★ ${t("guildMaster")}` : t("guildGrade", { n: m.rank })}</span>
                    <span className="block score">{m.level}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <WowSources />
    </div>
  );
}

export default function Page(props: PageProps<"/[locale]/wow/forever/guilde/[region]/[name]">) {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted/60" />}>
      <GuildPage params={props.params} />
    </Suspense>
  );
}
