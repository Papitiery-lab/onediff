import { EmptyState } from "@/components/common/empty-state";
import { PageBand } from "@/components/common/page-band";
import { Link } from "@/i18n/navigation";
import { Suspense } from "react";
import { after } from "next/server";
import { kickCollection } from "@/games/lol/tierlist/run";
import { getLocale, getTranslations } from "next-intl/server";
import { seoPage } from "@/core/site/seo";
import { getChampions, patchLabel, type ChampionSummary, type Lang } from "@/games/lol/data/ddragon";
import { getTierList } from "@/games/lol/tierlist/data";
import { MetaOpinions } from "@/games/lol/components/creator-advice";
import { getProTierList } from "@/games/lol/tierlist/leaguepedia";
import { champKey } from "@/games/lol/tierlist/pro";
import { BRACKETS, isRank, isRole, ROLES, type Rank, type Role, type Tier } from "@/games/lol/tierlist/stats";
import { FilterLinks, withParams } from "@/components/common/filter-links";
import { PageSources } from "@/components/common/page-sources";
import { num, pct } from "@/i18n/format";
import { cn } from "@/lib/utils";

export const generateMetadata = () => seoPage("lolTierList", "/lol/tier-list");

const PATH = "/lol/tier-list";
const TIER_CLS: Record<Tier, string> = {
  "S+": "bg-brand text-background",
  S: "bg-mustard text-background",
  A: "bg-teal text-background",
  B: "border border-border text-foreground",
  C: "border border-border text-muted-foreground",
  D: "border border-danger/60 text-danger",
};

type Search = { role?: string; patch?: string; source?: string; rang?: string };
type Line = {
  key: string;
  champion: ChampionSummary | undefined;
  fallback: string;
  tier: Tier;
  winRate: number;
  pickRate: number;
  banRate: number;
  presence?: number;
  games: number;
};

