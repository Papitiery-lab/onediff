import { seoMetadata } from "@/core/site/seo";
import { localRedirect } from "@/i18n/local-redirect";
import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { myProfiles } from "@/games/aoe4/my-profiles";
import { mergeGames } from "@/games/aoe4/aoe4world/accounts";
import { getPlayer, getPlayerGames } from "@/games/aoe4/aoe4world/client";
import { digestOrNull } from "@/games/aoe4/aoe4world/digest-cache";
import { unitIconMap } from "@/games/aoe4/data/unit-icons";
import { CustomGamesCard } from "@/games/aoe4/components/custom-games";
import { GameRow } from "@/games/aoe4/components/game-row";
import { ShowMore } from "@/components/common/show-more";
import { GameLegend } from "@/games/aoe4/components/game-meta";
import { AccountChips } from "@/games/aoe4/components/account-chips";
import { FilterLinks, withParams } from "@/components/common/filter-links";

const PATH = "/aoe4/moi/parties";
const PER_PAGE = 30;
const FILES = ["rm_solo", "rm_team", "rm_2v2", "rm_3v3", "rm_4v4"] as const;

export async function generateMetadata() {
  const [locale, t] = await Promise.all([getLocale(), getTranslations("Seo")]);
  // Personal page: kept out of search results.
  return seoMetadata({ path: PATH, locale, title: t("mine.title"), description: t("mine.description"), noindex: true });
}

async function Games({ searchParams }: { searchParams: Promise<{ page?: string; compte?: string; file?: string }> }) {
  const mine = await myProfiles();
  if (mine.length === 0) await localRedirect("/compte");
  // One account: straight to the games list of that account (not its profile page, which is not what "My games" asks for).
  if (mine.length === 1) await localRedirect(`/aoe4/joueurs/${mine[0]}/parties`);

  const t = await getTranslations("Aoe4MyAccounts");
  const sp = await searchParams;
  const page = Math.min(Math.max(Number(sp.page) || 1, 1), 50);
  // Ladder filter (Martin, 06/12): solo or team, and inside team 2v2, 3v3 or 4v4.
  const file = FILES.find((f) => f === sp.file);
  // Same page of every account, merged and sorted by date (two of them in one game count once).
  const lists = await Promise.all(
    mine.map(async (account) => ({
      account,
      games: (await getPlayerGames(account, { limit: PER_PAGE, page, leaderboard: file }).catch(() => ({ games: [] }))).games,
    })),
  );
  const all = mergeGames(lists);
  // Chips only for the accounts that have games in this list (Martin, 06/12).
  const withGames = mine.filter((id) => all.some((g) => g.account === id));
  const only = withGames.find((id) => String(id) === sp.compte);
  const games = only ? all.filter((g) => g.account === only) : all;
  const more = lists.some((l) => (!only || l.account === only) && l.games.length === PER_PAGE);
  const keep = { compte: only ? String(only) : undefined, file };
  const players = await Promise.all(withGames.map((id) => getPlayer(id).catch(() => null)));
  const nameOf = new Map(withGames.map((id, i) => [id, players[i]?.name ?? String(id)]));
  const team = file === "rm_team" || file === "rm_2v2" || file === "rm_3v3" || file === "rm_4v4";
  const [icons, digests] = await Promise.all([unitIconMap(), Promise.all(games.map((g) => digestOrNull(g.account, g.game.game_id)))]);

  return (
    <>
      <div className="space-y-1">
        <AccountChips accounts={withGames} current={only ?? "all"} href={(id) => withParams(PATH, keep, { compte: id ? String(id) : undefined, page: undefined })} />
        <FilterLinks
          label={t("fileLabel")}
          current={team && file !== "rm_team" ? "rm_team" : (file ?? "all")}
          items={(["all", "rm_solo", "rm_team"] as const).map((f) => ({
            value: f,
            label: t(`file.${f}`),
            href: withParams(PATH, keep, { file: f === "all" ? undefined : f, page: undefined }),
          }))}
        />
        {team && (
          <FilterLinks
            label={t("teamSizeLabel")}
            current={file}
            items={(["rm_team", "rm_2v2", "rm_3v3", "rm_4v4"] as const).map((f) => ({
              value: f,
              label: t(`file.${f === "rm_team" ? "allTeam" : f}`),
              href: withParams(PATH, keep, { file: f, page: undefined }),
            }))}
          />
        )}
      </div>
      {games.length === 0 && <p className="py-4 text-sm text-muted-foreground">{t("noGames")}</p>}
      {games.length > 0 && <GameLegend />}
      <ShowMore
        initial={10}
        className="flex flex-col gap-1.5"
        items={games.map((g, i) => (
          <GameRow
            key={g.game.game_id}
            href={`/aoe4/joueurs/${g.account}/parties/${g.game.game_id}`}
            game={g.game}
            me={g.me}
            digest={digests[i]}
            icons={icons}
            account={g.account}
            accountName={withGames.length > 1 && !only ? nameOf.get(g.account) : undefined}
          />
        ))}
      />
      <nav aria-label={t("pages")} className="flex items-center justify-between pt-2 text-sm">
        {page > 1 ? (
          <Link className="text-brand-text hover:underline" href={withParams(PATH, {}, { ...keep, page: page > 2 ? String(page - 1) : undefined })}>
            {t("newer")}
          </Link>
        ) : (
          <span />
        )}
        <span className="text-muted-foreground">{t("page", { n: page })}</span>
        {more ? (
          <Link className="text-brand-text hover:underline" href={withParams(PATH, {}, { ...keep, page: String(page + 1) })}>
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
/** Custom games of the player's accounts, under the first page of the full history (they have no ladder and no pages). */
async function Custom({ searchParams }: { searchParams: Promise<{ page?: string; compte?: string; file?: string }> }) {
  const [mine, sp] = await Promise.all([myProfiles(), searchParams]);
  if (mine.length < 2 || sp.file || (Number(sp.page) || 1) > 1) return null;
  const only = mine.find((id) => String(id) === sp.compte);
  return <CustomGamesCard id={only ?? mine} />;
}

export default async function MyGames({ searchParams }: PageProps<"/[locale]/aoe4/moi/parties">) {
  const t = await getTranslations("Aoe4MyAccounts");
  return (
    <section className="space-y-6">
      <h1 className="text-4xl font-semibold tracking-tight">{t("gamesTitle")}</h1>
      <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("loading")}</p>}>
        <Games searchParams={searchParams as Promise<{ page?: string; compte?: string; file?: string }>} />
      </Suspense>
      <Suspense fallback={null}>
        <Custom searchParams={searchParams as Promise<{ page?: string; compte?: string; file?: string }>} />
      </Suspense>
    </section>
  );
}
