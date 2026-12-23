import { classLabel, specLabel } from "@/games/wow/classes";
import { DataStamp } from "@/games/wow/components/data-stamp";
import { Suspense } from "react";
import { autoSeo } from "@/core/site/seo";
import { GameDayTip, CreatorOpinions } from "@/core/tips/creator-tips";
import { getLocale, getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/common/empty-state";
import { Link } from "@/i18n/navigation";
import { getSeason, getSpecUsage, type Comp, type SpecUse } from "@/games/wow/raiderio";
import { ClassIcon } from "@/games/wow/components/class-icon";
import { WowSources } from "@/games/wow/components/wow-parts";

export async function generateMetadata() {
  return autoSeo("/wow/mythique-plus/tier-list", (await getTranslations("Wow"))("tierTitle"));
}

const TIER_COLOR: Record<SpecUse["tier"], string> = { S: "#ff8f1f", A: "#f6b52a", B: "#14c4b4", C: "#3d8bff" };
const CLASS_COLOR: Record<string, string> = {
  "Death Knight": "#C41E3A", "Demon Hunter": "#A330C9", Druid: "#FF7C0A", Evoker: "#33937F", Hunter: "#AAD372", Mage: "#3FC7EB", Monk: "#00FF98", Paladin: "#F48CBA", Priest: "#FFFFFF", Rogue: "#FFF468", Shaman: "#0070DD", Warlock: "#8788EE", Warrior: "#C69B6D",
};

type SP = Promise<Record<string, string | string[] | undefined>>;

async function Comps({ comps }: { comps: Comp[] }) {
  const t = await getTranslations("Wow");
  if (comps.length === 0) return null;
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">{t("compsTitle")}</h2>
      <p className="text-sm text-muted-foreground">{t("compsIntro")}</p>
      <ol className="grid gap-2 sm:grid-cols-2">
        {comps.map((c, i) => (
          <li key={i} className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card p-3">
            <span className="flex items-center gap-1.5">
              <span className="score w-5 text-sm font-bold text-muted-foreground">{i + 1}</span>
              {c.members.map((m, j) => (
                <span key={j} title={`${m.spec} ${m.cls}`}>
                  <Suspense fallback={null}><ClassIcon cls={m.cls} spec={m.spec} size={30} /></Suspense>
                </span>
              ))}
            </span>
            <span className="score shrink-0 text-xs text-muted-foreground">{t("compsRuns", { n: c.runs, pct: Math.round(c.share * 100) })}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

async function Tiers({ searchParams }: { searchParams: SP }) {
  const [t, season, sp, lang] = await Promise.all([getTranslations("Wow"), getSeason(), searchParams, getLocale()]);
  const raw = sp.donjon;
  const wanted = (Array.isArray(raw) ? raw[0] : raw) ?? "";
  const dungeon = season?.dungeons.find((d) => d.slug === wanted);
  const data = season ? await getSpecUsage(season.slug, "world", dungeon?.slug ?? "") : null;
  const chip = (on: boolean) => `rounded-lg border px-3 py-1.5 text-sm ${on ? "border-info bg-info/15 font-semibold" : "border-border hover:border-info/60"}`;
  if (!data) return <EmptyState>{t("tierDown")}</EmptyState>;
  return (
    <div className="space-y-8">
      {season && (
        <div className="flex flex-wrap gap-2">
          <Link href="/wow/mythique-plus/tier-list" className={chip(!dungeon)}>{t("allDungeons")}</Link>
          {season.dungeons.map((d) => (
            <Link key={d.slug} href={`/wow/mythique-plus/tier-list?donjon=${d.slug}`} className={chip(d.slug === dungeon?.slug)}>{d.short}</Link>
          ))}
        </div>
      )}
      <DataStamp season={season?.name ?? ""} at={data.at} />
      <p className="text-sm text-muted-foreground">{dungeon ? t("tierBasisDungeon", { n: data.runs, dungeon: dungeon.name }) : t("tierBasis", { n: data.runs })}</p>
      <Comps comps={data.comps} />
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
                    <ul className="flex min-w-0 flex-1 flex-wrap gap-2">
                      {row.map((s) => (
                        <li key={s.cls + s.spec} className="flex min-w-0 max-w-full flex-wrap items-center gap-x-2 rounded-lg border border-border bg-background/50 px-2.5 py-1.5 text-sm" style={{ borderLeft: `4px solid ${CLASS_COLOR[s.cls] ?? "#888"}` }}>
                          <Suspense fallback={null}><ClassIcon cls={s.cls} spec={s.spec} size={28} /></Suspense>
                          <span className="font-semibold">{specLabel(s.spec, lang)}</span> <span className="text-muted-foreground">{classLabel(s.cls, lang)}</span>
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

export default async function Page({ searchParams }: PageProps<"/[locale]/wow/mythique-plus/tier-list">) {
  const t = await getTranslations("Wow");
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-3xl font-semibold tracking-tight">{t("tierTitle")}</h1>
        <p className="text-muted-foreground">{t("tierIntro")}</p>
      </header>
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted/60" />}>
        <Tiers searchParams={searchParams} />
      </Suspense>
      <CreatorOpinions game="wow" tags={["mythic-plus","raid","retail"]} limit={6} />
      <p className="text-sm text-muted-foreground">{t("tierPvp")}</p>
      <WowSources />
    </div>
  );
}
