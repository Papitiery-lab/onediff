import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { playerPageMetadata } from "@/games/aoe4/seo";
import { Aoe4WorldError, getPlayer, getPlayerGames } from "@/games/aoe4/aoe4world/client";
import { isListedMode, modeLabel, modeOrder } from "@/games/aoe4/aoe4world/labels";
import { DigestedRows, GameRows } from "@/games/aoe4/components/player-game-rows";
import { CustomGamesCard } from "@/games/aoe4/components/custom-games";
import { PlayerHead } from "@/games/aoe4/components/player-head";
import { FilterLinks, withParams } from "@/components/common/filter-links";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Lang } from "@/i18n/format";

type Search = { mode?: string; page?: string };
/** Games fetched per page; 10 show first, then "Show more" adds 10 (audit 22/12). */
const PER_PAGE = 30;

export async function generateMetadata({ params }: PageProps<"/[locale]/aoe4/joueurs/[id]/parties">) {
  return playerPageMetadata("player", (await params).id);
}

async function History({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Search> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const sp = await searchParams;
  const [lang, t] = await Promise.all([getLocale() as Promise<Lang>, getTranslations("Aoe4Player")]);
  const filter = sp.mode && /^(rm|qm)_\w+$/.test(sp.mode) ? sp.mode : undefined;
  const page = Math.min(Math.max(Number(sp.page) || 1, 1), 50);

  let player, games;
  try {
    [player, games] = await Promise.all([getPlayer(id), getPlayerGames(id, { limit: PER_PAGE, page, leaderboard: filter })]);
  } catch (e) {
    if (e instanceof Aoe4WorldError && e.status === 404) notFound();
    throw e;
  }
  const modes = Object.entries(player.modes)
    .filter(([key, m]) => m.games_count > 0 && m.rating !== undefined && key !== "rm_1v1" && isListedMode(key))
    .sort((a, b) => modeOrder(a[0]) - modeOrder(b[0]));
  const recent = games.games.map((g) => ({ g, me: g.teams.flat().find((x) => x.player.profile_id === id)?.player }));
  const path = `/aoe4/joueurs/${id}/parties`;

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("history")}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <FilterLinks
          label={t("gameMode")}
          current={filter ?? "all"}
          items={[
            { value: "all", label: t("allModes"), href: path },
            ...modes.map(([key]) => ({ value: key, label: modeLabel(key, lang), href: withParams(path, {}, { mode: key }) })),
          ]}
        />
        {recent.length === 0 && <p className="py-4 text-sm text-muted-foreground">{t("noGames")}</p>}
        <Suspense fallback={<GameRows id={id} recent={recent} initial={10} />}>
          <DigestedRows id={id} recent={recent} initial={10} />
        </Suspense>
        <nav aria-label={t("pages")} className="flex items-center justify-between pt-2 text-sm">
          {page > 1 ? (
            <Link className="text-brand-text hover:underline" href={withParams(path, { mode: filter }, { page: String(page - 1) })}>
              {t("newer")}
            </Link>
          ) : (
            <span />
          )}
          <span className="text-muted-foreground">{t("page", { n: page })}</span>
          {recent.length === PER_PAGE ? (
            <Link className="text-brand-text hover:underline" href={withParams(path, { mode: filter }, { page: String(page + 1) })}>
              {t("older")}
            </Link>
          ) : (
            <span />
          )}
        </nav>
      </CardContent>
    </Card>
  );
}

/** Custom games sit under the first page of the full history only: they have no mode and no pages of their own. */
async function Custom({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Search> }) {
  const [id, sp] = [Number((await params).id), await searchParams];
  if (!Number.isInteger(id) || sp.mode || (Number(sp.page) || 1) > 1) return null;
  return <CustomGamesCard id={id} />;
}

async function Head({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  return <PlayerHead id={id} current="parties" own={false} />;
}

export default function PlayerGamesPage({ params, searchParams }: PageProps<"/[locale]/aoe4/joueurs/[id]/parties">) {
  return (
    <div className="space-y-6">
      <Suspense fallback={<div className="h-24 animate-pulse rounded-xl bg-muted/40" aria-hidden />}>
        <Head params={params} />
      </Suspense>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted/30" aria-hidden />}>
        <History params={params} searchParams={searchParams as Promise<Search>} />
      </Suspense>
      <Suspense fallback={null}>
        <Custom params={params} searchParams={searchParams as Promise<Search>} />
      </Suspense>
    </div>
  );
}
