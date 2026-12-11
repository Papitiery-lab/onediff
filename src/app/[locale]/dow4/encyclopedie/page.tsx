import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { seoPage } from "@/core/site/seo";
import type { Lang } from "@/i18n/format";
import { UNITS, factionOf, tx } from "@/games/dow4/data";
import { FactionTabs } from "@/games/dow4/components/faction-tabs";
import { Emblem } from "@/games/dow4/components/emblem";

export const generateMetadata = () => seoPage("dow4Encyclopedia", "/dow4/encyclopedie");

async function Dow4EncyclopediaContent({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const [t, lang] = await Promise.all([getTranslations("Dow4"), getLocale() as Promise<Lang>]);
  const f = factionOf(one(sp.faction));
  const units = UNITS[f.id];
  const sel = units.find((u) => u.name === one(sp.unit)) ?? units[0];
  const style = { "--c": f.color, "--g": f.glow } as React.CSSProperties;
  return (
    <div className="space-y-6" style={style}>
      <div className="flex items-baseline justify-between gap-4">
        <h1 className="border-l-[6px] border-brand pl-3 text-4xl font-extrabold tracking-tight uppercase">
          {t("encTitle")} <span className="text-(--c)">{f.name}</span>
        </h1>
      </div>
      <p className="text-sm text-muted-foreground">{t("encSmall")}</p>
      <FactionTabs path="/dow4/encyclopedie" current={f.id} />
      <div className="grid items-start gap-4 lg:grid-cols-[1fr_1.4fr]">
        <ul className="space-y-2">
          {units.map((u) => (
            <li key={u.name}>
              <Link
                href={`/dow4/encyclopedie?faction=${f.id}&unit=${encodeURIComponent(u.name)}`}
                aria-current={u.name === sel.name ? "true" : undefined}
                className="flex min-h-12 items-center gap-3 border border-border bg-card px-3.5 py-2.5 transition-transform hover:translate-x-0.5 aria-[current=true]:border-(--c) aria-[current=true]:bg-muted [clip-path:polygon(8px_0,100%_0,100%_calc(100%-8px),calc(100%-8px)_100%,0_100%,0_8px)]"
              >
                <span className="inline-flex h-6 min-w-7 items-center justify-center bg-brand px-2 font-mono text-sm font-extrabold text-on-brand">{u.tier}</span>
                <span className="flex-1 font-semibold">{u.name}</span>
                <span className="text-xs text-muted-foreground">{tx(u.role, lang)}</span>
              </Link>
            </li>
          ))}
        </ul>
        <article className="dow-panel relative overflow-hidden p-6">
          <Emblem faction={f.id} className="pointer-events-none absolute -top-4 -right-4 size-44 text-(--c) opacity-15" />
          <span className="inline-flex h-6 min-w-7 items-center justify-center bg-brand px-2 font-mono text-sm font-extrabold text-on-brand">{sel.tier}</span>
          <h2 className="mt-2 text-5xl leading-none font-extrabold tracking-tight uppercase">{sel.name}</h2>
          <div className="mt-3 flex flex-wrap gap-1.5 text-xs text-muted-foreground">
            <span className="rounded-full border border-border px-2.5 py-0.5">{tx(sel.role, lang)}</span>
            <span className="rounded-full border border-border px-2.5 py-0.5">{t("buildingLabel")} {tx(sel.building, lang)}</span>
          </div>
          <ul className="mt-4 space-y-2.5">
            {sel.facts.map((x) => (
              <li key={x.fr} className="flex gap-2.5">
                <span aria-hidden className="mt-2 size-2 shrink-0 bg-(--c)" />
                {tx(x, lang)}
              </li>
            ))}
          </ul>
          <p className="mt-5 border-t border-border pt-3 text-xs text-muted-foreground">
            {t("sourceLabel")} {tx(sel.source, lang)}
          </p>
        </article>
      </div>
    </div>
  );
}

export default function Dow4Encyclopedia({ searchParams }: PageProps<"/[locale]/dow4/encyclopedie">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted/60" />}>
      <Dow4EncyclopediaContent searchParams={searchParams} />
    </Suspense>
  );
}
