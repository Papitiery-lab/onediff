/* eslint-disable @next/next/no-img-element -- Data Dragon icons */
import { autoSeo } from "@/core/site/seo";
import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/common/empty-state";
import { FilterLinks } from "@/components/common/filter-links";
import type { Lang } from "@/i18n/format";
import { getTft } from "@/games/tft/data/ddragon";
import { matches, tftHref, TftHeader, TftSearch, TftSources } from "@/games/tft/components/tft-parts";

export async function generateMetadata() {
  return autoSeo("/tft/augments", (await getTranslations("Tft"))("augmentsTitle"));
}

type Search = { q?: string; tri?: string; set?: string };
const PATH = "/tft/augments";
const SORTS = ["name", "nameDesc", "recent"] as const;

/** Set of an augment when its id says it ("DA_19_AimHigh", "DA_Augment19_…"), else null (a returning augment). */
const setOf = (id: string) => Number(id.match(/^DA_(?:Augment)?(\d+)_/)?.[1]) || null;

async function Content({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const [t, lang] = await Promise.all([getTranslations("Tft"), getLocale() as Promise<Lang>]);
  const data = await getTft(lang);
  if (!data) return <EmptyState>{t("unavailable")}</EmptyState>;
  const sort = SORTS.find((s) => s === sp.tri) ?? "name";
  const onlySet = sp.set === "current" && data.set !== null;
  const list = data.augments
    .filter((x) => matches(sp.q, x.name, x.description) && (!onlySet || setOf(x.id) === data.set))
    .sort((a, b) => {
      if (sort === "recent") return (setOf(b.id) ?? 0) - (setOf(a.id) ?? 0) || a.name.localeCompare(b.name, lang);
      return a.name.localeCompare(b.name, lang) * (sort === "nameDesc" ? -1 : 1);
    });
  const letter = (n: string) => (/[a-z]/i.test(n.normalize("NFD")[0] ?? "") ? n.normalize("NFD")[0].toUpperCase() : "#");
  const groups: { key: string; items: typeof list }[] = [];
  for (const a of list) {
    const key = sort === "recent" ? (setOf(a.id) === data.set ? t("augmentCurrent", { set: data.set ?? "" }) : t("augmentOlder")) : letter(a.name);
    const last = groups[groups.length - 1];
    if (last?.key === key) last.items.push(a);
    else groups.push({ key, items: [a] });
  }
  const keep = { q: sp.q, set: sp.set };
  return (
    <>
      <TftHeader title={t("augments")} data={data} />
      <p className="max-w-prose text-sm text-muted-foreground">{t("augmentsHint")}</p>
      <FilterLinks label={t("sortBy")} current={sort} items={SORTS.map((s) => ({ value: s, label: t(`augmentSort.${s}`), href: tftHref(PATH, { ...keep, tri: s === "name" ? undefined : s }) }))} />
      {data.set !== null && (
        <FilterLinks
          label={t("augmentScope")}
          current={onlySet ? "current" : "all"}
          items={[
            { value: "all", label: t("all"), href: tftHref(PATH, { q: sp.q, tri: sp.tri }) },
            { value: "current", label: t("augmentCurrent", { set: data.set }), href: tftHref(PATH, { q: sp.q, tri: sp.tri, set: "current" }) },
          ]}
        />
      )}
      <TftSearch path={PATH} q={sp.q} />
      <p className="text-sm text-muted-foreground">{t("count", { n: list.length })}</p>
      {groups.map((g) => (
        <section key={g.key} className="space-y-2">
          <h2 className="text-xl font-bold tracking-tight">{g.key}</h2>
          <ul className="grid gap-2 md:grid-cols-2">
            {g.items.map((a) => (
              <li key={a.id} className="flex gap-3 rounded-xl border border-border bg-card p-3">
                <img src={a.icon} alt="" width={48} height={48} loading="lazy" className="size-12 shrink-0 rounded-lg" />
                <div className="min-w-0">
                  <p className="font-semibold">{a.name}</p>
                  <p className="text-sm text-muted-foreground">{a.description}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <TftSources />
    </>
  );
}

export default async function Page({ searchParams }: PageProps<"/[locale]/tft/augments">) {
  const t = await getTranslations("Tft");
  return (
    <section className="space-y-5">
      <Suspense fallback={<p className="text-4xl font-semibold tracking-tight">{t("augments")}</p>}>
        <Content searchParams={searchParams as Promise<Search>} />
      </Suspense>
    </section>
  );
}
