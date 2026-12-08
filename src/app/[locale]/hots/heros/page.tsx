import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Autocomplete } from "@/components/common/autocomplete";
import { EmptyState } from "@/components/common/empty-state";
import { FilterLinks, withParams } from "@/components/common/filter-links";
import { seoMetadata } from "@/core/site/seo";
import { getLocale } from "next-intl/server";
import { HeroCard } from "@/games/hots/components/hero-card";
import { HotsSources } from "@/games/hots/components/sources";
import { isSub, searchHeroes, SUBS, SUB_KEY } from "@/games/hots/model";

export async function generateMetadata() {
  const [t, locale] = await Promise.all([getTranslations("Hots"), getLocale()]);
  return seoMetadata({ path: "/hots/heros", locale, title: t("heroesPageTitle"), description: t("heroesHint") });
}

async function Browser({ searchParams }: { searchParams: Promise<{ [k: string]: string | string[] | undefined }> }) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  const role = typeof sp.role === "string" && isSub(sp.role) ? sp.role : undefined;
  const t = await getTranslations("Hots");
  const list = searchHeroes(q, role);
  const keep = { q: q || undefined, role };
  return (
    <>
      <form action="/hots/heros" role="search" className="flex max-w-xl gap-2">
        {role && <input type="hidden" name="role" value={role} />}
        <Autocomplete
          source="hots"
          quick={false}
          label={t("searchLabel")}
          placeholder={t("searchPlaceholder")}
          defaultValue={q}
          className="flex-1"
          inputClassName="h-11 w-full rounded-xl border border-border bg-card px-4 focus:border-info focus:outline-none"
        />
        <button className="btn-press h-11 shrink-0 bg-brand px-5 font-bold text-on-brand">{t("search")}</button>
      </form>
      <FilterLinks
        label={t("roleFilter")}
        wrap
        current={role ?? "all"}
        items={[
          { value: "all", label: t("allRoles"), href: withParams("/hots/heros", keep, { role: undefined }) },
          ...SUBS.map((s) => ({ value: s, label: t(`subs.${SUB_KEY[s]}` as "subs.tank"), href: withParams("/hots/heros", keep, { role: s }) })),
        ]}
      />
      {list.length === 0 ? (
        <EmptyState>{t("noHero")}</EmptyState>
      ) : (
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {list.map((h) => (
            <li key={h.slug}>
              <HeroCard hero={h} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export default async function Heroes({ searchParams }: PageProps<"/[locale]/hots/heros">) {
  const t = await getTranslations("Hots");
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-4xl font-semibold tracking-tight">{t("heroesPageTitle")}</h1>
        <p className="mt-1 text-muted-foreground">{t("heroesHint")}</p>
      </div>
      <Suspense fallback={<div className="h-72 animate-pulse rounded-xl bg-muted/60" />}>
        <Browser searchParams={searchParams} />
      </Suspense>
      <HotsSources />
    </div>
  );
}
