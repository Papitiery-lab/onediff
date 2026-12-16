/* eslint-disable @next/next/no-img-element -- Data Dragon icons */
import { autoSeo } from "@/core/site/seo";
import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/common/empty-state";
import { FilterLinks } from "@/components/common/filter-links";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import type { Lang } from "@/i18n/format";
import { getTft } from "@/games/tft/data/ddragon";
import { IconGrid, matches, tftHref, TftHeader, TftSearch, TftSources } from "@/games/tft/components/tft-parts";

export async function generateMetadata() {
  return autoSeo("/tft/champions", (await getTranslations("Tft"))("championsTitle"));
}

type Search = { q?: string; tri?: string; trait?: string };
const PATH = "/tft/champions";
const SORTS = ["cost", "name", "trait"] as const;

async function Content({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const [t, lang] = await Promise.all([getTranslations("Tft"), getLocale() as Promise<Lang>]);
  const data = await getTft(lang);
  if (!data) return <EmptyState>{t("unavailable")}</EmptyState>;
  const traitsOf = (c: { name: string }) => data.details[c.name]?.traits ?? [];
  const hasTraits = Object.keys(data.details).length > 0;
  const sort = SORTS.find((s) => s === sp.tri) ?? "cost";
  const trait = hasTraits ? data.traits.find((x) => x.name === sp.trait)?.name : undefined;
  const list = data.champions.filter((c) => matches(sp.q, c.name, ...traitsOf(c)) && (!trait || traitsOf(c).includes(trait)));
  const withSub = list.map((c) => ({ ...c, sub: traitsOf(c) }));
  const groups: { key: string; title: string; items: typeof withSub }[] =
    sort === "name"
      ? [{ key: "all", title: "", items: [...withSub].sort((a, b) => a.name.localeCompare(b.name, lang)) }]
      : sort === "trait" && hasTraits
        ? [...new Set(list.flatMap(traitsOf))]
            .sort((a, b) => a.localeCompare(b, lang))
            .map((n) => ({ key: n, title: n, items: withSub.filter((c) => c.sub.includes(n)) }))
        : [...new Set(list.map((c) => c.cost))].map((cost) => ({ key: String(cost), title: cost <= 5 ? t("cost", { n: cost }) : t("special"), items: withSub.filter((c) => c.cost === cost) }));
  const keep = { q: sp.q, trait };
  return (
    <>
      <TftHeader title={t("champions")} data={data} />
      <p className="max-w-prose text-sm text-muted-foreground">{t("championsHint")}</p>
      <FilterLinks
        label={t("sortBy")}
        current={sort}
        items={SORTS.filter((s) => s !== "trait" || hasTraits).map((s) => ({ value: s, label: t(`sort.${s}`), href: tftHref(PATH, { ...keep, tri: s === "cost" ? undefined : s }) }))}
      />
      {hasTraits && (
        <nav aria-label={t("traits")} className="flex gap-1 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible">
          <Link href={tftHref(PATH, { q: sp.q, tri: sp.tri })} aria-current={!trait ? "page" : undefined} className={cn("flex h-14 shrink-0 items-center rounded-md border px-3 text-sm", !trait ? "border-info/60 bg-info/15" : "border-transparent text-muted-foreground hover:text-foreground")}>
            {t("allTraits")}
          </Link>
          {data.traits
            .filter((x) => Object.values(data.details).some((d) => d.traits.includes(x.name)))
            .map((x) => (
              <Link
                key={x.id}
                href={tftHref(PATH, { ...keep, trait: x.name, tri: sp.tri })}
                aria-current={trait === x.name ? "page" : undefined}
                title={x.name}
                className={cn("flex w-16 shrink-0 flex-col items-center gap-0.5 rounded-md border px-1 py-1.5 text-center", trait === x.name ? "border-info/60 bg-info/15" : "border-transparent hover:border-brand/60")}
              >
                <img src={x.icon} alt="" width={28} height={28} loading="lazy" className="size-7" />
                <span className="w-full truncate text-xs leading-tight opacity-70">{x.name}</span>
              </Link>
            ))}
        </nav>
      )}
      <TftSearch path={PATH} q={sp.q} />
      {list.length === 0 && <p className="text-sm text-muted-foreground">{t("none")}</p>}
      {groups.map((g) => (
        <section key={g.key} className="space-y-2">
          {g.title && <h2 className="text-xl font-bold tracking-tight">{g.title}</h2>}
          <IconGrid items={g.items} href={PATH} />
        </section>
      ))}
      <TftSources wiki={data.detailsSource === "wiki"} />
    </>
  );
}

export default async function Page({ searchParams }: PageProps<"/[locale]/tft/champions">) {
  const t = await getTranslations("Tft");
  return (
    <section className="space-y-5">
      <Suspense fallback={<p className="text-4xl font-semibold tracking-tight">{t("champions")}</p>}>
        <Content searchParams={searchParams as Promise<Search>} />
      </Suspense>
    </section>
  );
}
