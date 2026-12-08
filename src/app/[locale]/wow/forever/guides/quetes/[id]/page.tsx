import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getQuest, money } from "@/games/wow/forever-data";
import { ForeverNotice, ForeverSource, foreverLocale } from "@/games/wow/components/forever-parts";

export async function generateMetadata() {
  return { title: (await getTranslations("Wow"))("fgQuests") };
}

async function Detail({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const [t, loc] = await Promise.all([getTranslations("Wow"), foreverLocale()]);
  const q = await getQuest(id, loc);
  if (!q) return <ForeverNotice />;
  const facts = [q.minLevel != null && t("fgLevelMin", { n: q.minLevel }), q.xp != null && t("fgXp", { n: q.xp }), q.copper != null && money(q.copper), q.side].filter(Boolean);
  const fixed = q.rewardItems.filter((x) => !x.choice);
  const choice = q.rewardItems.filter((x) => x.choice);
  const list = (items: typeof fixed) => (
    <ul className="space-y-1 text-sm">
      {items.map((x) => (
        <li key={x.id}>
          {x.name}
          {x.quantity > 1 ? ` ×${x.quantity}` : ""}
        </li>
      ))}
    </ul>
  );
  return (
    <div className="space-y-5">
      <header className="space-y-1">
        <Link href={q.area ? `/wow/forever/guides/quetes/zone/${q.area.id}` : "/wow/forever/guides/quetes"} className="text-sm text-brand-text hover:underline">
          {q.area?.name ?? t("fgAllZones")}
        </Link>
        <h1 className="text-3xl font-semibold tracking-tight">{q.name}</h1>
        {facts.length > 0 && <p className="score text-sm text-muted-foreground">{facts.join(" · ")}</p>}
      </header>
      {q.description && <p className="max-w-prose whitespace-pre-line text-sm leading-relaxed">{q.description}</p>}
      {(fixed.length > 0 || choice.length > 0 || q.reputations.length > 0) && (
        <section className="space-y-3 rounded-xl border border-border bg-card p-4">
          <h2 className="text-lg font-semibold">{t("fgRewards")}</h2>
          {fixed.length > 0 && list(fixed)}
          {choice.length > 0 && (
            <div>
              <p className="mb-1 text-xs font-semibold text-muted-foreground">{t("fgChoice")}</p>
              {list(choice)}
            </div>
          )}
          {q.reputations.length > 0 && <p className="text-sm text-muted-foreground">{q.reputations.join(", ")}</p>}
        </section>
      )}
    </div>
  );
}

export default function Page(props: PageProps<"/[locale]/wow/forever/guides/quetes/[id]">) {
  return (
    <div className="space-y-6">
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted/60" />}>
        <Detail params={props.params} />
      </Suspense>
      <ForeverSource />
    </div>
  );
}