async function Table({ lines, pro }: { lines: Line[]; pro: boolean }) {
  const [t, lang] = await Promise.all([getTranslations("LolTierList"), getLocale() as Promise<Lang>]);
  const th = "py-2 pr-2 text-right font-normal";
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[36rem] text-sm">
        <thead className="text-left text-xs text-muted-foreground">
          <tr className="border-b border-border">
            <th className="py-2 pr-2 font-normal max-sm:hidden">#</th>
            <th className="py-2 pr-2 font-normal">{t("champion")}</th>
            <th className="py-2 pr-2 font-normal">{t("tier")}</th>
            {pro && <th className={th}>{t("presence")}</th>}
            <th className={th}>{t("winRate")}</th>
            <th className={cn(th, "max-sm:hidden")}>{t("pickRate")}</th>
            <th className={cn(th, "max-sm:hidden")}>{t("banRate")}</th>
            <th className="py-2 text-right font-normal max-sm:hidden">{t("games")}</th>
          </tr>
        </thead>
        <tbody className="font-mono tabular-nums">
          {lines.map((r, i) => (
            <tr key={r.key} className="h-10 border-b border-border/60">
              <td className="py-2 pr-2 text-muted-foreground max-sm:hidden">{i + 1}</td>
              <td className="py-2 pr-2 font-sans">
                {r.champion ? (
                  <Link href={`/lol/champions/${r.champion.id}`} className="flex min-h-10 items-center gap-2 font-medium hover:underline">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={r.champion.icon} alt="" width={32} height={32} loading="lazy" className="size-8 rounded-md" />
                    {r.champion.name}
                  </Link>
                ) : (
                  r.fallback
                )}
              </td>
              <td className="py-2 pr-2">
                <span className={cn("inline-block min-w-8 rounded-md px-1.5 py-0.5 text-center text-xs font-semibold", TIER_CLS[r.tier])}>
                  {r.tier}
                </span>
              </td>
              {pro && <td className="py-2 pr-2 text-right font-semibold">{pct((r.presence ?? 0) * 100, lang)}</td>}
              <td className={cn("py-2 pr-2 text-right", r.games === 0 ? "text-muted-foreground" : r.winRate >= 0.5 ? "text-success" : "text-danger")}>
                {r.games === 0 ? "–" : pct(r.winRate * 100, lang)}
              </td>
              <td className="py-2 pr-2 text-right max-sm:hidden">{pct(r.pickRate * 100, lang)}</td>
              <td className="py-2 pr-2 text-right max-sm:hidden">{pct(r.banRate * 100, lang)}</td>
              <td className="py-2 text-right text-muted-foreground max-sm:hidden">{num(r.games, lang)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

async function Content({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const role: Role = isRole(sp.role) ? sp.role : "TOP";
  const rank: Rank = isRank(sp.rang) && BRACKETS.includes(sp.rang) ? sp.rang : "EMERALD";
  const lang = (await getLocale()) as Lang;
  const t = await getTranslations("LolTierList");
  const [solo, champions] = await Promise.all([getTierList(sp.patch, rank), getChampions(lang)]);
  // Solo queue first once it has data; until the Riot key, pro play is what there is.
  const pro = sp.source === "pro" || (sp.source !== "solo" && !solo);
  const source = pro ? "pro" : "solo";
  const keep = { source: sp.source, patch: pro ? undefined : sp.patch, rang: sp.rang };

  const sourceTabs = (
    <FilterLinks
      label={t("sourceLabel")}
      current={source}
      items={[
        { value: "solo", label: t("soloQueue"), href: withParams(PATH, { role: sp.role }, { source: "solo" }) },
        { value: "pro", label: t("pro"), href: withParams(PATH, { role: sp.role }, { source: "pro" }) },
      ]}
    />
  );
  const rankTabs = (
    <FilterLinks
      label={t("rankLabel")}
      current={rank}
      items={BRACKETS.map((r) => ({ value: r, label: t(`ranks.${r}`), href: withParams(PATH, { source: sp.source, patch: sp.patch, role: sp.role }, { rang: r === "EMERALD" ? undefined : r }) }))}
    />
  );
  const roleTabs = (
    <FilterLinks
      label={t("role")}
      current={role}
      items={ROLES.map((r) => ({ value: r, label: t(`roles.${r}`), href: withParams(PATH, keep, { role: r === "TOP" ? undefined : r }) }))}
    />
  );

  if (!pro) {
    if (!solo) {
      // First visit before the daily collection ran: start a short one in the background.
      kickCollection(after);
      return <>{sourceTabs}<EmptyState>{t("soloEmpty")}</EmptyState></>;
    }
    const byKey = new Map(champions.map((c) => [Number(c.key), c]));
    const lines: Line[] = solo.rows
      .filter((r) => r.role === role)
      .map((r) => ({ ...r, key: String(r.championId), champion: byKey.get(r.championId), fallback: String(r.championId) }));
    return (
      <>
        {sourceTabs}
        {rankTabs}
        {roleTabs}
        <p className="text-sm text-muted-foreground">{t("soloSummary", { patch: patchLabel(solo.patch), count: num(solo.matches, lang), rank: t(`ranks.${rank}`) })}</p>
        <Table lines={lines} pro={false} />
        <PageSources>{t("soloSources")}</PageSources>
      </>
    );
  }

  const [data, english] = await Promise.all([getProTierList(), lang === "en" ? champions : getChampions("en")]);
  const local = new Map(champions.map((c) => [c.key, c]));
  // Leaguepedia writes champion names in English.
  const byName = new Map(english.map((c) => [champKey(c.name), local.get(c.key)]));
  const sources = (
    <PageSources
      summary={
        <>
          <a className="underline underline-offset-2" href="https://lol.fandom.com/">
            Leaguepedia
          </a>
          ,{" "}
          <a className="underline underline-offset-2" href="https://creativecommons.org/licenses/by-sa/3.0/">
            CC BY-SA
          </a>
        </>
      }
    >
      {t("proSources")}
    </PageSources>
  );
  if (!data) return <>{sourceTabs}<EmptyState>{t("proEmpty")}</EmptyState>{sources}</>;
  const lines: Line[] = data.rows
    .filter((r) => r.role === role)
    .map((r) => ({ ...r, key: r.champion, champion: byName.get(champKey(r.champion)), fallback: r.champion }));
  return (
    <>
      {sourceTabs}
      {roleTabs}
      <p className="text-sm text-muted-foreground">
        {t("proSummary", { count: num(data.games, lang), days: data.days })} · {data.tournaments.slice(0, 3).map((x) => x.name).join(", ")}
        {data.tournaments.length > 3 ? "…" : ""}
      </p>
      <Table lines={lines} pro />
      {sources}
    </>
  );
}

export default async function TierListPage({ searchParams }: PageProps<"/[locale]/lol/tier-list">) {
  const t = await getTranslations("LolTierList");
  return (
    <section className="space-y-5">
      <PageBand tone="lol" title={t("title")} />
      <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("loading")}</p>}>
        <Content searchParams={searchParams as Promise<Search>} />
      </Suspense>
      <Suspense fallback={null}>
        <MetaOpinions />
      </Suspense>
    </section>
  );
}
