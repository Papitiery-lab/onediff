import { seoMetadata } from "@/core/site/seo";
import { PageBand } from "@/components/common/page-band";
import { localRedirect } from "@/i18n/local-redirect";
import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { myProfiles } from "@/games/aoe4/my-profiles";
import { getPlayer } from "@/games/aoe4/aoe4world/client";
import { CustomRecordCard } from "@/games/aoe4/components/custom-games";
import { HistoryFilters, HistoryRows } from "@/games/aoe4/components/history-list";
import { filterParams, ladderCounts, readFilter } from "@/games/aoe4/history/filters";
import { loadHistory } from "@/games/aoe4/history/load";
import { AccountChips } from "@/games/aoe4/components/account-chips";
import { withParams } from "@/components/common/filter-links";

const PATH = "/aoe4/moi/parties";
type Search = { page?: string; compte?: string; type?: string; format?: string; file?: string };

export async function generateMetadata() {
  const [locale, t] = await Promise.all([getLocale(), getTranslations("Seo")]);
  // Personal page: kept out of search results.
  return seoMetadata({ path: PATH, locale, title: t("mine.title"), description: t("mine.description"), noindex: true });
}

async function Games({ searchParams }: { searchParams: Promise<Search> }) {
  const mine = await myProfiles();
  if (mine.length === 0) await localRedirect("/compte");
  const sp = await searchParams;
  // Same two choices as on a profile (kind of game, format); the addresses from before (?file=rm_team) still work.
  const filter = readFilter(sp);
  const choice = filterParams(filter);
  // One account: straight to the games list of that account (not its profile page, which is not what "My games" asks for).
  if (mine.length === 1) await localRedirect(withParams(`/aoe4/joueurs/${mine[0]}/parties`, {}, choice));

  const t = await getTranslations("Aoe4MyAccounts");
  const page = Math.min(Math.max(Number(sp.page) || 1, 1), 50);
  const only = mine.find((id) => String(id) === sp.compte);
  // Same page of every account, merged and sorted by date (two of them in one game count once).
  const [history, players] = await Promise.all([loadHistory(only ? [only] : mine, filter, page), Promise.all(mine.map((id) => getPlayer(id).catch(() => null)))]);
  const nameOf = new Map(mine.map((id, i) => [id, players[i]?.name ?? String(id)]));
  // Games per ladder, the shown accounts added up: a choice none of them has a game in is greyed.
  const counts = ladderCounts(players.flatMap((p, i) => (p && (!only || mine[i] === only) ? [p.modes] : [])));
  const keep = { compte: only ? String(only) : undefined, ...choice };

  return (
    <>
      <div className="space-y-1">
        <AccountChips accounts={mine} current={only ?? "all"} href={(id) => withParams(PATH, keep, { compte: id ? String(id) : undefined, page: undefined })} />
        <HistoryFilters path={PATH} keep={{ compte: keep.compte }} filter={filter} counts={counts} custom={history.custom} />
      </div>
      {filter.type === "custom" && <CustomRecordCard played={history.played} />}
      <Suspense fallback={<HistoryRows customOnly={filter.type === "custom"} rows={history.rows} digests={false} names={only ? undefined : nameOf} />}>
        <HistoryRows customOnly={filter.type === "custom"} rows={history.rows} names={only ? undefined : nameOf} />
      </Suspense>
      <nav aria-label={t("pages")} className="flex items-center justify-between pt-2 text-sm">
        {page > 1 ? (
          <Link className="text-brand-text hover:underline" href={withParams(PATH, keep, { page: page > 2 ? String(page - 1) : undefined })}>
            {t("newer")}
          </Link>
        ) : (
          <span />
        )}
        <span className="text-muted-foreground">{t("page", { n: page })}</span>
        {history.more ? (
          <Link className="text-brand-text hover:underline" href={withParams(PATH, keep, { page: String(page + 1) })}>
            {t("older")}
          </Link>
        ) : (
          <span />
        )}
      </nav>
    </>
  );
}

/** "Moi" tab: the games of all the signed-in player's accounts in one list, or their only account's page. */
export default async function MyGames({ searchParams }: PageProps<"/[locale]/aoe4/moi/parties">) {
  const t = await getTranslations("Aoe4MyAccounts");
  return (
    <section className="space-y-6">
      <PageBand tone="aoe4" title={t("gamesTitle")} />
      <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("loading")}</p>}>
        <Games searchParams={searchParams as Promise<Search>} />
      </Suspense>
    </section>
  );
}
