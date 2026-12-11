import { ArrowLeft } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { seoMetadata } from "@/core/site/seo";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { getChampions, getRunes, getVersion } from "@/games/lol/data/ddragon";
import { queueName, type T } from "@/games/lol/components/game-card";
import { ChampIcon, makeDd } from "@/games/lol/components/game-parts";
import { RankTag } from "@/games/lol/components/rank-tag";
import { getAccount, getLiveGame, hasRiotKey, type LiveParticipant } from "@/games/lol/riot/client";
import { isPlatform, parseRiotId, riotIdSlug, type Platform } from "@/games/lol/riot/regions";

function Name({ p, platform }: { p: LiveParticipant; platform: Platform }) {
  const id = p.riotId ? parseRiotId(p.riotId) : null;
  if (!id) return <span className="truncate text-muted-foreground">—</span>;
  return (
    <Link href={`/lol/joueurs/${platform}/${riotIdSlug(id.gameName, id.tagLine)}`} className="truncate hover:text-brand-text hover:underline">
      {id.gameName}
      <span className="text-muted-foreground">#{id.tagLine}</span>
    </Link>
  );
}

async function Live({ params }: { params: Promise<{ platform: string; riotId: string }> }) {
  const [t, tg, { platform: p, riotId }] = await Promise.all([getTranslations("LolLive"), getTranslations("LolGame"), params]);
  if (!isPlatform(p) || !hasRiotKey()) notFound();
  const platform: Platform = p;
  const id = parseRiotId(decodeURIComponent(riotId));
  if (!id) notFound();
  const back = `/lol/joueurs/${platform}/${riotIdSlug(id.gameName, id.tagLine)}`;
  let data;
  try {
    const account = await getAccount(platform, id.gameName, id.tagLine);
    const [game, version, champions, runes] = account ? await Promise.all([getLiveGame(platform, account.puuid), getVersion(), getChampions(), getRunes()]) : [null, "", [], []];
    data = { account, game, dd: makeDd(version, champions, runes) };
  } catch (e) {
    console.error(e);
    return <p className="text-danger">{e instanceof Error && e.message ? e.message : "Riot ne répond pas, réessaie dans une minute."}</p>;
  }
  const { account, game, dd } = data;
  if (!account) return <p className="text-muted-foreground">{t("unknown")}</p>;
  const header = (
    <Link href={back} className="inline-flex items-center gap-1 text-sm text-brand-text hover:underline">
      <ArrowLeft className="size-4" aria-hidden /> {t("back")}
    </Link>
  );
  if (!game) {
    return (
      <div className="space-y-4">
        {header}
        <div className="rounded-xl border border-border bg-card p-6">
          <h1 className="text-xl font-semibold">
            {account.gameName}#{account.tagLine}
          </h1>
          <p className="mt-2 text-muted-foreground">{t("notPlaying")}</p>
        </div>
      </div>
    );
  }
  const minutes = Math.max(0, Math.floor((game.gameLength + 3) / 60));
  const flex = game.gameQueueConfigId === 440;
  const teams = [100, 200].map((tid) => ({ tid, players: game.participants.filter((x) => x.teamId === tid) }));
  const bans = game.bannedChampions?.filter((b) => b.championId > 0) ?? [];
  return (
    <div className="space-y-5">
      {header}
      <header className="rounded-xl border border-border bg-card p-4">
        <p className="inline-flex items-center gap-2 text-xs font-semibold text-danger">
          <span className="size-2 animate-pulse rounded-full bg-danger" aria-hidden /> {t("live")}
        </p>
        <h1 className="text-2xl font-semibold">
          {account.gameName}#{account.tagLine}
        </h1>
        <p className="text-sm text-muted-foreground">
          {queueName(tg as T, game.gameQueueConfigId)} · {t("minutes", { n: minutes })}
        </p>
      </header>
      <div className="grid gap-4 md:grid-cols-2">
        {teams.map((team) => {
          const mine = team.players.some((x) => x.puuid === account.puuid);
          return (
            <section key={team.tid} className={cn("rounded-xl border-l-4 border-y border-r border-border bg-card p-3", team.tid === 100 ? "border-l-info" : "border-l-danger")}>
              <h2 className="mb-2 text-sm font-semibold text-muted-foreground">{mine ? t("myTeam") : t("enemyTeam")}</h2>
              <ul className="space-y-1.5">
                {team.players.map((x) => (
                  <li key={x.puuid} className={cn("flex min-w-0 items-center gap-2 rounded-lg p-1.5", x.puuid === account.puuid && "bg-brand/10")}>
                    <ChampIcon dd={dd} p={{ championId: x.championId, championName: "" }} size={36} />
                    <span className="min-w-0 flex-1 text-sm">
                      <Name p={x} platform={platform} />
                    </span>
                    <RankTag platform={platform} puuid={x.puuid} flex={flex} unranked={t("unranked")} />
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
      {bans.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-sm font-semibold text-muted-foreground">{t("bans")}</h2>
          <ul className="flex flex-wrap gap-1.5">
            {bans.map((b) => (
              <li key={`${b.teamId}-${b.pickTurn}`} className="rounded-md border-2 border-border">
                <ChampIcon dd={dd} p={{ championId: b.championId, championName: "" }} size={30} className="opacity-70 grayscale" />
              </li>
            ))}
          </ul>
        </section>
      )}
      <p className="text-xs text-muted-foreground">{t("refresh")}</p>
    </div>
  );
}

export async function generateMetadata({ params }: PageProps<"/[locale]/lol/joueurs/[platform]/[riotId]/en-direct">) {
  const { platform, riotId } = await params;
  const [locale, t] = await Promise.all([getLocale(), getTranslations("Seo")]);
  const name = decodeURIComponent(riotId).replace(/-([^-]*)$/, "#$1");
  return seoMetadata({ path: `/lol/joueurs/${platform}/${riotId}/en-direct`, locale, title: t("lolPlayer.title", { name }), description: t("lolPlayer.description", { name }), noindex: true });
}

export default function LolLive({ params }: PageProps<"/[locale]/lol/joueurs/[platform]/[riotId]/en-direct">) {
  return (
    <Suspense fallback={<p className="animate-pulse text-muted-foreground">…</p>}>
      <Live params={params} />
    </Suspense>
  );
}
