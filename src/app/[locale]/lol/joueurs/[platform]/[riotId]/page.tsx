import { Link } from "@/i18n/navigation";
import { seoMetadata } from "@/core/site/seo";
import { getLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DDRAGON, getChampions, getRunes, getVersion } from "@/games/lol/data/ddragon";
import {
  getAccount,
  getMatch,
  getMatchIds,
  getRanks,
  getSummoner,
  hasRiotKey,
  RiotError,
  type RankEntry,
} from "@/games/lol/riot/client";
import { summarize, toMatchLine, type MatchLine } from "@/games/lol/riot/match";
import { isPlatform, parseRiotId, PLATFORMS, type Platform } from "@/games/lol/riot/regions";
import { PlayerSearch } from "@/games/lol/components/player-search";
import { ResultMark } from "@/components/common/result-mark";
import { cn } from "@/lib/utils";

const TIERS: Record<string, string> = {
  IRON: "Fer",
  BRONZE: "Bronze",
  SILVER: "Argent",
  GOLD: "Or",
  PLATINUM: "Platine",
  EMERALD: "Émeraude",
  DIAMOND: "Diamant",
  MASTER: "Maître",
  GRANDMASTER: "Grand maître",
  CHALLENGER: "Challenger",
};
const APEX = new Set(["MASTER", "GRANDMASTER", "CHALLENGER"]);
/** Solo/duo first, then flex: the order used everywhere on 1DIFF. */
const RANKED = [
  { type: "RANKED_SOLO_5x5", label: "Classée solo/duo" },
  { type: "RANKED_FLEX_SR", label: "Classée flexible" },
];

const num = (n: number, d = 1) => n.toLocaleString("fr-FR", { maximumFractionDigits: d, minimumFractionDigits: d });
const pct = (n: number) => `${Math.round(n * 100)} %`;

function RankCard({ label, e }: { label: string; e?: RankEntry }) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      {e ? (
        <>
          <p className="score text-lg">
            {TIERS[e.tier] ?? e.tier}
            {APEX.has(e.tier) ? "" : ` ${e.rank}`}
          </p>
          <p className="text-sm text-muted-foreground">
            {e.leaguePoints} LP · {e.wins} V, {e.losses} D ({pct(e.wins / Math.max(1, e.wins + e.losses))})
          </p>
        </>
      ) : (
        <p className="text-sm text-muted-foreground">Pas classé cette saison.</p>
      )}
    </div>
  );
}

/** Date of a game, in Paris time (the page is the same for everyone, so no "x hours ago"). */
const when = (t: number) =>
  new Date(t).toLocaleString("fr-FR", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Paris",
  });

/** Everything the page needs from Riot, or the message to show when Riot refuses. */
async function load(platform: Platform, gameName: string, tagLine: string) {
  try {
    const account = await getAccount(platform, gameName, tagLine);
    if (!account) return { account: null };
    const [summoner, ranks, ids, version, champions, runes] = await Promise.all([
      getSummoner(platform, account.puuid),
      getRanks(platform, account.puuid),
      getMatchIds(platform, account.puuid, 10),
      getVersion(),
      getChampions(),
      getRunes(),
    ]);
    const matches = await Promise.all(ids.map((m) => getMatch(platform, m)));
    const lines = matches.map((m) => m && toMatchLine(m, account.puuid)).filter((l): l is MatchLine => !!l);
    return { account, summoner, ranks, lines, version, champions, runes };
  } catch (e) {
    if (e instanceof RiotError) return { error: e.message };
    throw e;
  }
}

