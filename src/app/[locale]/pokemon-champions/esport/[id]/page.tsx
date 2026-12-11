import { Suspense } from "react";
import { io } from "next/cache";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { seoMetadata } from "@/core/site/seo";
import { gameDay, num, type Lang } from "@/i18n/format";
import { getPairings, getTournament, LIMITLESS } from "@/games/pokemon/limitless/client";
import { speciesLoose, speciesName } from "@/games/pokemon/dex";
import { buildTournamentMeta } from "@/games/pokemon/stats/tournament-meta";
import { topCut } from "@/games/pokemon/limitless/top-cut";
import { encodeTeam } from "@/games/pokemon/team-check";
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
  const meta = buildTournamentMeta([{ tour, standings: tour.standings }]);
  const topMons = (meta?.mons ?? []).slice(0, 10).flatMap((m) => {
    const sp = speciesLoose(m.name);
    return sp ? [{ sp, usage: m.usage, win: m.win }] : [];
  });
  const names = new Map(tour.standings.map((r) => [r.player, r.name || r.player]));
  const cut = topCut((await getPairings(id).catch(() => null)) ?? [], names);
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
      {topMons.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-2xl font-bold tracking-tight">{t("tourMostPlayed", { n: meta?.battles ?? 0 })}</h2>
          <ul className="flex flex-wrap gap-2">
            {topMons.map(({ sp, usage, win }) => (
              <li key={sp.id}>
                <Link href={`/pokemon-champions/pokemon/${sp.id}`} className="flex flex-col items-center rounded-xl border border-border bg-card px-2 py-1.5 text-center hover:border-info/60">
                  <MonSprite species={sp} size={48} />
                  <span className="font-mono text-sm font-bold tabular-nums">{usage.toLocaleString(lang, { maximumFractionDigits: 0 })} %</span>
                  {win !== undefined && <span className="font-mono text-xs text-muted-foreground tabular-nums">{win.toLocaleString(lang, { maximumFractionDigits: 0 })} % {t("metaWin")}</span>}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {cut.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-2xl font-bold tracking-tight">{t("tourTopCut")}</h2>
          {cut.map((round) => (
            <div key={round.size} className="space-y-1.5">
              <p className="text-xs font-semibold text-muted-foreground uppercase">{round.size === 2 ? t("tourFinal") : t("tourTopN", { n: round.size })}</p>
              <ul className="grid gap-1.5 md:grid-cols-2">
                {round.matches.map((m) => (
                  <li key={m.key} className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-sm">
                    <span className={m.winner === 1 ? "min-w-0 flex-1 truncate text-right font-bold text-success" : "min-w-0 flex-1 truncate text-right"}>{m.names[0]}</span>
                    <span className="font-mono text-xs tabular-nums">{m.score[0]}–{m.score[1]}</span>
                    <span className={m.winner === 2 ? "min-w-0 flex-1 truncate font-bold text-success" : "min-w-0 flex-1 truncate"}>{m.names[1]}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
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
                    const sp = speciesLoose(m.name);
                    return sp ? (
                      <Link key={m.id} href={`/pokemon-champions/pokemon/${sp.id}`} title={speciesName(sp, lang)}>
                        <MonSprite species={sp} size={40} />
                      </Link>
                    ) : (
                      <span key={m.id} className="px-1 text-xs">{m.name}</span>
                    );
                  })}
                </span>
                <span className="flex flex-wrap gap-1.5">
                  <Link href={`/pokemon-champions/constructeur?team=${encodeTeam(exportLimitlessTeam(r.decklist))}`} className="inline-flex items-center rounded-md border border-border px-2.5 py-1.5 text-xs font-medium transition-colors hover:border-info/60 hover:bg-muted">{t("openInBuilder")}</Link>
                  <CopyButton text={exportLimitlessTeam(r.decklist)} label={t("copyShowdown")} done={t("copied")} />
                </span>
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
