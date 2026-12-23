import { mapName } from "@/games/aoe4/maps/maps";
import { PageBand } from "@/components/common/page-band";
import { pageTitle } from "@/i18n/page-title";
import { Link } from "@/i18n/navigation";
import { Suspense } from "react";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import { averageRating, bestGames, getTopLadder, topMeta, type TopGame } from "@/games/aoe4/tools/top-games";
import { ResultMark } from "@/components/common/result-mark";
import { flagSrc } from "@/games/aoe4/components/civ-flag";
import { Card, CardContent } from "@/components/ui/card";
import { getTranslations, getLocale } from "next-intl/server";
import { useTranslations, useLocale } from "next-intl";
import type { Lang } from "@/i18n/format";

export const generateMetadata = pageTitle("bestGames", { path: "/aoe4/outils/meilleures-parties" });

const minutes = (s: number) => `${Math.floor(s / 60)} min ${String(Math.round(s % 60)).padStart(2, "0")}`;
const pct = (n: number, lang = "fr") => `${n.toFixed(0)}${lang === "en" ? "%" : " %"}`;
const day = (iso: string, lang: string) =>
  new Date(iso).toLocaleDateString(lang === "en" ? "en-GB" : "fr-FR", { weekday: "short", day: "numeric", month: "short", timeZone: "Europe/Paris" });

function GameRow({ g, top }: { g: TopGame; top: Set<number> }) {
  const lang = useLocale() as Lang;
  const tr = useTranslations("Aoe4BestGames");
  const players = g.teams.flat().map((t) => t.player);
  const anchor = players.find((p) => top.has(p.profile_id)) ?? players[0];
  return (
    // The whole row opens the analysis (stretched link); the player and aoe4world links sit above it.
    <li className="relative space-y-2 rounded-md py-3 transition-colors hover:bg-muted/40">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <span>
          <span className="score mr-2 text-sm text-foreground">{averageRating(g)}</span>
          {mapName(g.map, lang)} · {minutes(g.duration)} · {day(g.started_at, lang)}
        </span>
        <span className="flex gap-3">
          <Link
            href={`/aoe4/joueurs/${anchor.profile_id}/parties/${g.game_id}`}
            className="text-brand-text after:absolute after:inset-0 after:content-[''] hover:underline"
          >
            {tr("analyze")}</Link>
          <a
            href={`https://aoe4world.com/players/${anchor.profile_id}/games/${g.game_id}`}
            target="_blank"
            rel="noreferrer"
            className="hit relative z-10 hover:text-foreground hover:underline"
          >
            aoe4world
          </a>
        </span>
      </div>
      <div className="grid gap-1 sm:grid-cols-2">
        {players.map((p) => (
          <p key={p.profile_id} className="flex min-w-0 items-center gap-2 text-sm">
            <ResultMark result={p.result} />
            {/* eslint-disable-next-line @next/next/no-img-element -- tiny static flag */}
            <img
              src={flagSrc(p.civilization)}
              alt={civLabel(p.civilization, lang)}
              title={civLabel(p.civilization, lang)}
              width={30}
              height={20}
              loading="lazy"
              className="h-4 w-[24px] shrink-0 rounded-[2px] object-cover"
            />
            <Link href={`/aoe4/joueurs/${p.profile_id}`} className="relative z-10 -my-2.5 truncate py-2.5 font-medium hover:text-brand-text">
              {p.name}
            </Link>
            {p.rating ? <span className="shrink-0 text-muted-foreground tabular-nums">{p.rating}</span> : null}
          </p>
        ))}
      </div>
    </li>
  );
}

async function Content() {
  const lang = (await getLocale()) as Lang;
  const t = await getTranslations("Aoe4BestGames");
  const { players, games } = await getTopLadder();
  const top = new Set(players.map((p) => p.profile_id));
  const best = bestGames(games);
  const meta = topMeta(games, top);
  if (!best.length) return <p className="text-muted-foreground">{t("noRecentFinishedGameAmong")}</p>;

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_18rem]">
      <section className="min-w-0 space-y-2">
        <h2 className="text-lg font-semibold">{t("theGames")}</h2>
        <p className="text-sm text-muted-foreground">
          {t("the20GamesWithThe")}</p>
        <Card>
          <CardContent>
            <ul className="divide-y divide-border">
              {best.map((g) => (
                <GameRow key={g.game_id} g={g} top={top} />
              ))}
            </ul>
          </CardContent>
        </Card>
      </section>
      <section className="space-y-2">
        <h2 className="text-lg font-semibold">{t("whatTheTop50Play")}</h2>
        <p className="text-sm text-muted-foreground">
          {t("overTheir")}{" "}{meta.games} {t("lastGamesThatIs")}{" "}{meta.picks} {t("civilizationPicks")}</p>
        <ul className="space-y-1.5">
          {meta.civs.map((c) => (
            <li key={c.civilization} className="text-sm">
              <div className="flex justify-between gap-3">
                <span className="flex items-center gap-2">
                  {/* eslint-disable-next-line @next/next/no-img-element -- tiny static flag */}
                  <img src={flagSrc(c.civilization)} alt="" width={30} height={20} loading="lazy" className="h-4 w-[24px] rounded-[2px] object-cover" />
                  {civLabel(c.civilization, lang)}
                </span>
                <span className="tabular-nums text-muted-foreground">
                  {c.picks} · {pct(c.winRate, lang)} {t("winRate")}</span>
              </div>
              <span className="mt-1 block h-1.5 bg-muted" aria-hidden>
                <span className="block h-full bg-brand" style={{ width: `${Math.min(100, c.share * 3)}%` }} />
              </span>
            </li>
          ))}
        </ul>
        <p className="text-xs text-muted-foreground">
          {t("theWinRateCoversFew")}{" "}
          <Link href="/aoe4/civilisations?rang=conqueror" className="text-brand-text hover:underline">
            {t("conquerorsTierList")}</Link>
          .
        </p>
      </section>
    </div>
  );
}

export default function BestGamesPage() {
  const t = useTranslations("Aoe4BestGames");
  return (
    <section className="space-y-5">
      <PageBand tone="aoe4" title={t("bestGames")} />
      <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("loadingGames")}</p>}>
        <Content />
      </Suspense>
    </section>
  );
}
