import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { seoPage } from "@/core/site/seo";
import type { Lang } from "@/i18n/format";
import { TIERS, UNITS, factionOf, tx, type Tier } from "@/games/dow4/data";
import { FactionTabs } from "@/games/dow4/components/faction-tabs";

export const generateMetadata = () => seoPage("dow4TierLists", "/dow4/tier-lists");

const LETTERS: Tier[] = ["S", "A", "B", "C", "D"];
const BG: Record<Tier, string> = { S: "bg-brand text-on-brand", A: "bg-success text-on-brand", B: "bg-info text-on-brand", C: "bg-muted-foreground text-background", D: "bg-danger text-on-brand" };

async function Dow4TierListsContent({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const v = Array.isArray(sp.faction) ? sp.faction[0] : sp.faction;
  const [t, lang] = await Promise.all([getTranslations("Dow4"), getLocale() as Promise<Lang>]);
  const f = factionOf(v);
  const list = TIERS[f.id];
  const known = new Set(UNITS[f.id].map((u) => u.name));
  return (
    <div className="space-y-6" style={{ "--c": f.color } as React.CSSProperties}>
      <h1 className="border-l-[6px] border-brand pl-3 text-4xl font-extrabold tracking-tight uppercase">
        {t("tierTitle")} <span className="text-(--c)">{f.name}</span>
      </h1>
      <FactionTabs path="/dow4/tier-lists" current={f.id} />
      <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <span className="rounded-full border border-border px-2.5 py-0.5 text-foreground">{list.source}</span>
        {tx(list.note, lang)}
      </p>
      <div className="space-y-2">
        {LETTERS.filter((l) => list.rows[l].length > 0).map((l) => (
          <div key={l} className="grid grid-cols-[48px_1fr] overflow-hidden border border-border bg-card sm:grid-cols-[64px_1fr]">
            <div className={`flex items-center justify-center text-3xl font-extrabold sm:text-4xl ${BG[l]}`}>{l}</div>
            <div className="flex flex-wrap gap-2 p-3">
              {list.rows[l].map((name) =>
                known.has(name) ? (
                  <Link key={name} href={`/dow4/encyclopedie?faction=${f.id}&unit=${encodeURIComponent(name)}`} className="min-h-9 border border-border bg-muted px-3 py-1.5 text-sm font-semibold hover:border-(--c)">
                    {name}
                  </Link>
                ) : (
                  <span key={name} className="min-h-9 border border-border bg-muted px-3 py-1.5 text-sm font-semibold">{name}</span>
                ),
              )}
            </div>
          </div>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">{t("tierWarn")}</p>
    </div>
  );
}

export default function Dow4TierLists({ searchParams }: PageProps<"/[locale]/dow4/tier-lists">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted/60" />}>
      <Dow4TierListsContent searchParams={searchParams} />
    </Suspense>
  );
}
