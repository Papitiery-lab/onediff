/* eslint-disable @next/next/no-img-element */
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Star } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getDb } from "@/core/db";
import { currentUser } from "@/core/account/current";
import { seoMetadata } from "@/core/site/seo";
import { num, pct, type Lang } from "@/i18n/format";
import { cn } from "@/lib/utils";
import { PlayerSearch } from "@/games/lol/components/player-search";
import { RankEmblem } from "@/games/lol/components/rank-emblem";
import { RankHistory } from "@/games/lol/components/rank-history";
import { rankHistory, recordRanks } from "@/games/lol/players/history";
import { riotAccounts } from "@/games/lol/players/mine";
import { toggleRiotFavorite } from "@/games/lol/players/actions";
import { recordPlayer } from "@/games/lol/players/store";
import { hasRiotKey } from "@/games/lol/riot/client";
import { isPlatform, parseRiotId, PLATFORMS, riotIdSlug, type Platform } from "@/games/lol/riot/regions";
import { summarizePlacements } from "@/games/tft/analysis";
import { TftGameCard, type TT } from "@/games/tft/components/game-card";
import { makeLookup } from "@/games/tft/components/match-parts";
import { getTft } from "@/games/tft/data/ddragon";
import { loadTftProfile } from "@/games/tft/players/load";
import type { TftRank } from "@/games/tft/riot/client";

const APEX = new Set(["MASTER", "GRANDMASTER", "CHALLENGER"]);
const STEP = 10;
const MAX = 40;
const MODES = [
  { id: "all", queues: null },
  { id: "ranked", queues: [1100] },
  { id: "turbo", queues: [1130] },
  { id: "double", queues: [1160] },
  { id: "normal", queues: [1090] },
] as const;
type ModeId = (typeof MODES)[number]["id"];

type Search = { mode?: string; n?: string };
type TP = Awaited<ReturnType<typeof getTranslations<"TftProfile">>>;

