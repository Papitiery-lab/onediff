import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getProfession } from "@/games/wow/forever-data";
import { ForeverNotice, ForeverSource, foreverLocale } from "@/games/wow/components/forever-parts";

export async function generateMetadata() {
  return { title: (await getTranslations("Wow"))("fgProfs") };
}

async function Detail({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const [t, loc] = await Promise.all([getTranslations("Wow"), foreverLocale()]);
  const p = await getProfession(id, loc);
  if (!p) return <ForeverNotice />;
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <Link href="/wow/forever/guides/metiers" className="text-sm text-brand-text hover:underline">
          {t("fgAllProfs")}
        </Link>
        <h1 className="text-3xl font-semibold tracking-tight">{p.name}</h1>
        {p.description && <p className="max-w-prose text-muted-foreground">{p.description}</p>}
      </header>
      {p.tiers.length === 0 && <p className="text-sm text-muted-foreground">{t("fgNoRecipes")}</p>}
      {p.tiers.map((tier) => (
        <section key={tier.id} className="space-y-3">
          <h2 className="text-lg font-semibold">{tier.name}</h2>
          {tier.categories.map((c) => (
            <details key={c.name} className="group rounded-xl border border-border bg-card" open={tier.categories.length === 1}>
              <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-2 px-3 text-sm font-medium">
                <span className="min-w-0 truncate">{c.name || p.name}</span>
                <span className="score shrink-0 text-xs text-muted-foreground">{t("fgRecipeCount", { n: c.recipes.length })}</span>
              </summary>
              <ul className="grid gap-x-4 border-t border-border p-2 sm:grid-cols-2">
                {c.recipes.map((r) => (
                  <li key={r.id}>
                    <Link href={`/wow/forever/guides/metiers/recette/${r.id}`} className="flex min-h-11 items-center rounded-md px-2 text-sm hover:text-brand-text">
                      {r.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </details>
          ))}
        </section>
      ))}
    </div>
  );
}

export default function Page(props: PageProps<"/[locale]/wow/forever/guides/metiers/[id]">) {
  return (
    <div className="space-y-6">
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted/60" />}>
        <Detail params={props.params} />
      </Suspense>
      <ForeverSource />
    </div>
  );
}
