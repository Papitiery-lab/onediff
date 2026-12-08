import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { FilterLinks } from "@/components/common/filter-links";
import { seoMetadata } from "@/core/site/seo";
import { type Lang } from "@/i18n/format";
import { RaceMark } from "@/games/sc2/components/marks";
import { EntryIcon } from "@/games/sc2/components/entry-icon";
import { Sc2Sources } from "@/games/sc2/components/sources";
import { entriesOf, entryName, isSc2Race, SC2_RACES, type Sc2Entry, type Sc2Race } from "@/games/sc2/data/units";

export async function generateMetadata() {
  const [t, locale] = await Promise.all([getTranslations("Sc2"), getLocale()]);
  return seoMetadata({ path: "/sc2/encyclopedie", locale, title: t("encyclopediaTitle"), description: t("baseValues") });
}

async function Grid({ title, list }: { title: string; list: Sc2Entry[] }) {
  const [t, lang] = await Promise.all([getTranslations("Sc2"), getLocale() as Promise<Lang>]);
  return (
    <section className="space-y-3">
      <h2 className="text-2xl font-bold tracking-tight">{title}</h2>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
        {list.map((e) => (
          <li key={e.id}>
            <Link
              href={`/sc2/encyclopedie/${e.id}`}
              className="flex h-full items-center gap-3 rounded-xl border border-border bg-card px-3 py-2.5 transition-colors hover:border-info/60"
            >
              <EntryIcon entry={e} name={entryName(e, lang)} className="size-12 text-xs" />
              <span className="min-w-0 [overflow-wrap:anywhere]">
              <span className="block font-semibold">{entryName(e, lang)}</span>
              <span className="block font-mono text-xs text-muted-foreground tabular-nums">
                {e.minerals}/{e.gas}
                {e.supply > 0 && ` · ${e.supply}`}
                {e.time > 0 && ` · ${t("seconds", { n: e.time })}`}
              </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function Sc2Encyclopedia({ searchParams }: PageProps<"/[locale]/sc2/encyclopedie">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted/60" />}>
      <Body searchParams={searchParams} />
    </Suspense>
  );
}

async function Body({ searchParams }: { searchParams: PageProps<"/[locale]/sc2/encyclopedie">["searchParams"] }) {
  const sp = await searchParams;
  const race: Sc2Race = isSc2Race(sp.race) ? sp.race : "terran";
  const t = await getTranslations("Sc2");
  return (
    <div className="space-y-8">
      <h1 className="text-4xl font-semibold tracking-tight">{t("encyclopediaTitle")}</h1>
      <FilterLinks
        label={t("race")}
        current={race}
        items={SC2_RACES.map((r) => ({
          value: r,
          label: t(`races.${r}`),
          href: r === "terran" ? "/sc2/encyclopedie" : `/sc2/encyclopedie?race=${r}`,
          icon: <RaceMark race={r} label="" className="size-5 text-xs" />,
        }))}
      />
      <p className="text-xs text-muted-foreground">{t("baseValues")}</p>
      <Grid title={t("units")} list={entriesOf(race, "unit")} />
      <Grid title={t("buildings")} list={entriesOf(race, "building")} />
      <Sc2Sources techtree />
    </div>
  );
}
