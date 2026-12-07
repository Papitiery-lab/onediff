import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/common/empty-state";
import type { Lang } from "@/i18n/format";
import { getForeverCharacter, hasBlizzardKey } from "@/games/wow/blizzard";
import { isRegion } from "@/games/wow/model";
import { WowSources } from "@/games/wow/components/wow-parts";

export async function generateMetadata({ params }: PageProps<"/[locale]/wow/forever/[region]/[character]">) {
  return { title: `${decodeURIComponent((await params).character)} (Forever)` };
}

async function Fiche({ params }: { params: Promise<{ region: string; character: string }> }) {
  const { region, character } = await params;
  if (!isRegion(region)) notFound();
  const slug = decodeURIComponent(character);
  const i = slug.indexOf("-");
  const [t, lang] = await Promise.all([getTranslations("Wow"), getLocale() as Promise<Lang>]);
  if (i < 1 || i === slug.length - 1) return <EmptyState>{t("badInput")}</EmptyState>;
  if (!hasBlizzardKey()) return <EmptyState>{t("foreverNoKey")}</EmptyState>;
  const name = slug.slice(0, i);
  const surname = slug.slice(i + 1);
  const c = await getForeverCharacter(region, name, surname, lang === "fr" ? "fr_FR" : "en_GB");
  if (!c) return <EmptyState>{t("foreverNotFound", { name, surname })}</EmptyState>;
  const meta = [`${c.cls} ${t("level", { n: c.level })}`, c.race, c.ilvl && t("ilvl", { n: Math.round(c.ilvl) }), c.guild && `<${c.guild}>`, c.ruleset].filter(Boolean).join(" · ");
  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-4xl font-semibold tracking-tight">
          {c.name} <span className="text-muted-foreground">{c.surname}</span>
        </h1>
        <p className="text-muted-foreground">
          {region.toUpperCase()} · Forever · {meta}
        </p>
      </header>
      {c.items.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-lg font-semibold">{t("equipment")}</h2>
          <ul className="divide-y divide-border rounded-xl border border-border bg-card px-4">
            {c.items.map((it) => (
              <li key={it.slot + it.name} className="flex items-center gap-3 py-2 text-sm">
                <span className="w-32 shrink-0 text-muted-foreground">{it.slot}</span>
                <span className="min-w-0 flex-1 truncate font-medium">{it.name}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <p className="text-sm text-muted-foreground">{t("foreverWarn")}</p>
      <WowSources />
    </div>
  );
}

export default function Page(props: PageProps<"/[locale]/wow/forever/[region]/[character]">) {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted/60" />}>
      <Fiche params={props.params} />
    </Suspense>
  );
}
