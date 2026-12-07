/* eslint-disable @next/next/no-img-element -- Blizzard item icon */
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/common/empty-state";
import type { Lang } from "@/i18n/format";
import { QUALITY_COLOR, getItem, hasBlizzardKey } from "@/games/wow/blizzard";
import { WowSources } from "@/games/wow/components/wow-parts";

export async function generateMetadata({ params }: PageProps<"/[locale]/wow/guides/butin/objet/[id]">) {
  const id = Number((await params).id);
  const lang = (await getLocale()) as Lang;
  const x = Number.isInteger(id) && hasBlizzardKey() ? await getItem(id, lang === "fr" ? "fr_FR" : "en_GB") : null;
  return { title: x?.name ?? "WoW" };
}

async function Item({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const [t, lang] = await Promise.all([getTranslations("Wow"), getLocale() as Promise<Lang>]);
  if (!hasBlizzardKey()) return <EmptyState>{t("lootNoKey")}</EmptyState>;
  const x = await getItem(id, lang === "fr" ? "fr_FR" : "en_GB");
  if (!x) return <EmptyState>{t("lootDown")}</EmptyState>;
  const color = QUALITY_COLOR[x.quality] ?? QUALITY_COLOR.COMMON;
  const lines = [x.binding, [x.slot, x.kind].filter(Boolean).join(" · "), x.level != null && t("itemLevel", { n: x.level }), x.requiredLevel && x.requiredLevel > 1 ? t("itemRequires", { n: x.requiredLevel }) : null].filter(Boolean);
  return (
    <article className="space-y-6">
      <header className="flex items-center gap-4">
        {x.icon && <img src={x.icon} alt="" width={64} height={64} className="size-16 rounded-xl border-2" style={{ borderColor: color }} />}
        <h1 className="text-3xl font-semibold tracking-tight" style={{ color }}>
          {x.name}
        </h1>
      </header>
      <div className="max-w-lg space-y-1 rounded-xl border border-border bg-card p-4 text-sm">
        {lines.map((l) => (
          <p key={String(l)} className="text-muted-foreground">
            {l}
          </p>
        ))}
        {x.stats.map((s) => (
          <p key={s} className="font-medium">
            {s}
          </p>
        ))}
        {x.effects.map((s) => (
          <p key={s} className="text-success">
            {s}
          </p>
        ))}
      </div>
      <a href={`${lang === "fr" ? "https://www.wowhead.com/fr/item=" : "https://www.wowhead.com/item="}${x.id}`} target="_blank" rel="noopener" className="text-sm text-muted-foreground hover:text-foreground hover:underline">
        {t("seeWowhead")}
      </a>
      <WowSources />
    </article>
  );
}

export default function Page(props: PageProps<"/[locale]/wow/guides/butin/objet/[id]">) {
  return (
    <Suspense fallback={<div className="h-48 animate-pulse rounded-xl bg-muted/60" />}>
      <Item params={props.params} />
    </Suspense>
  );
}
