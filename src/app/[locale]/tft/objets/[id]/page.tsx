/* eslint-disable @next/next/no-img-element -- Data Dragon icons */
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { EmptyState } from "@/components/common/empty-state";
import type { Lang } from "@/i18n/format";
import { getTft } from "@/games/tft/data/ddragon";
import { TftSources } from "@/games/tft/components/tft-parts";

export async function generateMetadata({ params }: PageProps<"/[locale]/tft/objets/[id]">) {
  const { id } = await params;
  const data = await getTft((await getLocale()) as Lang);
  return { title: data?.items.find((i) => i.id === id)?.name ?? "TFT" };
}

async function Fiche({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [t, lang] = await Promise.all([getTranslations("Tft"), getLocale() as Promise<Lang>]);
  const data = await getTft(lang);
  if (!data) return <EmptyState>{t("unavailable")}</EmptyState>;
  const item = data.items.find((i) => i.id === id);
  if (!item) notFound();
  const part = (r: { name: string; icon: string; id?: string }, n: number) => {
    const inner = (
      <>
        <img src={r.icon} alt="" width={40} height={40} className="size-10 rounded-lg" />
        <span className="text-sm font-medium">{r.name}</span>
      </>
    );
    const box = "flex items-center gap-2 rounded-xl border border-border bg-card p-2 pr-3";
    return r.id ? (
      <Link key={n} href={`/tft/objets/${r.id}`} className={`${box} hover:border-brand/60`}>
        {inner}
      </Link>
    ) : (
      <div key={n} className={box}>
        {inner}
      </div>
    );
  };
  return (
    <article className="space-y-6">
      <header className="space-y-3">
        <Link href={`/tft/objets?type=${item.kind}`} className="text-sm text-muted-foreground hover:text-foreground">
          ← {t(`kinds.${item.kind}`)}
        </Link>
        <div className="flex items-center gap-4">
          <img src={item.icon} alt="" width={64} height={64} className="size-16 rounded-xl" />
          <div>
            <h1 className="text-4xl font-semibold tracking-tight">{item.name}</h1>
            <p className="text-sm text-muted-foreground">{t(`kinds.${item.kind}`)}</p>
          </div>
        </div>
      </header>
      {item.desc && <p className="max-w-prose">{item.desc}</p>}
      {item.stats.length > 0 && (
        <p className="flex flex-wrap gap-2">
          {item.stats.map((s) => (
            <Link key={s} href={`/tft/objets?stat=${s}`} className="rounded-lg border border-border px-2.5 py-1 text-sm hover:border-info/60">
              {t(`itemStats.${s}`)}
            </Link>
          ))}
        </p>
      )}
      {item.recipe.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-xl font-bold tracking-tight">{t("recipe")}</h2>
          <div className="flex flex-wrap items-center gap-2">
            {item.recipe.map((r, n) => (
              <span key={n} className="flex items-center gap-2">
                {n > 0 && <span aria-hidden className="text-muted-foreground">+</span>}
                {part(r, n)}
              </span>
            ))}
          </div>
        </section>
      )}
      {item.buildsInto.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-xl font-bold tracking-tight">{t("buildsInto")}</h2>
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {item.buildsInto.map((b) => (
              <li key={b.id}>
                <Link href={`/tft/objets/${b.id}`} className="flex items-center gap-2 rounded-xl border border-border bg-card p-2 pr-3 hover:border-brand/60">
                  <img src={b.icon} alt="" width={36} height={36} loading="lazy" className="size-9 rounded-lg" />
                  <span className="text-sm font-medium">{b.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <TftSources />
    </article>
  );
}

export default function Page({ params }: PageProps<"/[locale]/tft/objets/[id]">) {
  return (
    <Suspense fallback={<p className="animate-pulse text-muted-foreground">…</p>}>
      <Fiche params={params} />
    </Suspense>
  );
}
