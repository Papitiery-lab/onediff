import { seoMetadata } from "@/core/site/seo";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { myProfiles } from "@/games/aoe4/my-profiles";
import { mergeGames } from "@/games/aoe4/aoe4world/accounts";
import { getPlayerGames } from "@/games/aoe4/aoe4world/client";
import { digestOrNull } from "@/games/aoe4/aoe4world/digest-cache";
import { unitIconMap } from "@/games/aoe4/data/unit-icons";
import { GameRow } from "@/games/aoe4/components/game-row";
import { GameLegend } from "@/games/aoe4/components/game-meta";
import { AccountSwitch } from "@/games/aoe4/components/account-switch";
import { BadgeShowcase } from "@/games/aoe4/components/badge-showcase";
import { MyProfileHeader } from "@/games/aoe4/components/my-profile-header";
import { withParams } from "@/components/common/filter-links";

const PATH = "/aoe4/moi/parties";
const PER_PAGE = 20;

export async function generateMetadata() {
  const [locale, t] = await Promise.all([getLocale(), getTranslations("Seo")]);
  // Personal page: kept out of search results.
  return seoMetadata({ path: PATH, locale, title: t("mine.title"), description: t("mine.description"), noindex: true });
}

async function Games({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const mine = await myProfiles();
  if (mine.length === 0) redirect("/compte");
  // One account: its own profile page already lists its games.
  if (mine.length === 1) redirect(`/aoe4/joueurs/${mine[0]}`);

  const t = await getTranslations("Aoe4MyAccounts");
  const page = Math.min(Math.max(Number((await searchParams).page) || 1, 1), 50);
  // Same page of every account, merged and sorted by date (two of them in one game count once).
  const lists = await Promise.all(
    mine.map(async (account) => ({
      account,
      games: (await getPlayerGames(account, { limit: PER_PAGE, page }).catch(() => ({ games: [] }))).games,
    })),
  );
  const games = mergeGames(lists);
  const more = lists.some((l) => l.games.length === PER_PAGE);
  const [icons, digests] = await Promise.all([unitIconMap(), Promise.all(games.map((g) => digestOrNull(g.account, g.game.game_id)))]);

  return (
    <>
      {/* Header and accounts come with the page (cached profiles); the badges keep their place while they load,
          so the games list never jumps down (layout shift, Speed Insights). */}
      <MyProfileHeader ids={mine} />
      <AccountSwitch accounts={mine} current="all" allHref={PATH} accountHref={(id) => `/aoe4/joueurs/${id}`} />
      <Suspense fallback={<div className="h-[164px] animate-pulse rounded-xl bg-muted/30" aria-hidden />}>
        <BadgeShowcase profileIds={mine} own href="/aoe4/progression#badges" />
      </Suspense>
      <p className="text-sm text-muted-foreground">{t("gamesLead")}</p>
      {games.length === 0 && <p className="py-4 text-sm text-muted-foreground">{t("noGames")}</p>}
      {games.length > 0 && <GameLegend />}
      <div className="flex flex-col gap-1.5">
        {games.map((g, i) => (
          <GameRow
            key={g.game.game_id}
            href={`/aoe4/joueurs/${g.account}/parties/${g.game.game_id}`}
            game={g.game}
            me={g.me}
            digest={digests[i]}
            icons={icons}
          />
        ))}
      </div>
      <nav aria-label={t("pages")} className="flex items-center justify-between pt-2 text-sm">
        {page > 1 ? (
          <Link className="text-brand-text hover:underline" href={withParams(PATH, {}, { page: page > 2 ? String(page - 1) : undefined })}>
            {t("newer")}
          </Link>
        ) : (
          <span />
        )}
        <span className="text-muted-foreground">{t("page", { n: page })}</span>
        {more ? (
          <Link className="text-brand-text hover:underline" href={withParams(PATH, {}, { page: String(page + 1) })}>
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
      <h1 className="text-4xl font-semibold tracking-tight">{t("gamesTitle")}</h1>
      <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("loading")}</p>}>
        <Games searchParams={searchParams as Promise<{ page?: string }>} />
      </Suspense>
    </section>
  );
}
