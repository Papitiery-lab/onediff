import { getLocale, getTranslations } from "next-intl/server";
import { PageBand } from "@/components/common/page-band";
import { Suspense } from "react";
import { currentUser } from "@/core/account/current";
import { num, type Lang } from "@/i18n/format";
import { Link } from "@/i18n/navigation";
import { rateGame } from "@/games/lol/analysis/rating";
import { ChampIcon, makeDd, Score } from "@/games/lol/components/game-parts";
import { RankEmblem } from "@/games/lol/components/rank-emblem";
import { loadProfile } from "@/games/lol/players/load";
import { riotAccounts, riotHref } from "@/games/lol/players/mine";
import { hasRiotKey } from "@/games/lol/riot/client";
import { getDb } from "@/core/db";
import { GameCard, type T } from "@/games/lol/components/game-card";
import { RankHistory } from "@/games/lol/components/rank-history";
import { rankHistory, rankScore, recordRanks, type RankSnapshot } from "@/games/lol/players/history";

export async function generateMetadata() {
  const t = await getTranslations("LolAccounts");
  return { title: t("title") };
}

async function Cumul() {
  const [t, tp, lang] = await Promise.all([getTranslations("LolAccounts"), getTranslations("LolProfile"), getLocale() as Promise<Lang>]);
  const signed = await currentUser();
  if (!signed) return <p className="text-muted-foreground">{t("signIn")}</p>;
  const mine = (await riotAccounts("lol")).filter((a) => a.kind === "mine");
  if (mine.length === 0) return <p className="text-muted-foreground">{t("none")} <Link href="/compte#ajout-riot" className="text-brand-text hover:underline">{tp("mine")}</Link></p>;
  if (!hasRiotKey()) return <p className="text-muted-foreground">{tp("noKey")}</p>;
  const loaded = await Promise.all(mine.map((a) => loadProfile(a.platform, a.gameName, a.tagLine, "all", 10)));
  const rows = loaded.flatMap((d, i) =>
    "matches" in d && d.account
      ? d.matches.flatMap((m) => {
          const puuid = d.account?.puuid;
          const me = rateGame(m).find((r) => r.p.puuid === puuid);
          return me && m.info.gameDuration >= 240 ? [{ m, me, account: i }] : [];
        })
      : [],
  );
  const first = loaded.find((d) => "version" in d);
  const dd = first && "version" in first && first.version && first.champions && first.runes ? makeDd(first.version, first.champions, first.runes) : null;
  const n = rows.length;
  // Combined history: the best rank of the day among my accounts, and my games of all accounts mixed, newest first.
  const db = await getDb().catch(() => null);
  const merged = new Map<string, RankSnapshot>();
  if (db) {
    for (const d of loaded) {
      if (!("account" in d) || !d.account || !("ranks" in d)) continue;
      const puuid = d.account.puuid;
      const hist = await recordRanks(db, "lol", puuid, d.ranks ?? []).then(() => rankHistory(db, "lol", puuid)).catch(() => []);
      for (const h of hist) {
        const k = `${h.queue}|${h.day}`;
        const cur = merged.get(k);
        if (!cur || rankScore(h) > rankScore(cur)) merged.set(k, h);
      }
    }
  }
  const history = [...merged.values()].sort((a, b) => b.day.localeCompare(a.day));
  const tg = await getTranslations("LolGame");
  const games = rows
    .map((r) => ({ ...r, when: r.m.info.gameEndTimestamp ?? r.m.info.gameCreation }))
    .sort((a, b) => b.when - a.when)
    .slice(0, 20);
  const sum = (f: (r: (typeof rows)[number]) => number) => rows.reduce((s, r) => s + f(r), 0);
  const wins = rows.filter((r) => r.me.p.win).length;
  const champs = new Map<number, number>();
  for (const r of rows) champs.set(r.me.p.championId, (champs.get(r.me.p.championId) ?? 0) + 1);
  return (
    <div className="space-y-8">
      <section className="grid gap-3 sm:grid-cols-2">
        {mine.map((a, i) => {
          const d = loaded[i];
          const solo = "ranks" in d ? d.ranks?.find((e) => e.queueType === "RANKED_SOLO_5x5") : undefined;
          return (
            <Link key={`${a.gameName}#${a.tagLine}`} href={riotHref("lol", a)} className="flex items-center gap-3 rounded-xl border border-border bg-card p-4 transition-colors hover:border-info">
              {solo ? <RankEmblem tier={solo.tier} size={56} /> : <span className="size-14 shrink-0 rounded-full bg-muted/50" aria-hidden />}
              <div className="min-w-0">
                <p className="truncate font-semibold">
                  {a.gameName}
                  <span className="text-muted-foreground">#{a.tagLine}</span>
                </p>
                <p className="text-sm text-muted-foreground">
                  {solo ? `${tp(`tier${solo.tier}` as "tierGOLD")}${["MASTER", "GRANDMASTER", "CHALLENGER"].includes(solo.tier) ? "" : ` ${solo.rank}`} · ${tp("lp", { n: solo.leaguePoints })}` : tp("unranked")}
                </p>
              </div>
            </Link>
          );
        })}
      </section>
      {n > 0 && dd && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">{t("together", { n, accounts: mine.length })}</h2>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            <Box label={tp("winrate")} value={`${Math.round((wins / n) * 100)} %`} sub={tp("wl", { w: wins, l: n - wins })} />
            <Box label={tp("avgKda")} value={`${num(sum((r) => r.me.p.kills) / n, lang, 1)} / ${num(sum((r) => r.me.p.deaths) / n, lang, 1)} / ${num(sum((r) => r.me.p.assists) / n, lang, 1)}`} />
            <Box label={tp("csMin")} value={num(sum((r) => (r.me.p.totalMinionsKilled + r.me.p.neutralMinionsKilled) / (r.m.info.gameDuration / 60)) / n, lang, 1)} />
            <div className="rounded-xl border border-border bg-card p-3">
              <p className="text-xs text-muted-foreground">{tp("avgScore")}</p>
              <div className="mt-1">
                <Score rating={{ score: Math.round(sum((r) => r.me.rating.score) / n), axes: {} }} lang={lang} />
              </div>
            </div>
            <div className="col-span-2 rounded-xl border border-border bg-card p-3 lg:col-span-1">
              <p className="text-xs text-muted-foreground">{tp("champions")}</p>
              <ul className="mt-1 flex flex-wrap gap-1">
                {[...champs.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([cid]) => (
                  <li key={cid}>
                    <ChampIcon dd={dd} p={{ championId: cid, championName: "" }} size={28} />
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}
      {dd && (
        <>
          <RankHistory rows={history} queues={[{ id: "RANKED_SOLO_5x5", label: tp("rankedSolo") }, { id: "RANKED_FLEX_SR", label: tp("rankedFlex") }]} />
          {games.length > 0 && (
            <section className="space-y-2">
              <h2 className="text-lg font-semibold">{t("allGames")}</h2>
              <div className="space-y-2">
                {games.map(({ m, me, account }) => {
                  const a = mine[account];
                  const puuid = me.p.puuid;
                  return (
                    <GameCard key={`${account}-${m.metadata.matchId}`} m={m} rated={rateGame(m)} me={me} puuid={puuid} platform={a.platform} dd={dd} t={tg as T} lang={lang} hrefBase={riotHref("lol", a)} />
                  );
                })}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}

function Box({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-xl border border-border bg-card p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="score">{value}</p>
      {sub && <p className="text-xs text-muted-foreground">{sub}</p>}
    </div>
  );
}

export default async function LolAccounts() {
  const t = await getTranslations("LolAccounts");
  return (
    <section className="space-y-6">
      <PageBand tone="lol" title={t("title")} />
      <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("loading")}</p>}>
        <Cumul />
      </Suspense>
    </section>
  );
}
