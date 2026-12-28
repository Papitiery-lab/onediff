/* eslint-disable @next/next/no-img-element -- Blizzard item icons */
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { EmptyState } from "@/components/common/empty-state";
import type { Lang } from "@/i18n/format";
import { QUALITY_COLOR, getInstanceLoot, getItem, hasBlizzardKey, type LootItem } from "@/games/wow/blizzard";
import { WowSources } from "@/games/wow/components/wow-parts";
import { RouteEmbeds } from "@/games/wow/components/route-embeds";
import { ExternalLink } from "lucide-react";

export async function generateMetadata({ params }: PageProps<"/[locale]/wow/guides/butin/[id]">) {
  const id = Number((await params).id);
  const lang = (await getLocale()) as Lang;
  const x = Number.isInteger(id) && hasBlizzardKey() ? await getInstanceLoot(id, lang === "fr" ? "fr_FR" : "en_GB") : null;
  return { title: x?.name ?? "WoW" };
}

/** The items of a boss, with icon, level and slot from Blizzard's game data. */
async function Items({ items, lang }: { items: LootItem[]; lang: Lang }) {
  const t = await getTranslations("Wow");
  const infos = await Promise.all(items.map((i) => getItem(i.id, lang === "fr" ? "fr_FR" : "en_GB")));
  return (
    <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((i, k) => {
        const x = infos[k];
        return (
          <li key={i.id}>
            <Link href={`/wow/guides/butin/objet/${i.id}`} className="flex items-center gap-3 rounded-xl border border-border bg-card p-2.5 transition-colors hover:border-brand/60">
              {x?.icon ? <img src={x.icon} alt="" width={40} height={40} loading="lazy" className="size-10 shrink-0 rounded-lg border" style={{ borderColor: QUALITY_COLOR[x.quality] }} /> : <span className="size-10 shrink-0 rounded-lg bg-muted" />}
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium" style={x ? { color: QUALITY_COLOR[x.quality] } : undefined}>
                  {x?.name ?? i.name}
                </span>
                <span className="block truncate text-xs text-muted-foreground">{x ? [x.slot, x.level != null && x.level > 1 && t("itemLevelN", { n: x.level })].filter(Boolean).join(" · ") : ""}</span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** Keystone.guru knows dungeons by their English name: read it from the English journal, whatever the language of the page. */
async function DungeonRoutes({ id }: { id: number }) {
  const en = await getInstanceLoot(id, "en_GB");
  return en ? <RouteEmbeds dungeon={en.name} /> : null;
}

async function Loot({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const [t, lang] = await Promise.all([getTranslations("Wow"), getLocale() as Promise<Lang>]);
  if (!hasBlizzardKey()) return <EmptyState>{t("lootNoKey")}</EmptyState>;
  const x = await getInstanceLoot(id, lang === "fr" ? "fr_FR" : "en_GB");
  if (!x) return <EmptyState>{t("lootDown")}</EmptyState>;
  return (
    <div className="space-y-8">
      <header className="space-y-1">
        <Link href="/wow/guides/butin" className="text-sm text-brand-text hover:underline">
          {t("lootBack")}
        </Link>
        <h1 className="text-4xl font-semibold tracking-tight">{x.name}</h1>
      </header>
      {x.bosses.length === 0 && <EmptyState>{t("lootNone")}</EmptyState>}
      {x.bosses.map((b) => (
        <section key={b.id} className="space-y-2">
          <div className="flex items-center gap-3">
            {b.image && <img src={b.image} alt="" width={64} height={64} loading="lazy" className="size-14 shrink-0 rounded-xl border border-border bg-muted object-cover sm:size-16" />}
            <h2 className="text-lg font-semibold">{b.name}</h2>
          </div>
          {b.description && <p className="max-w-prose text-sm text-muted-foreground">{b.description}</p>}
          {b.abilities.length > 0 && (
            <details className="group rounded-xl border border-border bg-card">
              <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-2 px-3 text-sm font-medium">
                {t("bossAbilities", { n: b.abilities.length })}
                <span className="text-muted-foreground transition-transform group-open:rotate-180" aria-hidden>▾</span>
              </summary>
              <dl className="space-y-3 border-t border-border p-3">
                {b.abilities.map((a, k) => (
                  <div key={k}>
                    <dt className="text-sm font-semibold">{a.title}</dt>
                    <dd className="text-sm text-muted-foreground">{a.text}</dd>
                  </div>
                ))}
              </dl>
            </details>
          )}
          {b.items.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("lootNone")}</p>
          ) : (
            <Suspense fallback={<div className="h-20 animate-pulse rounded-xl bg-muted/60" />}>
              <Items items={b.items} lang={lang} />
            </Suspense>
          )}
        </section>
      ))}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">{t("dungeonRoutes")}</h2>
        <Suspense fallback={<div className="h-12 animate-pulse rounded-lg bg-muted/60" />}>
          <DungeonRoutes id={x.id} />
        </Suspense>
        <a href="https://keystone.guru" target="_blank" rel="noopener" className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-brand-text hover:underline">
          {t("routesCredit")} <ExternalLink className="size-3.5" aria-hidden />
        </a>
      </section>
      {x.bosses.some((b) => b.image) && <p className="text-xs text-muted-foreground">{t("bossArtCredit")}</p>}
      <WowSources />
    </div>
  );
}

export default function Page(props: PageProps<"/[locale]/wow/guides/butin/[id]">) {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted/60" />}>
      <Loot params={props.params} />
    </Suspense>
  );
}
