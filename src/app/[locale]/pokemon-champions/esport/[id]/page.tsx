import { Suspense } from "react";
import { io } from "next/cache";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { seoMetadata } from "@/core/site/seo";
import { gameDay, num, type Lang } from "@/i18n/format";
import { getTournament, LIMITLESS } from "@/games/pokemon/limitless/client";
import { speciesByName, speciesName } from "@/games/pokemon/dex";
import { exportLimitlessTeam } from "@/games/pokemon/showdown";
import { CopyButton } from "@/games/pokemon/components/copy-button";
import { MonSprite } from "@/games/pokemon/components/marks";
import { PokemonSources } from "@/games/pokemon/components/sources";
import { pokemonPredTournament } from "@/games/pokemon/predictions";
import { requestTime } from "@/esport/components/format";
import { VoteSlot } from "@/esport/components/vote-slot";
import { votingState } from "@/core/predictions/scoring";

export async function generateMetadata({ params }: PageProps<"/[locale]/pokemon-champions/esport/[id]">) {
  const { id } = await params;
  const [t, locale, tour] = await Promise.all([getTranslations("Pokemon"), getLocale(), getTournament(id)]);
  if (!tour) return {};
  return seoMetadata({ path: `/pokemon-champions/esport/${id}`, locale, title: tour.name, description: t("tournamentDescription", { name: tour.name }) });
}

export default function Tournament({ params }: PageProps<"/[locale]/pokemon-champions/esport/[id]">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted/60" />}>
      <Body params={params} />
    </Suspense>
  );
}

async function Body({ params }: { params: PageProps<"/[locale]/pokemon-champions/esport/[id]">["params"] }) {
  const { id } = await params;
  const [t, tp, lang, tour] = await Promise.all([getTranslations("Pokemon"), getTranslations("Predictions"), getLocale() as Promise<Lang>, getTournament(id)]);
  if (!tour) notFound();
  await io();
  const now = requestTime();
  const pred = await pokemonPredTournament(id).catch(() => null);
  const matches = (pred?.matches ?? []).filter((m) => votingState(m, now) === "open" || m.winner);
  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <Link href="/pokemon-champions/esport" className="text-sm text-brand-text hover:underline">← {t("esportTitle")}</Link>
        <h1 className="text-3xl font-semibold tracking-tight">{tour.name}</h1>
        <p className="text-sm text-muted-foreground">
          {gameDay(tour.date, lang)} · {tour.format || "VGC"} · {t("players", { n: num(tour.players, lang) })}
          {tour.organizer && ` · ${tour.organizer}`} ·{" "}
          <a className="underline underline-offset-2" href={`${LIMITLESS}/tournament/${tour.id}`}>Limitless</a>
        </p>
      </header>
      {matches.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-2xl font-bold tracking-tight">{tp("title")}</h2>
          <p className="text-sm text-muted-foreground">{tp("pokemonHint")}</p>
          <ul className="grid gap-3 md:grid-cols-2">
            {matches.map((m) => (
              <li key={m.key} className="overflow-hidden rounded-xl border border-border bg-card">
                <p className="px-4 py-3 font-medium">
                  <span className={m.winner === 1 ? "text-success" : ""}>{m.opponents[0]}</span> <span className="text-muted-foreground">vs</span> <span className={m.winner === 2 ? "text-success" : ""}>{m.opponents[1]}</span>
                </p>
                <VoteSlot game="pokemon-champions" tournament={id} match={m} now={now} />
              </li>
            ))}
          </ul>
        </section>
      )}
      <ol className="space-y-2">
        {tour.standings.map((r) => (
          <li key={`${r.player}-${r.placing}`} className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-border bg-card px-4 py-3">
            <span className="w-8 font-mono text-sm font-bold tabular-nums">{r.placing ?? "–"}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{r.name}</span>
              <span className="font-mono text-xs text-muted-foreground tabular-nums">{r.record.wins}-{r.record.losses}{r.record.ties ? `-${r.record.ties}` : ""}</span>
            </span>
            {r.decklist ? (
              <>
                <span className="flex items-center">
                  {r.decklist.map((m) => {
                    const sp = speciesByName(m.name);
                    return sp ? (
                      <Link key={m.id} href={`/pokemon-champions/pokemon/${sp.id}`} title={speciesName(sp, lang)}>
                        <MonSprite species={sp} size={40} />
                      </Link>
                    ) : (
                      <span key={m.id} className="px-1 text-xs">{m.name}</span>
                    );
                  })}
                </span>
                <CopyButton text={exportLimitlessTeam(r.decklist)} label={t("copyShowdown")} done={t("copied")} />
              </>
            ) : (
              <span className="text-xs text-muted-foreground">{t("noTeam")}</span>
            )}
          </li>
        ))}
      </ol>
      <PokemonSources limitless />
    </div>
  );
}
