import { Link } from "@/i18n/navigation";
import { BadgeCheck } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { currentAccount } from "@/core/account/current";
import { isPausedGame } from "@/core/site/features";
import { platform, type PlatformId } from "@/core/account/platforms";
import { getPlayer } from "@/games/aoe4/aoe4world/client";
import { rankLevelLabel } from "@/games/aoe4/aoe4world/stats";
import { RankBadge } from "@/games/aoe4/components/rank-badge";
import { GameTile } from "./game-tile";

export type AccountRow = {
  key: string;
  game: string;
  name: string;
  href?: string;
  platform?: PlatformId | null;
  verified: boolean;
  level?: string | null;
  rating?: number | null;
  levelKey?: number | string;
};

/** The games a platform account (BattleTag, Riot ID) opens, with the page that will show its level. */
const PLATFORM_GAMES: Partial<Record<PlatformId, string[]>> = {
  battlenet: ["sc2", "wow"],
  riot: ["lol", "tft"],
};

/** One row per linked game account and per platform account, with the current solo level of AoE IV accounts. */
export async function accountRows(acc: NonNullable<Awaited<ReturnType<typeof currentAccount>>>): Promise<AccountRow[]> {
  const ranks = await Promise.all(
    acc.mine.map((g) =>
      g.game === "aoe4"
        ? getPlayer(g.profileId)
            // Solo when ranked, else team: a team Diamond is not "unranked" (UI/UX review, 13/12).
            .then((p) => [p.modes.rm_solo, p.modes.rm_team].find((m) => m?.rank_level && m.rank_level !== "unranked" && m.games_count > 0))
            .catch(() => undefined)
        : undefined,
    ),
  );
  const open = acc.mine.map((g, i) => ({ g, i })).filter(({ g }) => !isPausedGame(g.game));
  const rows: AccountRow[] = open.map(({ g, i }) => {
    const m = ranks[i];
    return {
      key: `${g.game}-${g.profileId}`,
      game: g.game,
      name: g.name,
      href: `/${g.game}/joueurs/${g.profileId}`,
      platform: g.platform ?? "steam",
      verified: g.verified,
      level: m?.rank_level ?? null,
      rating: m?.rating ?? null,
    };
  });
  for (const p of acc.platforms) {
    for (const game of PLATFORM_GAMES[p.platform] ?? []) {
      if (isPausedGame(game)) continue;
      rows.push({
        key: `${p.platform}-${game}-${p.externalId}`,
        game,
        name: p.label,
        platform: p.platform,
        verified: p.verified,
      });
    }
  }
  return rows;
}

/**
 * Top of "Mon profil": one row per linked game account, whatever the game or the platform (Steam, Riot, Battle.net),
 * with the game icon, the name, the platform and the level when we have it (Martin, 07/12).
 */
export async function AccountsSummary({ games }: { games?: string[] } = {}) {
  const acc = await currentAccount();
  if (!acc) return null;
  const [t, locale] = await Promise.all([
    getTranslations("AccountsSummary"),
    getLocale(),
  ]);
  const rows = (await accountRows(acc)).filter((r) => !games || games.includes(r.game));
  if (rows.length === 0) return null;
  return (
    <section
      aria-label={t("title")}
      className="mr-2.5 mb-2.5 rounded-xl border border-border bg-card p-4 shadow-stack"
    >
      <h2 className="mb-2 text-sm font-semibold text-muted-foreground">
        {t("title")}
      </h2>
      <ul className="divide-y divide-border">
        {rows.map((r) => (
          <li key={r.key} className="flex items-center gap-3 py-2">
            <GameTile game={r.game} className="size-9 shrink-0 rounded-[9px]" />
            <div className="min-w-0 flex-1">
              {r.href ? (
                <Link
                  href={r.href}
                  className="font-medium hover:text-brand-text"
                >
                  {r.name}
                </Link>
              ) : (
                <span className="font-medium">{r.name}</span>
              )}
              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                {r.verified && (
                  <BadgeCheck className="size-3.5 text-success" aria-hidden />
                )}
                {platform(r.platform)?.name ?? "—"}
              </span>
            </div>
            {r.level ? (
              <div className="flex items-center gap-2">
                <RankBadge level={r.level} size={28} label={false} />
                <span className="text-sm">
                  {rankLevelLabel(r.level, locale === "en" ? "en" : "fr")}
                </span>
                <span className="font-mono text-sm font-semibold tabular-nums">
                  {r.rating ?? ""}
                </span>
              </div>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
