import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { seoPage } from "@/core/site/seo";
import type { Lang } from "@/i18n/format";
import { BUILDS, factionOf, tx } from "@/games/dow4/data";
import { FactionTabs } from "@/games/dow4/components/faction-tabs";

export const generateMetadata = () => seoPage("dow4Guides", "/dow4/guides");

async function Dow4GuidesContent({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const v = Array.isArray(sp.faction) ? sp.faction[0] : sp.faction;
  const [t, lang] = await Promise.all([getTranslations("Dow4"), getLocale() as Promise<Lang>]);
  const f = factionOf(v);
  return (
    <div className="space-y-6" style={{ "--c": f.color } as React.CSSProperties}>
      <h1 className="border-l-[6px] border-brand pl-3 text-4xl font-extrabold tracking-tight uppercase">
        {t("guidesTitle")} <span className="text-(--c)">{f.name}</span>
      </h1>
      <FactionTabs path="/dow4/guides" current={f.id} />
      <div className="grid gap-4 lg:grid-cols-2">
        {BUILDS[f.id].map((b) => (
          <article key={b.name.fr} className="dow-panel p-5">
            <h2 className="text-3xl font-extrabold tracking-tight uppercase">{tx(b.name, lang)}</h2>
            <div className="mt-2 flex flex-wrap gap-1.5 text-xs text-muted-foreground">
              <span className="rounded-full border border-border px-2.5 py-0.5">{tx(b.source, lang)}</span>
              <span className="rounded-full border border-border px-2.5 py-0.5">{tx(b.tag, lang)}</span>
            </div>
            <ol className="mt-4 space-y-2.5">
              {b.steps.map((s, i) => (
                <li key={s.fr} className="flex gap-3">
                  <span className="flex size-6 shrink-0 items-center justify-center bg-(--c) font-mono text-[13px] font-extrabold text-black">{i + 1}</span>
                  {tx(s, lang)}
                </li>
              ))}
            </ol>
          </article>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">{t("guidesWarn")}</p>
    </div>
  );
}

export default function Dow4Guides({ searchParams }: PageProps<"/[locale]/dow4/guides">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted/60" />}>
      <Dow4GuidesContent searchParams={searchParams} />
    </Suspense>
  );
}
