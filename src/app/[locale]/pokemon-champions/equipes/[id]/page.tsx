import { Suspense } from "react";
import { notFound } from "next/navigation";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages, getTranslations } from "next-intl/server";
import { seoMetadata } from "@/core/site/seo";
import { Link } from "@/i18n/navigation";
import { gameDay, type Lang } from "@/i18n/format";
import { speciesById, speciesName } from "@/games/pokemon/dex";
import { CopyButton } from "@/components/common/copy-button";
import { SaveReferenceTeam } from "@/games/pokemon/components/save-reference-team";
import { MonSprite } from "@/games/pokemon/components/marks";
import { PokemonSources } from "@/games/pokemon/components/sources";
import { TeamSheet } from "@/games/pokemon/components/team-sheet";
import { setsForRef } from "@/games/pokemon/arena/references";
import { getMeta } from "@/games/pokemon/stats/client";
import { getRefTeams } from "@/games/pokemon/teams/client";
import { teamGuide } from "@/games/pokemon/teams/guide";

type Props = PageProps<"/[locale]/pokemon-champions/equipes/[id]">;

export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  const [locale, teams, ta] = await Promise.all([getLocale(), getRefTeams(), getTranslations("PokemonArena")]);
  const tm = teams.find((x) => x.id === id);
  if (!tm) return {};
  return seoMetadata({ path: `/pokemon-champions/equipes/${id}`, locale, title: `${tm.player} · ${tm.event}`, description: `${ta("referenceTeam")} VGC : ${tm.mons.map((m) => speciesName(speciesById(m)!, locale as Lang)).join(", ")}` });
}

export default function TeamPage({ params }: Props) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted/60" />}>
      <Body params={params} />
    </Suspense>
  );
}

async function Body({ params }: { params: Props["params"] }) {
  const { id } = await params;
  const [t, tst, ta, tp, lang, teams, meta, messages] = await Promise.all([getTranslations("PokemonTeams"), getTranslations("PokemonStyles"), getTranslations("PokemonArena"), getTranslations("Pokemon"), getLocale() as Promise<Lang>, getRefTeams(), getMeta(), getMessages()]);
  const tm = teams.find((x) => x.id === id);
  if (!tm) notFound();
  const sets = setsForRef(tm, meta);
  const g = teamGuide(sets);
  const name = (sp: string) => speciesName(speciesById(sp)!, lang);
  return (
    <div className="space-y-8">
      <header className="space-y-3">
        <Link href="/pokemon-champions/equipes" className="text-sm text-brand-text hover:underline">{t("back")}</Link>
        <h1 className="text-3xl font-semibold tracking-tight">{ta(`arch.${g.arch}`)} · {name(g.key)}</h1>
        <p className="text-sm text-muted-foreground">
          {tm.player} ·{" "}
          {tm.eventUrl ? <a className="underline underline-offset-2" href={tm.eventUrl}>{tm.event}</a> : tm.event}
          {tm.result && ` · ${tm.result}`}
          {tm.date && ` · ${gameDay(tm.date, lang)}`}
        </p>
        <div className="grid grid-cols-3 justify-items-center gap-2 rounded-xl border border-border bg-card p-4 sm:grid-cols-6">
          {tm.mons.map((m) => (
            <Link key={m} href={`/pokemon-champions/pokemon/${m}`} className="flex flex-col items-center gap-1 text-center text-xs font-medium">
              <MonSprite species={speciesById(m)!} size={72} />
              {name(m)}
            </Link>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href={`/pokemon-champions/combat?opp=${tm.id}`} className="btn-press rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-on-brand">{t("tryIt")}</Link>
          {tm.code && (
            <>
              <span className="text-sm text-muted-foreground">{t("code")}</span>
              <code className="rounded-md bg-muted px-2 py-1 font-mono text-sm tracking-wider">{tm.code}</code>
              <CopyButton text={tm.code} label={tp("copyCode")} done={tp("codeCopied")} />
              <SaveReferenceTeam name={`${tm.player} · ${tm.event}`} code={tm.code} species={tm.mons} />
            </>
          )}
          {tm.paste && <a className="text-sm font-medium text-brand-text hover:underline" href={tm.paste}>Showdown paste</a>}
        </div>
      </header>

      <section className="space-y-3">
        <h2 className="text-2xl font-bold tracking-tight">{t("guideTitle")}</h2>
        <p className="max-w-3xl">{t(`guide.${g.arch}`)} <Link href={`/pokemon-champions/styles/${g.arch}`} className="font-semibold text-brand-text hover:underline">{tst("openGuide")} →</Link></p>
        <h3 className="text-lg font-semibold">{t("rolesTitle")}</h3>
        <ul className="grid gap-2 md:grid-cols-2">
          {g.roles.map((r) => (
            <li key={r.species} className="flex items-start gap-3 rounded-xl border border-border bg-card p-3">
              <MonSprite species={speciesById(r.species)!} size={44} />
              <span className="text-sm">
                <b>{name(r.species)}</b>
                {r.roles.map((x) => <span key={x} className="block text-muted-foreground">{t(`role.${x}`)}</span>)}
              </span>
            </li>
          ))}
        </ul>
        <h3 className="text-lg font-semibold">{t("bringTitle")}</h3>
        <p className="flex flex-wrap items-center gap-1">
          {g.lead.map((m) => <span key={m} title={name(m)}><MonSprite species={speciesById(m)!} size={44} /></span>)}
        </p>
        <p className="text-sm text-muted-foreground">{t("tips")}</p>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-bold tracking-tight">{t("setsTitle")}</h2>
        <p className="text-xs text-muted-foreground">{t("setsHint")}</p>
        {/* The sheet is a client component that reads the battle screen's texts: give them to this page only. */}
        <NextIntlClientProvider messages={{ PokemonArena: messages.PokemonArena }}>
          <TeamSheet sets={sets} />
        </NextIntlClientProvider>
      </section>
      <PokemonSources smogon replica />
    </div>
  );
}
