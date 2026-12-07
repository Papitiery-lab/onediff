import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { EmptyState } from "@/components/common/empty-state";
import type { Lang } from "@/i18n/format";
import { getInstanceLoot, hasBlizzardKey } from "@/games/wow/blizzard";
import { WowSources } from "@/games/wow/components/wow-parts";

export async function generateMetadata({ params }: PageProps<"/[locale]/wow/guides/butin/[id]">) {
  const id = Number((await params).id);
  const lang = (await getLocale()) as Lang;
  const x = Number.isInteger(id) && hasBlizzardKey() ? await getInstanceLoot(id, lang === "fr" ? "fr_FR" : "en_GB") : null;
  return { title: x?.name ?? "WoW" };
}

async function Loot({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const [t, lang] = await Promise.all([getTranslations("Wow"), getLocale() as Promise<Lang>]);
  if (!hasBlizzardKey()) return <EmptyState>{t("lootNoKey")}</EmptyState>;
  const x = await getInstanceLoot(id, lang === "fr" ? "fr_FR" : "en_GB");
  if (!x) return <EmptyState>{t("lootDown")}</EmptyState>;
  const wowhead = lang === "fr" ? "https://www.wowhead.com/fr/item=" : "https://www.wowhead.com/item=";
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
          <h2 className="text-lg font-semibold">{b.name}</h2>
          {b.items.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("lootNone")}</p>
          ) : (
            <ul className="grid gap-x-6 gap-y-1 rounded-xl border border-border bg-card p-4 text-sm sm:grid-cols-2">
              {b.items.map((i) => (
                <li key={i.id}>
                  <a href={`${wowhead}${i.id}`} target="_blank" rel="noopener" className="hover:text-brand-text hover:underline">
                    {i.name}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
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