async function Profile({ params }: { params: Promise<{ platform: string; riotId: string }> }) {
  const { platform: p, riotId } = await params;
  if (!isPlatform(p)) notFound();
  const platform: Platform = p;
  const id = parseRiotId(decodeURIComponent(riotId));
  if (!id) notFound();
  if (!hasRiotKey()) {
    return <p className="text-muted-foreground">Disponible dès que Riot nous donne l&apos;accès à son API.</p>;
  }

  const data = await load(platform, id.gameName, id.tagLine);
  if ("error" in data) return <p className="text-danger">{data.error}</p>;
  if (!data.account) {
    return (
      <p className="text-muted-foreground">
        Aucun joueur {id.gameName}#{id.tagLine} sur {PLATFORMS[platform].label}. Vérifie le tag et le serveur.
      </p>
    );
  }
  const { account, summoner, ranks, lines, version, champions, runes } = data;
  const s = summarize(lines);
  const champIcon = new Map(champions.map((c) => [Number(c.key), c]));
  const champById = new Map(champions.map((c) => [c.id, c]));
  const runeIcon = new Map(runes.flatMap((r) => r.keystones.map((k) => [k.id, k])));
  const itemIcon = (i: number) => `${DDRAGON}/cdn/${version}/img/item/${i}.png`;

  return (
    <div className="space-y-8">
      <header className="flex items-center gap-4">
        {summoner && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={`${DDRAGON}/cdn/${version}/img/profileicon/${summoner.profileIconId}.png`}
            alt=""
            width={64}
            height={64}
            className="size-16 shrink-0"
          />
        )}
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight break-all sm:text-3xl">{account.gameName}</h1>
          <p className="text-sm text-muted-foreground">
            #{account.tagLine} · {PLATFORMS[platform].name}
            {summoner ? ` · niveau ${summoner.summonerLevel}` : ""}
          </p>
        </div>
      </header>

      <section className="grid gap-3 sm:grid-cols-2">
        {RANKED.map((r) => (
          <RankCard key={r.type} label={r.label} e={ranks.find((e) => e.queueType === r.type)} />
        ))}
      </section>

      {s.games > 0 && (
        <section className="space-y-3">
          <h2>Sur les {s.games} dernières parties</h2>
          <div className="grid gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-border bg-card p-3">
              <p className="text-xs text-muted-foreground">Victoires</p>
              <p className="score">{pct(s.wins / s.games)}</p>
              <p className="text-xs text-muted-foreground">
                {s.wins} V, {s.games - s.wins} D
              </p>
            </div>
            <div className="rounded-xl border border-border bg-card p-3">
              <p className="text-xs text-muted-foreground">KDA moyen</p>
              <p className="score">
                {num(s.kills)} / {num(s.deaths)} / {num(s.assists)}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-card p-3">
              <p className="text-xs text-muted-foreground">CS par minute</p>
              <p className="score">{num(s.csPerMin)}</p>
            </div>
            <div className="rounded-xl border border-border bg-card p-3">
              <p className="text-xs text-muted-foreground">Champions joués</p>
              <ul className="mt-1 flex flex-wrap gap-1">
                {s.champions.slice(0, 5).map((c) => {
                  const ch = champById.get(c.champion);
                  return (
                    <li key={c.champion} title={`${ch?.name ?? c.champion} : ${c.wins} V sur ${c.games}`}>
                      {ch && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={ch.icon} alt={ch.name} width={28} height={28} className="size-7" />
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </section>
      )}

      <section className="space-y-2">
        <h2>Dernières parties</h2>
        {lines.length === 0 && <p className="text-muted-foreground">Aucune partie récente.</p>}
        <ul className="space-y-2">
          {lines.map((l) => {
            const ch = champIcon.get(l.championId);
            const ks = l.keystone ? runeIcon.get(l.keystone) : undefined;
            return (
              <li
                key={l.id}
                className={cn(
                  "flex flex-wrap items-center gap-x-4 gap-y-2 border-l-4 border-y border-r border-border bg-card p-3",
                  l.remake ? "border-l-muted-foreground" : l.win ? "border-l-success" : "border-l-danger",
                )}
              >
                <div className="flex w-36 items-center gap-2">
                  {ch && (
                    <Link href={`/lol/champions/${ch.id}`} className="shrink-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={ch.icon} alt={ch.name} width={44} height={44} className="size-11" />
                    </Link>
                  )}
                  {ks && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={ks.icon} alt={ks.name} title={ks.name} width={24} height={24} className="size-6" />
                  )}
                  <div className="min-w-0 text-xs text-muted-foreground">
                    <p className="truncate text-sm font-medium text-foreground">{ch?.name ?? l.champion}</p>
                    <p>{l.position ?? "—"}</p>
                  </div>
                </div>
                <div className="w-32 text-xs text-muted-foreground">
                  <p className="flex items-center gap-2 text-sm text-foreground">
                    {l.remake ? <span>Remake</span> : <ResultMark result={l.win ? "win" : "loss"} />}
                    <span className="truncate">{l.queue}</span>
                  </p>
                  <p>
                    {Math.floor(l.minutes)} min · {when(l.date)}
                  </p>
                </div>
                <div className="w-28">
                  <p className="score text-sm">
                    {l.kills} / {l.deaths} / {l.assists}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    KDA {num(l.kda, 2)} · <span title="Participation aux éliminations">{pct(l.killShare)}</span>
                  </p>
                </div>
                <div className="w-24 text-xs text-muted-foreground">
                  <p className="text-sm text-foreground">{l.cs} CS</p>
                  <p>{num(l.csPerMin)} / min</p>
                </div>
                <ul className="flex gap-0.5">
                  {[...l.items, l.trinket].map((i, k) => (
                    <li key={k} className="size-7 bg-muted">
                      {i > 0 && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={itemIcon(i)} alt="" width={28} height={28} loading="lazy" className="size-7" />
                      )}
                    </li>
                  ))}
                </ul>
              </li>
            );
          })}
        </ul>
        <p className="text-xs text-muted-foreground">PE : participation aux éliminations de l&apos;équipe.</p>
      </section>
    </div>
  );
}

export async function generateMetadata({ params }: PageProps<"/[locale]/lol/joueurs/[platform]/[riotId]">) {
  const { platform, riotId } = await params;
  const [locale, t] = await Promise.all([getLocale(), getTranslations("Seo")]);
  const name = decodeURIComponent(riotId).replace(/-([^-]*)$/, "#$1");
  // No Riot data yet: the page stays out of search results until it shows a real profile.
  return seoMetadata({ path: `/lol/joueurs/${platform}/${riotId}`, locale, title: t("lolPlayer.title", { name }), description: t("lolPlayer.description", { name }), noindex: true });
}

export default function LolPlayer({ params }: PageProps<"/[locale]/lol/joueurs/[platform]/[riotId]">) {
  return (
    <section className="space-y-6">
      <PlayerSearch />
      <Suspense fallback={<p className="animate-pulse text-muted-foreground">Chargement des parties…</p>}>
        <Profile params={params} />
      </Suspense>
    </section>
  );
}
