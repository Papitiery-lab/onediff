/* eslint-disable @next/next/no-img-element -- Data Dragon icons */
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { EmptyState } from "@/components/common/empty-state";
import type { Lang } from "@/i18n/format";
import { cleanText, getTft } from "@/games/tft/data/ddragon";
import { traitKind, TftSources, WikiNote } from "@/games/tft/components/tft-parts";

export async function generateMetadata({ params }: PageProps<"/[locale]/tft/traits/[id]">) {
  const { id } = await params;
  const data = await getTft((await getLocale()) as Lang);
  return { title: data?.traits.find((x) => x.id === id)?.name ?? "TFT" };
}

async function Fiche({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [t, lang] = await Promise.all([getTranslations("Tft"), getLocale() as Promise<Lang>]);
  const data = await getTft(lang);
  if (!data) return <EmptyState>{t("unavailable")}</EmptyState>;
  const trait = data.traits.find((x) => x.id === id);
  if (!trait) notFound();
  const info = data.traitInfo[trait.name];
  const members = data.champions.filter((c) => data.details[c.name]?.traits.includes(trait.name) || c.uniqueTrait === trait.id);
  const kind = traitKind(info?.kind);
  return (
    <article className="space-y-8">
      <header className="space-y-3">
        <Link href="/tft/traits" className="text-sm text-muted-foreground hover:text-foreground">
          ← {t("traits")}
        </Link>
        <div className="flex items-center gap-4">
          <img src={trait.icon} alt="" width={72} height={72} className="size-[72px] rounded-xl border border-border bg-card" />
          <div>
            <h1 className="text-4xl font-semibold tracking-tight">{trait.name}</h1>
            {kind !== "other" && <p className="text-sm text-muted-foreground">{t(`traitKind.${kind}`)}</p>}
          </div>
        </div>
      </header>

      <section className="space-y-2">
        <h2 className="text-xl font-bold tracking-tight">{t("traitBonus")}</h2>
        {info ? (
          <div className="space-y-3 rounded-xl border border-border bg-card p-4">
            <p className="text-sm">{cleanText(info.desc)}</p>
            {info.levels && Object.keys(info.levels).length > 0 ? (
              <ol className="space-y-1.5">
                {Object.entries(info.levels).map(([n, text]) => (
                  <li key={n} className="flex gap-3 text-sm">
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-info/15 font-mono text-info-text">{n}</span>
                    <span className="pt-0.5 text-muted-foreground">{text}</span>
                  </li>
                ))}
              </ol>
            ) : info.tiers.length > 0 ? (
              <p className="font-mono text-sm text-muted-foreground">{t("tiers", { list: info.tiers.join(" / ") })}</p>
            ) : null}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">{t("detailsSoon", { set: data.set ?? "" })}</p>
        )}
        <p className="max-w-prose text-sm text-muted-foreground">{t("traitsExplain")}</p>
        {data.detailsSource === "wiki" && lang !== "en" && <WikiNote />}
      </section>

      {members.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-xl font-bold tracking-tight">{t("traitChampions", { n: members.length })}</h2>
          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-8">
            {members.map((c) => (
              <li key={c.id}>
                <Link href={`/tft/champions/${c.id}`} className="flex flex-col items-center gap-1.5 rounded-xl border border-transparent p-2 text-center transition-colors hover:border-brand/60">
                  <img src={c.icon} alt="" width={64} height={64} loading="lazy" className="size-16 rounded-lg" />
                  <span className="text-sm leading-tight font-medium">{c.name}</span>
                  <span className="text-xs text-muted-foreground">{c.cost <= 5 ? t("cost", { n: c.cost }) : t("special")}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <TftSources wiki={data.detailsSource === "wiki"} />
    </article>
  );
}

export default function Page({ params }: PageProps<"/[locale]/tft/traits/[id]">) {
  return (
    <Suspense fallback={<p className="animate-pulse text-muted-foreground">…</p>}>
      <Fiche params={params} />
    </Suspense>
  );
}
