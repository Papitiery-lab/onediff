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
import { TierBlock, TierCard } from "@/components/common/tier-block";

export const generateMetadata = () => seoPage("lolTierList", "/lol/tier-list");

const PATH = "/lol/tier-list";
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
  const order = (["S+", "S", "A", "B", "C", "D"] as const).filter((x) => lines.some((l) => l.tier === x));
  return (
    <div className="space-y-4">
      {order.map((tier, i) => {
        const group = lines.filter((l) => l.tier === tier);
        return (
          <TierBlock key={tier} tier={tier} label={t("tier")} count={group.length} featured={i === 0}>
            {group.map((r) => (
              <TierCard
                key={r.key}
                title={`${t("games")} : ${num(r.games, lang)}`}
                icon={r.champion ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={r.champion.icon} alt="" width={36} height={36} loading="lazy" className="size-9 rounded-md" /> : undefined}
                name={r.champion ? <Link href={`/lol/champions/${r.champion.id}`} className="hover:underline">{r.champion.name}</Link> : r.fallback}
                sub={`${t("pickRate")} ${pct(r.pickRate * 100, lang)} · ${t("banRate")} ${pct(r.banRate * 100, lang)}`}
                figure={pro ? pct((r.presence ?? 0) * 100, lang) : r.games === 0 ? "–" : pct(r.winRate * 100, lang)}
              />
            ))}
          </TierBlock>
        );
      })}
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
