import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getQuestAreas } from "@/games/wow/forever-data";
import { ForeverNotice, ForeverSource, foreverLocale } from "@/games/wow/components/forever-parts";

export async function generateMetadata() {
  return { title: (await getTranslations("Wow"))("fgQuests") };
}

const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

async function Zones({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [t, sp, loc] = await Promise.all([getTranslations("Wow"), searchParams, foreverLocale()]);
  const q = (Array.isArray(sp.q) ? sp.q[0] : sp.q)?.trim().slice(0, 40) ?? "";
  const areas = await getQuestAreas(loc);
  if (!areas) return <ForeverNotice />;
  const list = q ? areas.filter((a) => fold(a.name).includes(fold(q))) : areas;
  return (
    <div className="space-y-4">
      <form role="search" className="flex gap-2">
        <input name="q" defaultValue={q} placeholder={t("fgZoneSearch")} aria-label={t("fgZoneSearch")} autoComplete="off" className="h-11 min-w-0 flex-1 rounded-lg border border-border bg-background px-3 text-sm" />
        <button className="h-11 rounded-lg bg-brand px-4 font-semibold text-black">{t("search")}</button>
      </form>
      {list.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("fgNoZone")}</p>
      ) : (
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((a) => (
            <li key={a.id}>
              <Link href={`/wow/forever/guides/quetes/zone/${a.id}`} className="flex min-h-11 items-center rounded-lg border border-border bg-card px-3 py-2 text-sm font-medium transition hover:border-brand">
                {a.name}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default async function Page(props: PageProps<"/[locale]/wow/forever/guides/quetes">) {
  const t = await getTranslations("Wow");
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <Link href="/wow/forever/guides" className="text-sm text-brand-text hover:underline">
          {t("fgBack")}
        </Link>
        <h1 className="text-3xl font-semibold tracking-tight">{t("fgQuests")}</h1>
        <p className="max-w-prose text-muted-foreground">{t("fgQuestsIntro")}</p>
      </header>
      <Suspense fallback={<div className="h-48 animate-pulse rounded-xl bg-muted/60" />}>
        <Zones searchParams={props.searchParams} />
      </Suspense>
      <ForeverSource />
    </div>
  );
}
