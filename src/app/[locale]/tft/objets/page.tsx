/* eslint-disable @next/next/no-img-element -- Data Dragon icons */
import { autoSeo } from "@/core/site/seo";
import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/common/empty-state";
import { FilterLinks } from "@/components/common/filter-links";
import { Link } from "@/i18n/navigation";
import type { Lang } from "@/i18n/format";
import { getTft } from "@/games/tft/data/ddragon";
import { ITEM_KINDS, STAT_KEYS, type ItemKind, type StatKey } from "@/games/tft/data/items";
import { matches, TftHeader, TftSearch, TftSources } from "@/games/tft/components/tft-parts";

export async function generateMetadata() {
  return autoSeo("/tft/objets", (await getTranslations("Tft"))("itemsTitle"));
}

type Search = { q?: string; type?: string; stat?: string; tri?: string };
const PATH = "/tft/objets";
const href = (p: { q?: string; type?: string; stat?: string; tri?: string }) => {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(p)) if (v) sp.set(k, v);
  return sp.size ? `${PATH}?${sp}` : PATH;
};

async function Content({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const [t, lang] = await Promise.all([getTranslations("Tft"), getLocale() as Promise<Lang>]);
  const data = await getTft(lang);
  if (!data) return <EmptyState>{t("unavailable")}</EmptyState>;
  const kind = ITEM_KINDS.find((k) => k === sp.type) as ItemKind | undefined;
  const stat = STAT_KEYS.find((k) => k === sp.stat) as StatKey | undefined;
  const sort = sp.tri === "stats" ? "stats" : sp.tri === "nameDesc" ? "nameDesc" : "name";
  const list = data.items
    .filter((i) => (!kind || i.kind === kind) && (!stat || i.stats.includes(stat)) && matches(sp.q, i.name))
    .sort((a, b) => (sort === "stats" ? STAT_KEYS.indexOf(a.stats[0]) - STAT_KEYS.indexOf(b.stats[0]) : 0) || a.name.localeCompare(b.name, lang) * (sort === "nameDesc" ? -1 : 1));
  const kinds = ITEM_KINDS.filter((k) => list.some((i) => i.kind === k));
  return (
    <>
      <TftHeader title={t("items")} data={data} />
      <p className="max-w-prose text-sm text-muted-foreground">{t("itemsHint")}</p>
      <FilterLinks
        label={t("itemKind")}
        wrap
        current={kind ?? "all"}
        items={[{ value: "all", label: t("all"), href: href({ q: sp.q, stat, tri: sp.tri }) }, ...ITEM_KINDS.map((k) => ({ value: k, label: t(`kinds.${k}`), href: href({ q: sp.q, type: k, stat, tri: sp.tri }) }))]}
      />
      <FilterLinks
        label={t("itemStat")}
        wrap
        current={stat ?? "all"}
        items={[{ value: "all", label: t("allStats"), href: href({ q: sp.q, type: kind, tri: sp.tri }) }, ...STAT_KEYS.map((k) => ({ value: k, label: t(`itemStats.${k}`), href: href({ q: sp.q, type: kind, stat: k, tri: sp.tri }) }))]}
      />
      <FilterLinks
        label={t("sortBy")}
        current={sort}
        items={(["name", "nameDesc", "stats"] as const).map((s) => ({ value: s, label: t(`itemSort.${s}`), href: href({ q: sp.q, type: kind, stat, tri: s === "name" ? undefined : s }) }))}
      />
      <TftSearch path={PATH} q={sp.q} />
      {list.length === 0 && <p className="text-sm text-muted-foreground">{t("none")}</p>}
      {kinds.map((k) => (
        <section key={k} className="space-y-2">
          <h2 className="text-xl font-bold tracking-tight">{t(`kinds.${k}`)}</h2>
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {list
              .filter((i) => i.kind === k)
              .map((i) => (
                <li key={i.id} className="min-w-0">
                  <Link href={`${PATH}/${i.id}`} className="flex items-center gap-3 rounded-xl border border-border bg-card p-3 transition-colors hover:border-brand/60">
                    <img src={i.icon} alt="" width={44} height={44} loading="lazy" className="size-11 shrink-0 rounded-lg" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{i.name}</span>
                      {i.stats.length > 0 && <span className="block truncate text-xs text-muted-foreground">{i.stats.map((s) => t(`itemStats.${s}`)).join(" · ")}</span>}
                    </span>
                    {i.recipe.length === 2 && (
                      <span className="flex shrink-0 items-center gap-1" aria-label={t("recipe")}>
                        {i.recipe.map((r, n) => (
                          <img key={n} src={r.icon} alt={r.name} title={r.name} width={24} height={24} loading="lazy" className="size-6 rounded" />
                        ))}
                      </span>
                    )}
                  </Link>
                </li>
              ))}
          </ul>
        </section>
      ))}
      <TftSources />
    </>
  );
}

export default async function Page({ searchParams }: PageProps<"/[locale]/tft/objets">) {
  const t = await getTranslations("Tft");
  return (
    <section className="space-y-5">
      <Suspense fallback={<p className="text-4xl font-semibold tracking-tight">{t("items")}</p>}>
        <Content searchParams={searchParams as Promise<Search>} />
      </Suspense>
    </section>
  );
}