function RankCard({ label, e, t }: { label: string; e?: TftRank; t: TP }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-4">
      {e ? <RankEmblem tier={e.tier} size={56} /> : <span className="size-14 shrink-0 rounded-full bg-muted/50" aria-hidden />}
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        {e ? (
          <>
            <p className="score text-lg">
              {t(`tier${e.tier}` as "tierGOLD")}
              {APEX.has(e.tier) ? "" : ` ${e.rank}`}
            </p>
            <p className="text-sm text-muted-foreground">
              {t("lp", { n: e.leaguePoints })} · {t("games", { n: e.wins + e.losses })}
            </p>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">{t("unranked")}</p>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-card p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="score">{value}</p>
    </div>
  );
}

async function Profile({ params, searchParams }: { params: Promise<{ platform: string; riotId: string }>; searchParams: Promise<Search> }) {
  const [t, lang, { platform: p, riotId }, sp] = await Promise.all([getTranslations("TftProfile"), getLocale() as Promise<Lang>, params, searchParams]);
  if (!isPlatform(p)) notFound();
  const platform: Platform = p;
  const id = parseRiotId(decodeURIComponent(riotId));
  if (!id) notFound();
  if (!hasRiotKey()) return <p className="text-muted-foreground">{t("noKey")}</p>;
  const mode: ModeId = MODES.find((m) => m.id === sp.mode)?.id ?? "all";
  const count = Math.min(MAX, Math.max(STEP, Number(sp.n) || STEP));

  const [data, tft] = await Promise.all([loadTftProfile(platform, id.gameName, id.tagLine, count), getTft(lang)]);
  if ("error" in data) return <p className="text-danger">{data.error}</p>;
  if (!data.account) return <p className="text-muted-foreground">{t("noPlayer", { id: `${id.gameName}#${id.tagLine}`, server: PLATFORMS[platform].label })}</p>;
  const { account, summoner, ranks, matches, ids } = data;

  const db = await getDb().catch(() => null);
  if (db) await recordPlayer(db, { platform, gameName: account.gameName, tagLine: account.tagLine }).catch(() => undefined);
  const history = db ? await recordRanks(db, "tft", account.puuid, ranks).then(() => rankHistory(db, "tft", account.puuid)).catch(() => []) : [];
  const mine = await riotAccounts("tft").catch(() => []);
  const same = (a: { gameName: string; tagLine: string }) => a.gameName.toLowerCase() === account.gameName.toLowerCase() && a.tagLine.toLowerCase() === account.tagLine.toLowerCase();
  const isMine = mine.some((a) => a.kind === "mine" && same(a));
  const isFav = mine.some((a) => a.kind === "favorite" && same(a));
  const signedIn = (await currentUser().catch(() => null)) !== null;

  const lk = makeLookup(tft);
  const hrefBase = `/tft/joueurs/${platform}/${riotIdSlug(account.gameName, account.tagLine)}`;
  const queues = MODES.find((m) => m.id === mode)?.queues;
  const rows = matches.flatMap((m) => {
    const me = m.info.participants.find((x) => x.puuid === account.puuid);
    return me && (!queues || (queues as readonly number[]).includes(m.info.queue_id)) ? [{ m, me }] : [];
  });
  const s = summarizePlacements(rows.map((r) => r.me.placement));
  const modeHref = (m: ModeId) => `${hrefBase}${m === "all" ? "" : `?mode=${m}`}`;
  const tg = t as TT;

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-center gap-4">
        {summoner && (
          <img src={`https://ddragon.leagueoflegends.com/cdn/16.1.1/img/profileicon/${summoner.profileIconId}.png`} alt="" width={64} height={64} className="size-16 shrink-0 rounded-xl border border-border" />
        )}
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-semibold tracking-tight break-all sm:text-3xl">
            {account.gameName}
            <span className="text-muted-foreground">#{account.tagLine}</span>
          </h1>
          <p className="flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
            <span>{PLATFORMS[platform].name}</span>
            {summoner && <span>· {t("level", { n: summoner.summonerLevel })}</span>}
            {isMine && <span className="rounded bg-brand/15 px-1.5 text-xs font-semibold text-brand-text">{t("mine")}</span>}
            <Link href={`/lol/joueurs/${platform}/${riotIdSlug(account.gameName, account.tagLine)}`} className="text-brand-text hover:underline">
              {t("seeLol")}
            </Link>
          </p>
        </div>
        {signedIn && !isMine && (
          <form action={toggleRiotFavorite}>
            <input type="hidden" name="game" value="tft" />
            <input type="hidden" name="platform" value={platform} />
            <input type="hidden" name="gameName" value={account.gameName} />
            <input type="hidden" name="tagLine" value={account.tagLine} />
            <input type="hidden" name="on" value={isFav ? "1" : "0"} />
            <button className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-sm hover:border-info" aria-pressed={isFav}>
              <Star className={cn("size-4", isFav && "fill-mustard text-mustard-text")} aria-hidden />
              {isFav ? t("unfavorite") : t("favorite")}
            </button>
          </form>
        )}
      </header>

      <section className="grid gap-3 sm:grid-cols-3">
        <RankCard label={t("ranked")} e={ranks.find((e) => e.queueType === "RANKED_TFT")} t={t} />
        <RankCard label={t("turbo")} e={ranks.find((e) => e.queueType === "RANKED_TFT_TURBO")} t={t} />
        <RankCard label={t("double")} e={ranks.find((e) => e.queueType === "RANKED_TFT_DOUBLE_UP")} t={t} />
      </section>

      <RankHistory
        rows={history}
        queues={[
          { id: "RANKED_TFT", label: t("ranked") },
          { id: "RANKED_TFT_TURBO", label: t("turbo") },
          { id: "RANKED_TFT_DOUBLE_UP", label: t("double") },
        ]}
      />

      <nav aria-label={t("modes")} className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
        {MODES.map((m) => (
          <Link
            key={m.id}
            href={modeHref(m.id)}
            aria-current={m.id === mode ? "page" : undefined}
            className={cn("shrink-0 rounded-full border px-3.5 py-1.5 text-sm transition-colors", m.id === mode ? "border-brand bg-brand/15 font-semibold text-brand-text" : "border-border hover:border-info")}
          >
            {t(`mode${m.id}` as "modeall")}
          </Link>
        ))}
      </nav>

      {s.games > 0 && (
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat label={t("gamesLabel")} value={num(s.games, lang)} />
          <Stat label={t("avgPlace")} value={num(s.avg, lang, 1)} />
          <Stat label={t("top4")} value={pct(s.top4 * 100, lang)} />
          <Stat label={t("firsts")} value={pct(s.wins * 100, lang)} />
        </section>
      )}

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">{t("gamesTitle")}</h2>
        {rows.length === 0 && <p className="text-muted-foreground">{t("noGame")}</p>}
        <div className="space-y-2">
          {rows.map(({ m, me }) => (
            <TftGameCard key={m.metadata.match_id} m={m} me={me} platform={platform} lk={lk} t={tg} lang={lang} />
          ))}
        </div>
        {ids.length >= count && count < MAX && (
          <Link href={`${modeHref(mode)}${mode === "all" ? "?" : "&"}n=${count + STEP}`} scroll={false} className="inline-flex h-10 items-center rounded-lg border border-border px-4 text-sm hover:border-info">
            {t("more")}
          </Link>
        )}
        <p className="text-xs text-muted-foreground">{t("limitHint")}</p>
      </section>
    </div>
  );
}

export async function generateMetadata({ params }: PageProps<"/[locale]/tft/joueurs/[platform]/[riotId]">) {
  const { platform, riotId } = await params;
  const [locale, t] = await Promise.all([getLocale(), getTranslations("Seo")]);
  const name = decodeURIComponent(riotId).replace(/-([^-]*)$/, "#$1");
  return seoMetadata({ path: `/tft/joueurs/${platform}/${riotId}`, locale, title: t("tftPlayer.title", { name }), description: t("tftPlayer.description", { name }), noindex: true });
}

export default async function TftPlayer({ params, searchParams }: PageProps<"/[locale]/tft/joueurs/[platform]/[riotId]">) {
  const t = await getTranslations("TftProfile");
  return (
    <section className="space-y-6">
      <PlayerSearch game="tft" />
      <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("loading")}</p>}>
        <Profile params={params} searchParams={searchParams as Promise<Search>} />
      </Suspense>
    </section>
  );
}
