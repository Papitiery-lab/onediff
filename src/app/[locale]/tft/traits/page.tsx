/* eslint-disable @next/next/no-img-element -- Data Dragon icons */
import { autoSeo } from "@/core/site/seo";
import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/common/empty-state";
import { FilterLinks } from "@/components/common/filter-links";
import { Link } from "@/i18n/navigation";
import type { Lang } from "@/i18n/format";
import { cleanText, getTft } from "@/games/tft/data/ddragon";
import { matches, tftHref, traitKind, TftHeader, TftSearch, TftSources, WikiNote } from "@/games/tft/components/tft-parts";

export async function generateMetadata() {
  return autoSeo("/tft/traits", (await getTranslations("Tft"))("traitsTitle"));
}

type Search = { q?: string; tri?: string };
const PATH = "/tft/traits";
const SORTS = ["name", "type", "size"] as const;

async function Content({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const [t, lang] = await Promise.all([getTranslations("Tft"), getLocale() as Promise<Lang>]);
  const data = await getTft(lang);
  if (!data) return <EmptyState>{t("unavailable")}</EmptyState>;
  const known = Object.keys(data.traitInfo).length > 0;
  const sort = SORTS.find((s) => s === sp.tri) ?? "name";
  const members = (name: string) => data.champions.filter((c) => data.details[c.name]?.traits.includes(name));
  const list = data.traits.filter((x) => matches(sp.q, x.name));
  const sorted = [...list].sort((a, b) => (sort === "size" ? members(b.name).length - members(a.name).length : 0) || a.name.localeCompare(b.name, lang));
  const kindOf = (name: string) => traitKind(data.traitInfo[name]?.kind);
  const groups =
    sort === "type" && known
      ? (["origin", "class", "other"] as const).map((k) => ({ key: k, title: t(`traitKind.${k}`), items: sorted.filter((x) => kindOf(x.name) === k) })).filter((g) => g.items.length)
      : [{ key: "all", title: "", items: sorted }];
  return (
    <>
      <TftHeader title={t("traits")} data={data} />
      <p className="max-w-prose text-sm text-muted-foreground">{t("traitsExplain")}</p>
      {known && (
        <FilterLinks label={t("sortBy")} current={sort} items={SORTS.map((s) => ({ value: s, label: t(`traitSort.${s}`), href: tftHref(PATH, { q: sp.q, tri: s === "name" ? undefined : s }) }))} />
      )}
      <TftSearch path={PATH} q={sp.q} />
      {list.length === 0 && <p className="text-sm text-muted-foreground">{t("none")}</p>}
      {groups.map((g) => (
        <section key={g.key} className="space-y-2">
          {g.title && <h2 className="text-xl font-bold tracking-tight">{g.title}</h2>}
          <ul className="grid gap-2 md:grid-cols-2">
            {g.items.map((x) => {
              const info = data.traitInfo[x.name];
              const who = members(x.name);
              return (
                <li key={x.id}>
                  <Link href={`${PATH}/${x.id}`} className="flex h-full gap-3 rounded-xl border border-border bg-card p-3 transition-colors hover:border-brand/60">
                    <img src={x.icon} alt="" width={48} height={48} loading="lazy" className="size-12 shrink-0 rounded-lg" />
                    <div className="min-w-0 space-y-1">
                      <p className="font-semibold">
                        {x.name}
                        {info?.tiers.length ? <span className="ml-2 font-mono text-xs text-muted-foreground">{info.tiers.join(" / ")}</span> : null}
                      </p>
                      {info && <p className="line-clamp-2 text-sm text-muted-foreground">{cleanText(info.desc)}</p>}
                      {who.length > 0 && (
                        <span className="flex flex-wrap gap-1">
                          {who.map((c) => (
                            <img key={c.id} src={c.icon} alt={c.name} title={c.name} width={24} height={24} loading="lazy" className="size-6 rounded" />
                          ))}
                        </span>
                      )}
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      {data.detailsSource === "wiki" && lang !== "en" && <WikiNote />}
      <TftSources wiki={data.detailsSource === "wiki"} />
    </>
  );
}

export default async function Page({ searchParams }: PageProps<"/[locale]/tft/traits">) {
  const t = await getTranslations("Tft");
  return (
    <section className="space-y-5">
      <Suspense fallback={<p className="text-4xl font-semibold tracking-tight">{t("traits")}</p>}>
        <Content searchParams={searchParams as Promise<Search>} />
      </Suspense>
    </section>
  );
}
