import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getAreaQuests, money } from "@/games/wow/forever-data";
import { ForeverNotice, ForeverSource, foreverLocale } from "@/games/wow/components/forever-parts";

export async function generateMetadata() {
  return { title: (await getTranslations("Wow"))("fgQuests") };
}

async function Quests({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const [t, loc] = await Promise.all([getTranslations("Wow"), foreverLocale()]);
  const area = await getAreaQuests(id, loc);
  if (!area) return <ForeverNotice />;
  return (
    <div className="space-y-4">
      <header className="space-y-1">
        <Link href="/wow/forever/guides/quetes" className="text-sm text-brand-text hover:underline">
          {t("fgAllZones")}
        </Link>
        <h1 className="text-3xl font-semibold tracking-tight">{area.name || t("fgQuests")}</h1>
        <p className="text-sm text-muted-foreground">{t("fgQuestCount", { n: area.total })}</p>
      </header>
      <ol className="divide-y divide-border rounded-xl border border-border bg-card px-3">
        {area.quests.map((q) => (
          <li key={q.id}>
            <Link href={`/wow/forever/guides/quetes/${q.id}`} className="flex min-h-12 items-center gap-3 py-2 text-sm hover:text-brand-text">
              <span className="score w-16 shrink-0 whitespace-nowrap text-muted-foreground">{q.level != null ? t("fgLevel", { n: q.level }) : "–"}</span>
              <span className="min-w-0 flex-1 break-words font-medium">{q.name}</span>
              <span className="hidden shrink-0 text-xs text-muted-foreground sm:block">{[q.xp != null && t("fgXp", { n: q.xp }), q.copper != null && money(q.copper)].filter(Boolean).join(" · ")}</span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}

export default function Page(props: PageProps<"/[locale]/wow/forever/guides/quetes/zone/[id]">) {
  return (
    <div className="space-y-6">
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted/60" />}>
        <Quests params={props.params} />
      </Suspense>
      <ForeverSource />
    </div>
  );
}
