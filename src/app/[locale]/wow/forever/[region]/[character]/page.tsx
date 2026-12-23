import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/common/empty-state";
import type { Lang } from "@/i18n/format";
import { getForeverArmory, getForeverCharacter, getForeverExtras, hasBlizzardKey } from "@/games/wow/blizzard";
import { isRegion } from "@/games/wow/model";
import { ArmorySection } from "@/games/wow/components/armory";
import { AchievementsBlock, ProfessionsBlock, PvpBlock } from "@/games/wow/components/sheet-parts";
import { ForeverVisit } from "@/games/wow/components/forever-input";
import { FavoriteButton } from "@/games/wow/components/favorites";
import { Link } from "@/i18n/navigation";
import { WowSources } from "@/games/wow/components/wow-parts";

export async function generateMetadata({ params }: PageProps<"/[locale]/wow/forever/[region]/[character]">) {
  return { title: `${decodeURIComponent((await params).character)} (Forever)` };
}

async function Fiche({ params }: { params: Promise<{ region: string; character: string }> }) {
  const { region, character } = await params;
  if (!isRegion(region)) notFound();
  const slug = decodeURIComponent(character);
  const i = slug.indexOf("-");
  const [t, lang] = await Promise.all([getTranslations("Wow"), getLocale() as Promise<Lang>]);
  if (i < 1 || i === slug.length - 1) return <EmptyState>{t("badInput")}</EmptyState>;
  if (!hasBlizzardKey()) return <EmptyState>{t("foreverNoKey")}</EmptyState>;
  const name = slug.slice(0, i);
  const surname = slug.slice(i + 1);
  const loc = lang === "fr" ? "fr_FR" : "en_GB";
  const [c, armory, extras] = await Promise.all([getForeverCharacter(region, name, surname, loc), getForeverArmory(region, name, surname, loc), getForeverExtras(region, name, surname, loc)]);
  if (!c) return <EmptyState>{t("foreverNotFound", { name, surname })}</EmptyState>;
  const meta = [`${c.cls} ${t("level", { n: c.level })}`, c.race, c.ilvl && t("ilvl", { n: Math.round(c.ilvl) }), c.guild && `<${c.guild}>`, c.ruleset].filter(Boolean).join(" · ");
  const metaNoGuild = [`${c.cls} ${t("level", { n: c.level })}`, c.race, c.ilvl && t("ilvl", { n: Math.round(c.ilvl) }), c.ruleset].filter(Boolean).join(" · ");
  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-4xl font-semibold tracking-tight">
          {c.name} <span className="text-muted-foreground">{c.surname}</span>
        </h1>
        <p className="text-muted-foreground">
          Forever · {metaNoGuild}
          {c.guild && (
            <>
              {" · "}
              <Link href={`/wow/forever/guilde/${region}/${encodeURIComponent(c.guild)}`} className="font-medium text-brand-text underline-offset-2 hover:underline">
                {`<${c.guild}>`}
              </Link>
            </>
          )}
        </p>
      </header>
      <ForeverVisit label={`${c.name} ${c.surname}`} href={`/wow/forever/${region}/${encodeURIComponent(slug)}`} />
      <FavoriteButton fav={{ href: `/wow/forever/${region}/${encodeURIComponent(slug)}`, label: `${c.name} ${c.surname}`, sub: `Forever · ${region.toUpperCase()}` }} />
      {armory ? (
        <ArmorySection armory={armory} name={c.name} ilvl={c.ilvl} subtitle={meta} forever />
      ) : (
        c.items.length > 0 && (
          <ul className="divide-y divide-border rounded-xl border border-border bg-card px-4">
            {c.items.map((it) => (
              <li key={it.slot + it.name} className="flex items-center gap-3 py-2 text-sm">
                <span className="w-32 shrink-0 text-muted-foreground">{it.slot}</span>
                <span className="min-w-0 flex-1 truncate font-medium">{it.name}</span>
              </li>
            ))}
          </ul>
        )
      )}
      {extras && extras.pvp.length + (extras.honorLevel ?? 0) > 0 && <PvpBlock extras={extras} />}
      <div className="grid gap-4 lg:grid-cols-2">
        {extras && <ProfessionsBlock extras={extras} />}
        {extras && <AchievementsBlock extras={extras} lang={lang} />}
      </div>
      <p className="text-sm text-muted-foreground">{t("foreverWarn")}</p>
      <WowSources />
    </div>
  );
}

export default function Page(props: PageProps<"/[locale]/wow/forever/[region]/[character]">) {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted/60" />}>
      <Fiche params={props.params} />
    </Suspense>
  );
}
