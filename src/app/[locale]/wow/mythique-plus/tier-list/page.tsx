import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/common/empty-state";
import { getSeason, getSpecUsage, type SpecUse } from "@/games/wow/raiderio";
import { ClassIcon } from "@/games/wow/components/class-icon";
import { WowSources } from "@/games/wow/components/wow-parts";

export async function generateMetadata() {
  return { title: (await getTranslations("Wow"))("tierTitle") };
}

const TIER_COLOR: Record<SpecUse["tier"], string> = { S: "#ff8f1f", A: "#f6b52a", B: "#14c4b4", C: "#3d8bff" };
const CLASS_COLOR: Record<string, string> = {
  "Death Knight": "#C41E3A", "Demon Hunter": "#A330C9", Druid: "#FF7C0A", Evoker: "#33937F", Hunter: "#AAD372", Mage: "#3FC7EB", Monk: "#00FF98", Paladin: "#F48CBA", Priest: "#FFFFFF", Rogue: "#FFF468", Shaman: "#0070DD", Warlock: "#8788EE", Warrior: "#C69B6D",
};

async function Tiers() {
  const [t, season] = await Promise.all([getTranslations("Wow"), getSeason()]);
  const data = season ? await getSpecUsage(season.slug) : null;
  if (!data) return <EmptyState>{t("tierDown")}</EmptyState>;
  return (
    <div className="space-y-8">
      <p className="text-sm text-muted-foreground">{t("tierBasis", { n: data.runs })}</p>
      {(["tank", "healer", "dps"] as const).map((role) => {
        const list = data.specs.filter((s) => s.role === role);
        return (
          <section key={role} className="space-y-3">
            <h2 className="text-lg font-semibold">{t(`tierRole_${role}` as "tierRole_tank")}</h2>
            <div className="space-y-2">
              {(["S", "A", "B", "C"] as const).map((tier) => {
                const row = list.filter((s) => s.tier === tier);
                if (row.length === 0) return null;
                return (
                  <div key={tier} className="flex items-stretch gap-3 rounded-xl border border-border bg-card p-2">
                    <span className="score flex w-12 shrink-0 items-center justify-center rounded-lg text-2xl font-extrabold text-black" style={{ background: TIER_COLOR[tier] }}>
                      {tier}
                    </span>
                    <ul className="flex flex-1 flex-wrap gap-2">
                      {row.map((s) => (
                        <li key={s.cls + s.spec} className="flex items-center gap-2 rounded-lg border border-border bg-background/50 px-2.5 py-1.5 text-sm" style={{ borderLeft: `4px solid ${CLASS_COLOR[s.cls] ?? "#888"}` }}>
                          <Suspense fallback={null}><ClassIcon cls={s.cls} spec={s.spec} size={28} /></Suspense>
                          <span className="font-semibold">{s.spec}</span> <span className="text-muted-foreground">{s.cls}</span>
                          <span className="score ml-2 text-xs text-muted-foreground">{t("tierShare", { pct: Math.round(s.share * 100) })}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}

export default async function Page() {
  const t = await getTranslations("Wow");
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-3xl font-semibold tracking-tight">{t("tierTitle")}</h1>
        <p className="text-muted-foreground">{t("tierIntro")}</p>
      </header>
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted/60" />}>
        <Tiers />
      </Suspense>
      <p className="text-sm text-muted-foreground">{t("tierPvp")}</p>
      <WowSources />
    </div>
  );
}
