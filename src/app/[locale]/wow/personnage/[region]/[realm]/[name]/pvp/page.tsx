import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Swords } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { Link } from "@/i18n/navigation";
import { getCharacterExtras, type PvpBracket } from "@/games/wow/blizzard";
import { isRegion } from "@/games/wow/model";
import { getPvpSpecUsage } from "@/games/wow/pvp";
import { pvpTier } from "@/games/wow/pvp-tier";
import { PvpTierBadge } from "@/games/wow/components/pvp-tier-badge";
import { ClassIcon } from "@/games/wow/components/class-icon";
import { TIER_COLOR } from "@/games/wow/components/pvp-tiers";
import { WowSources } from "@/games/wow/components/wow-parts";

export async function generateMetadata({ params }: PageProps<"/[locale]/wow/personnage/[region]/[realm]/[name]/pvp">) {
  const { name, realm } = await params;
  return { title: `${decodeURIComponent(name)} (${decodeURIComponent(realm)}) · PvP` };
}

const KINDS = ["2v2", "3v3", "shuffle", "blitz", "rbg"] as const;

/** One bracket: rating and tier badge, record, and for spec ladders where this spec stands in the tier list of that mode. */
async function BracketCard({ b, region }: { b: PvpBracket; region: string }) {
  const t = await getTranslations("Wow");
  const usage = b.spec && b.kind !== "rbg" ? await getPvpSpecUsage(b.kind, region) : null;
  const row = usage?.specs.find((s) => s.spec === b.spec);
  const rate = b.played > 0 ? Math.round((b.won / b.played) * 100) : null;
  return (
    <li className="space-y-2 rounded-xl border border-border bg-card p-4">
      <p className="text-sm text-muted-foreground">{t(`bracket_${b.kind}` as "bracket_2v2")}</p>
      <div className="flex items-center gap-3">
        <PvpTierBadge rating={b.rating} label={t(`pvpTier_${pvpTier(b.rating)}` as "pvpTier_0")} size={28} />
        <p className="score text-3xl font-extrabold">{b.rating}</p>
        <p className="text-sm text-muted-foreground">{t(`pvpTier_${pvpTier(b.rating)}` as "pvpTier_0")}</p>
      </div>
      {b.played > 0 && (
        <p className="text-sm">
          {t("record", { won: b.won, played: b.played })}
          {rate !== null && <span className="score ml-2 font-semibold">{t("pvpWinRate", { pct: rate })}</span>}
        </p>
      )}
      {b.spec && row && (
        <p className="flex flex-wrap items-center gap-2 border-t border-border pt-2 text-sm">
          <Suspense fallback={null}>
            <ClassIcon cls={row.cls} spec={row.spec} size={24} />
          </Suspense>
          <span className="font-medium">{b.spec}</span>
          <span className="score rounded-md px-1.5 text-xs font-extrabold text-black" style={{ background: TIER_COLOR[row.tier] }}>
            {row.tier}
          </span>
          <span className="text-muted-foreground">{t("pvpSpecStand", { pct: Math.round(row.share * 100) })}</span>
          {row.winRate !== null && <span className="score text-muted-foreground">{t("pvpWinRate", { pct: Math.round(row.winRate * 100) })}</span>}
        </p>
      )}
    </li>
  );
}

async function Body({ params }: { params: PageProps<"/[locale]/wow/personnage/[region]/[realm]/[name]/pvp">["params"] }) {
  const [t, p] = await Promise.all([getTranslations("Wow"), params]);
  if (!isRegion(p.region)) notFound();
  const realm = decodeURIComponent(p.realm);
  const name = decodeURIComponent(p.name);
  const extras = await getCharacterExtras(p.region, realm, name, "en_GB");
  const list = extras ? [...extras.pvp].sort((a, b) => KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind) || b.rating - a.rating) : [];
  const back = `/wow/personnage/${p.region}/${p.realm}/${p.name}`;
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <Link href={back} className="inline-flex min-h-11 items-center text-sm font-medium text-brand-text hover:underline">
          {t("pvpBackToSheet")}
        </Link>
        <h1 className="flex items-center gap-2 text-3xl font-semibold tracking-tight">
          <Swords className="size-7 text-brand-text" aria-hidden /> {name}
        </h1>
        <p className="text-muted-foreground">{t("pvpSheetIntro", { realm })}</p>
      </header>
      {extras && (extras.honorLevel != null || extras.honorableKills != null) && (
        <p className="text-sm text-muted-foreground">{[extras.honorLevel != null && t("honorLevel", { n: extras.honorLevel }), extras.honorableKills != null && t("honorKills", { n: extras.honorableKills.toLocaleString("fr-FR") })].filter(Boolean).join(" · ")}</p>
      )}
      {list.length === 0 ? (
        <EmptyState>{t("pvpNone")}</EmptyState>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((b) => (
            <BracketCard key={b.label} b={b} region={p.region} />
          ))}
        </ul>
      )}
      <Link href="/wow/pvp/tier-list" className="inline-flex min-h-11 items-center text-sm font-medium text-brand-text hover:underline">
        {t("pvpSeeTierList")}
      </Link>
      <p className="text-xs text-muted-foreground">{t("pvpPast")}</p>
      <WowSources />
    </div>
  );
}

export default function Page(props: PageProps<"/[locale]/wow/personnage/[region]/[realm]/[name]/pvp">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted/60" />}>
      <Body params={props.params} />
    </Suspense>
  );
}
