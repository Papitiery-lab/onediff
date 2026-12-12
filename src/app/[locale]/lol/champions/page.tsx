import { Link } from "@/i18n/navigation";
import { seoPage } from "@/core/site/seo";
import { Autocomplete } from "@/components/common/autocomplete";
import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { getChampions, isRole, ROLES, type Lang, type Role } from "@/games/lol/data/ddragon";
import { PatchNote } from "@/games/lol/components/patch-note";
import { FilterLinks, withParams } from "@/components/common/filter-links";

export const generateMetadata = () => seoPage("lolChampions", "/lol/champions");

type Search = { role?: string; q?: string; builds?: string };
const PATH = "/lol/champions";

async function List({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const role: Role | undefined = isRole(sp.role) ? sp.role : undefined;
  const q = sp.q?.trim() || undefined;
  // "Builds" menu line: same list, each champion opens on its recommended builds.
  const anchor = sp.builds ? "#champ-stats" : "";
  const needle = q?.toLowerCase();
  const lang = (await getLocale()) as Lang;
  const t = await getTranslations("Lol");
  const all = await getChampions(lang);
  const list = all.filter(
    (c) => (!role || c.roles.includes(role)) && (!needle || `${c.name} ${c.id} ${c.title}`.toLowerCase().includes(needle)),
  );

  return (
    <>
      <FilterLinks
        label={t("role")}
        current={role ?? "tous"}
        items={[
          { value: "tous", label: t("all"), href: withParams(PATH, { q }, {}) },
          ...(Object.keys(ROLES) as Role[]).map((r) => ({ value: r, label: t(`roles.${r}`), href: withParams(PATH, { q }, { role: r }) })),
        ]}
      />
      <form action={PATH} className="flex flex-wrap items-center gap-2" role="search">
        {role && <input type="hidden" name="role" value={role} />}
        <Autocomplete
          source="champions"
          defaultValue={q}
          label={t("searchChampion")}
          placeholder={t("searchChampion")}
          className="min-w-0 flex-1 sm:max-w-xs"
          inputClassName="h-10 rounded-md border border-border bg-card px-3 text-base sm:text-sm"
        />
        <button className="h-10 rounded-md border border-border px-4 text-sm hover:bg-muted">{t("search")}</button>
      </form>
      <p className="text-sm text-muted-foreground">
        {t("championCount", { count: list.length, role: role ? t(`roles.${role}`) : "none" })}
      </p>
      <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-7">
        {list.map((c) => (
          <li key={c.id}>
            <Link
              href={`${PATH}/${c.id}${anchor}`}
              className="rounded-xl group flex flex-col items-center gap-1.5 border border-transparent p-2 text-center transition-colors hover:border-brand/60"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={c.icon} alt="" width={64} height={64} loading="lazy" className="size-16" />
              <span className="w-full truncate text-sm font-medium">{c.name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

export default async function ChampionsPage({ searchParams }: PageProps<"/[locale]/lol/champions">) {
  const t = await getTranslations("Lol");
  return (
    <section className="space-y-5">
      <header className="space-y-1">
        <h1 className="text-4xl font-semibold tracking-tight">{t("champions")}</h1>
        <Suspense fallback={null}>
          <PatchNote />
        </Suspense>
      </header>
      <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("loading")}</p>}>
        <List searchParams={searchParams as Promise<Search>} />
      </Suspense>
    </section>
  );
}
