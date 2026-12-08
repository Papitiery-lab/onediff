/* eslint-disable @next/next/no-img-element -- Blizzard CDN icon */
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getRecipe } from "@/games/wow/forever-data";
import { ForeverNotice, ForeverSource, foreverLocale } from "@/games/wow/components/forever-parts";

export async function generateMetadata() {
  return { title: (await getTranslations("Wow"))("fgProfs") };
}

async function Detail({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const [t, loc] = await Promise.all([getTranslations("Wow"), foreverLocale()]);
  const r = await getRecipe(id, loc);
  if (!r) return <ForeverNotice />;
  return (
    <div className="space-y-5">
      <header className="flex items-start gap-3">
        {r.icon ? <img src={r.icon} alt="" width={48} height={48} className="size-12 shrink-0 rounded-lg border border-border" /> : null}
        <div className="min-w-0 space-y-1">
          <Link href="/wow/forever/guides/metiers" className="text-sm text-brand-text hover:underline">
            {t("fgAllProfs")}
          </Link>
          <h1 className="text-3xl font-semibold tracking-tight break-words">{r.name}</h1>
          {r.crafted && <p className="text-sm text-muted-foreground">{t("fgMakes", { name: r.crafted.name })}</p>}
        </div>
      </header>
      {r.description && <p className="max-w-prose text-sm">{r.description}</p>}
      <section className="space-y-2 rounded-xl border border-border bg-card p-4">
        <h2 className="text-lg font-semibold">{t("fgReagents")}</h2>
        {r.reagents.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("fgNoReagents")}</p>
        ) : (
          <ul className="divide-y divide-border text-sm">
            {r.reagents.map((x) => (
              <li key={x.id} className="flex min-h-11 items-center justify-between gap-3">
                <span className="min-w-0 break-words">{x.name}</span>
                <span className="score shrink-0 font-bold">×{x.quantity}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export default function Page(props: PageProps<"/[locale]/wow/forever/guides/metiers/recette/[id]">) {
  return (
    <div className="space-y-6">
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted/60" />}>
        <Detail params={props.params} />
      </Suspense>
      <ForeverSource />
    </div>
  );
}
