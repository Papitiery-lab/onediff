import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { playerPageMetadata } from "@/games/aoe4/seo";
import { Aoe4WorldError, getPlayer } from "@/games/aoe4/aoe4world/client";
import { CustomRecordCard } from "@/games/aoe4/components/custom-games";
import { HistoryFilters, HistoryRows } from "@/games/aoe4/components/history-list";
import { filterParams, ladderCounts, readFilter } from "@/games/aoe4/history/filters";
import { loadHistory } from "@/games/aoe4/history/load";
import { PlayerHead } from "@/games/aoe4/components/player-head";
import { withParams } from "@/components/common/filter-links";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type Search = { type?: string; format?: string; mode?: string; page?: string };

export async function generateMetadata({ params }: PageProps<"/[locale]/aoe4/joueurs/[id]/parties">) {
  return playerPageMetadata("player", (await params).id);
}

async function History({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Search> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const sp = await searchParams;
  const t = await getTranslations("Aoe4Player");
  // Two short choices, kind of game then format; the addresses from before (?mode=rm_2v2) still work.
  const filter = readFilter(sp);
  const page = Math.min(Math.max(Number(sp.page) || 1, 1), 50);

  let player, history;
  try {
    [player, history] = await Promise.all([getPlayer(id), loadHistory([id], filter, page)]);
  } catch (e) {
    if (e instanceof Aoe4WorldError && e.status === 404) notFound();
    throw e;
  }
  const counts = ladderCounts([player.modes]);
  const path = `/aoe4/joueurs/${id}/parties`;
  const keep = filterParams(filter);

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("history")}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <HistoryFilters path={path} filter={filter} counts={counts} custom={history.custom} />
        {filter.type === "custom" && <CustomRecordCard played={history.played} />}
        <Suspense fallback={<HistoryRows customOnly={filter.type === "custom"} rows={history.rows} digests={false} />}>
          <HistoryRows customOnly={filter.type === "custom"} rows={history.rows} />
        </Suspense>
        <nav aria-label={t("pages")} className="flex items-center justify-between pt-2 text-sm">
          {page > 1 ? (
            <Link className="text-brand-text hover:underline" href={withParams(path, keep, { page: page > 2 ? String(page - 1) : undefined })}>
              {t("newer")}
            </Link>
          ) : (
            <span />
          )}
          <span className="text-muted-foreground">{t("page", { n: page })}</span>
          {history.more ? (
            <Link className="text-brand-text hover:underline" href={withParams(path, keep, { page: String(page + 1) })}>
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
    </div>
  );
}
