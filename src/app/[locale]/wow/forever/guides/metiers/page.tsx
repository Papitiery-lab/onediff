import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getProfessions } from "@/games/wow/forever-data";
import { ForeverNotice, ForeverSource, foreverLocale } from "@/games/wow/components/forever-parts";

export async function generateMetadata() {
  return { title: (await getTranslations("Wow"))("fgProfs") };
}

async function List() {
  const loc = await foreverLocale();
  const list = await getProfessions(loc);
  if (!list) return <ForeverNotice />;
  return (
    <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
      {list.map((p) => (
        <li key={p.id}>
          <Link href={`/wow/forever/guides/metiers/${p.id}`} className="flex min-h-12 items-center rounded-xl border border-border bg-card px-4 font-medium transition hover:border-brand">
            {p.name}
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default async function Page() {
  const t = await getTranslations("Wow");
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <Link href="/wow/forever/guides" className="text-sm text-brand-text hover:underline">
          {t("fgBack")}
        </Link>
        <h1 className="text-3xl font-semibold tracking-tight">{t("fgProfs")}</h1>
        <p className="max-w-prose text-muted-foreground">{t("fgProfsIntro")}</p>
      </header>
      <Suspense fallback={<div className="h-48 animate-pulse rounded-xl bg-muted/60" />}>
        <List />
      </Suspense>
      <ForeverSource />
    </div>
  );
}
