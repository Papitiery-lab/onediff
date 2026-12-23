import { Link } from "@/i18n/navigation";
import { getTranslations } from "next-intl/server";
import { accountLevels, type LevelEntry } from "@/core/account/levels";
import type { AccountView } from "@/core/account/current";
import { platform } from "@/core/account/platforms";
import { RankBadge } from "@/games/aoe4/components/rank-badge";
import { MyCharacters } from "@/games/wow/components/my-characters";
import { rankLevelLabel } from "@/games/aoe4/aoe4world/stats";

/** "My levels": where each game account of the player stands, all games and platforms in one list. */
export async function LevelsSummary({ account }: { account: Pick<AccountView, "mine" | "platforms"> }) {
  const t = await getTranslations("Account.levels");
  // The Battle.net BattleTag has no level of its own: its place is taken by the characters list of the WoW group.
  const entries = (await accountLevels(account)).filter((e) => !(e.game === "wow" && e.platform === "battlenet"));
  // One block per game, in the order the games first appear; WoW is always there (its characters come from Battle.net).
  const games = [...new Set([...entries.map((e) => e.game), "wow" as const])];
  return (
    <section className="space-y-6">
      <h2 id="niveaux" className="text-2xl font-bold">{t("title")}</h2>
      {games.map((game) => (
        <div key={game} className="space-y-2">
          <h3 className="flex items-center gap-3 text-sm font-semibold tracking-wide text-info-text uppercase">
            {t(`game.${game}`)}
            <span aria-hidden className="h-px flex-1 bg-border" />
          </h3>
          {game === "wow" && <MyCharacters embedded />}
          {entries.some((e) => e.game === game) && (
            <ul className="divide-y divide-border rounded-xl border border-border bg-card px-4">
              {entries.filter((e) => e.game === game).map((e) => (
                <li key={`${e.game}-${e.platform}-${e.name}`} className="flex flex-wrap items-center gap-x-6 gap-y-2 py-3">
                  <div className="min-w-0 flex-1">
                    {e.href ? (
                      <Link href={e.href} className="font-medium hover:text-brand-text">{e.name}</Link>
                    ) : (
                      <span className="font-medium">{e.name}</span>
                    )}
                    {e.platform && <p className="text-xs text-muted-foreground">{platform(e.platform)?.name ?? e.platform}</p>}
                  </div>
                  <Levels e={e} t={t} />
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </section>
  );
}

function Levels({ e, t }: { e: LevelEntry; t: Awaited<ReturnType<typeof getTranslations<"Account.levels">>> }) {
  if (e.status === "soon") return <span className="text-sm text-muted-foreground">{t(e.game === "wow" ? "soonWow" : "soonRiot")}</span>;
  if (e.status === "down") return <span className="text-sm text-muted-foreground">{t("down")}</span>;
  return (
    <div className="flex gap-6">
      {e.ladders.map((l) => (
        <div key={l.id} className="flex items-center gap-2">
          {e.game === "aoe4" && <RankBadge level={l.rankLevel} size={36} label={false} />}
          <div>
            <p className="text-xs text-muted-foreground">{t(l.id === "rm_solo" ? "ladder.rm_solo" : l.id === "rm_team" ? "ladder.rm_team" : "ladder.1v1")}</p>
            <p className="font-mono text-sm font-semibold tabular-nums">
              {l.rating ?? "—"}
              {l.rankLevel && <span className="ml-2 font-sans text-xs font-normal text-muted-foreground">{e.game === "aoe4" ? rankLevelLabel(l.rankLevel) : l.rankLevel}</span>}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}
