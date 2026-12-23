import { mapName } from "@/games/aoe4/maps/maps";
import { Link, redirect } from "@/i18n/navigation";
import { playerPageMetadata } from "@/games/aoe4/seo";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ResultMark } from "@/components/common/result-mark";
import { mergeGames, parseProfileIds, totalsByMode } from "@/games/aoe4/aoe4world/accounts";
import { Aoe4WorldError, getPlayer, getPlayerGames, searchPlayers } from "@/games/aoe4/aoe4world/client";
import { civLabel, formatTime, modeLabel } from "@/games/aoe4/aoe4world/labels";
import { civTally, frequentTeammates, headToHead, mapTally } from "@/games/aoe4/aoe4world/player-stats";
import { rankLevelLabel } from "@/games/aoe4/aoe4world/stats";
import type { Game, ModeStats, Player } from "@/games/aoe4/aoe4world/types";
import { CustomGameRow } from "@/games/aoe4/components/custom-games";
import { getCustomGames } from "@/games/aoe4/relic/client";
import { trainings } from "@/games/aoe4/relic/custom-games";
import { PlayerTabs } from "@/games/aoe4/components/player-tabs";
import { RankBadge } from "@/games/aoe4/components/rank-badge";
import { StatBlock, WinRow } from "@/games/aoe4/components/stat-blocks";
import { useLocale, useTranslations } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { intlLocale, type Lang } from "@/i18n/format";

type Search = { a?: string; b?: string };

const LADDERS = [
  { key: "rm_solo", label: "rankedSolo" },
  { key: "rm_team", label: "rankedTeam" },
] as const;

/** Second player from ?b=: an id, an aoe4world link, or a name (first search result). */
async function resolve(input: string | undefined): Promise<number | null> {
  const text = input?.trim();
  if (!text) return null;
  const [id] = parseProfileIds(text, 1);
  if (id && /^\s*(https?:\/\/\S*players\/)?\d+/.test(text)) return id;
  const found = await searchPlayers(text).catch(() => ({ players: [] }));
  return found.players[0]?.profile_id ?? null;
}

async function recentGames(id: number): Promise<Game[]> {
  return (await getPlayerGames(id, { limit: 50 }).catch(() => ({ games: [] }))).games;
}

function Ladder({ m }: { m?: ModeStats }) {
  const ranked = !!m?.rank_level && m.rank_level !== "unranked" && m.games_count > 0;
  const t = useTranslations("Aoe4Compare");
  const lang = useLocale() as Lang;
  return (
    <div className="flex items-center gap-3">
      <RankBadge level={ranked ? m!.rank_level : "unranked"} size={40} label={false} />
      <div>
        <p className="font-pixel text-sm uppercase">{ranked ? rankLevelLabel(m!.rank_level, lang) : t("unranked")}</p>
        <p className="text-xs text-muted-foreground tabular-nums">
          {ranked ? t("points", { n: m!.rating ?? 0 }) : ""}
          {t("games", { count: m?.games_count ?? 0 })}{m?.win_rate !== undefined ? ` · ${Math.round(m.win_rate)}${lang === "en" ? "" : " "}%` : ""}
        </p>
      </div>
    </div>
  );
}

function Side({ p, games }: { p: Player; games: Game[] }) {
  const mine = mergeGames([{ account: p.profile_id, games }]);
  const civs = civTally(mine).slice(0, 4);
  const maps = mapTally(mine).slice(0, 4);
  const modes = totalsByMode([p]).slice(0, 6);
  const t = useTranslations("Aoe4Compare");
  const lang = useLocale() as Lang;
  const sp = lang === "en" ? "" : " ";
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <h2 className="no-pixel truncate text-2xl font-semibold">
        <Link className="hover:underline" href={`/aoe4/joueurs/${p.profile_id}`}>
          {p.name}
        </Link>
      </h2>
      <StatBlock title={t("currentSeason")}>
        {LADDERS.map((l) => (
          <div key={l.key} className="flex items-center justify-between gap-3">
            <span className="text-xs text-muted-foreground">{t(l.label)}</span>
            <Ladder m={p.modes[l.key]} />
          </div>
        ))}
      </StatBlock>
      <StatBlock title={t("modes")}>
        <table className="w-full text-sm">
          <tbody>
            {modes.map((m) => (
              <tr key={m.mode} className="border-t border-border first:border-0">
                <td className="py-1.5">{modeLabel(m.mode, lang)}</td>
                <td className="py-1.5 text-right tabular-nums text-muted-foreground">{m.games}</td>
                <td className="score py-1.5 text-right tabular-nums">{Math.round(m.winRate)}{sp}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </StatBlock>
      <StatBlock title={t("civs")} hint={t("civsHint", { count: mine.length })}>
        {civs.map((c) => (
          <WinRow key={c.key} name={civLabel(c.key, lang)} rate={c.winRate} games={c.games} wins={c.wins} />
        ))}
      </StatBlock>
      <StatBlock title={t("maps")}>
        {maps.map((m) => (
          <WinRow key={m.key} name={m.key} rate={m.winRate} games={m.games} wins={m.wins} />
        ))}
      </StatBlock>
    </div>
  );
}

/** Custom games between the two players, kept apart from the ranked head to head. Empty when there is none or the service is silent. */
async function Trainings({ id, bId, aName, lang }: { id: number; bId: number; aName: string; lang: Lang }) {
  const [custom, t] = await Promise.all([getCustomGames(id), getTranslations("Aoe4Compare")]);
  const tr = trainings(custom, id, bId);
  if (tr.games === 0) return null;
  return (
    <section aria-labelledby="entrainements" className="space-y-3">
      <StatBlock title={t("trainings")} hint={t("trainingsHint", { name: aName })}>
        <p id="entrainements" className="tabular-nums">
          <span className="score text-3xl">
            {tr.wins} – {tr.games - tr.wins}
          </span>
          <span className="text-sm text-muted-foreground"> · {t("games", { count: tr.games })}</span>
        </p>
      </StatBlock>
      <ul className="divide-y divide-border rounded-xl border border-border bg-card px-4">
        {tr.latest.slice(0, 10).map(({ game }) => (
          <CustomGameRow key={game.id} game={game} id={id} lang={lang} vs="vs" />
        ))}
      </ul>
    </section>
  );
}

async function Compare({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Search> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const sp = await searchParams;
  const lang = (await getLocale()) as Lang;
  const t = await getTranslations("Aoe4Compare");

  let a: Player;
  try {
    a = await getPlayer(id);
  } catch (e) {
    if (e instanceof Aoe4WorldError && e.status === 404) notFound();
    throw e;
  }
  // Any two players (Martin, 06/12): a first player other than this profile moves the comparison to theirs.
  if (sp.a?.trim() && sp.a.trim() !== a.name) {
    const aId = await resolve(sp.a);
    if (aId && aId !== id) {
      redirect({ href: `/aoe4/joueurs/${aId}/comparer${sp.b ? `?b=${encodeURIComponent(sp.b)}` : ""}`, locale: lang });
    }
  }
  const gamesA = await recentGames(id);
  const suggestions = frequentTeammates(mergeGames([{ account: id, games: gamesA }]), [id], 2, 4);
  const bId = await resolve(sp.b);
  const b = bId && bId !== id ? await getPlayer(bId).catch(() => null) : null;
  const path = `/aoe4/joueurs/${id}/comparer`;

  const form = (
    <form action={path} className="flex max-w-3xl flex-wrap items-center gap-2">
      <Input name="a" defaultValue={a.name} placeholder={t("placeholder")} aria-label={t("ariaA")} className="h-10 min-w-48 flex-1" />
      <span className="text-sm font-semibold text-muted-foreground">{t("vs")}</span>
      <Input name="b" defaultValue={sp.b} placeholder={t("placeholder")} aria-label={t("aria")} className="h-10 min-w-48 flex-1" required />
      <Button type="submit" size="lg" className="h-10 bg-brand text-on-brand btn-press">
        {t("compare")}
      </Button>
    </form>
  );

  const header = (
    <>
      <header className="space-y-1">
        <h1 className="text-4xl font-semibold tracking-tight">{a.name}</h1>
        <p className="text-sm text-muted-foreground">{t("intro")}</p>
      </header>
      <PlayerTabs id={id} current="comparer" />
      {form}
      {suggestions.length > 0 && (
        <p className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-muted-foreground">{t("mates")}</span>
          {suggestions.map((s) => (
            <Link key={s.profileId} href={`${path}?b=${s.profileId}`} className="rounded-lg border border-border px-2.5 py-1 hover:border-brand">
              {s.name}
            </Link>
          ))}
        </p>
      )}
    </>
  );

  if (!b) {
    return (
      <div className="space-y-6">
        {header}
        {sp.b && <p className="text-muted-foreground">{t("none", { q: sp.b })}</p>}
      </div>
    );
  }

  const [shared, gamesB] = await Promise.all([
    getPlayerGames(id, { limit: 50, withPlayer: b.profile_id }).catch(() => ({ games: [] as Game[], total_count: 0 })),
    recentGames(b.profile_id),
  ]);
  const h = headToHead(shared.games, id, b.profile_id);

  return (
    <div className="space-y-6">
      {header}

      <section aria-labelledby="ensemble" className="space-y-3">
        <h2 id="ensemble" className="text-xl font-semibold">
          {t("and", { a: a.name, b: b.name })}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {[
            { label: t("together"), x: h.together, hint: t("sameTeam") },
            { label: t("against", { a: a.name, b: b.name }), x: h.against, hint: t("winsOf", { name: a.name }) },
          ].map(({ label, x, hint }) => (
            <StatBlock key={label} title={label} hint={hint}>
              <p className="tabular-nums">
                <span className="score text-3xl">{x.games ? `${x.winRate}${lang === "en" ? "" : " "}%` : "—"}</span>
                <span className="text-sm text-muted-foreground">
                  {" "}
                  · {t("games", { count: x.games })} · {x.wins} {lang === "en" ? (x.wins === 1 ? "win" : "wins") : x.wins > 1 ? "victoires" : "victoire"}
                </span>
              </p>
            </StatBlock>
          ))}
        </div>
        {h.latest.length > 0 && (
          <div className="divide-y divide-border rounded-xl border border-border bg-card px-4">
            {h.latest.map(({ game, together, result }) => (
              <Link
                key={game.game_id}
                href={`/aoe4/joueurs/${id}/parties/${game.game_id}`}
                className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5 text-sm hover:text-brand-text"
              >
                <ResultMark result={result} />
                <span className="font-medium">{together ? t("together") : t("headToHead")}</span>
                <span className="text-muted-foreground">
                  {modeLabel(game.kind, lang)} · {mapName(game.map, lang)} · {formatTime(game.duration, lang)}
                </span>
                <span className="ml-auto text-muted-foreground">{new Date(game.started_at).toLocaleDateString(intlLocale(lang))}</span>
              </Link>
            ))}
          </div>
        )}
        <p className="text-xs text-muted-foreground">
          {shared.total_count && shared.total_count > shared.games.length
            ? t("sharedTotal", { count: shared.games.length, total: shared.total_count })
            : t("shared", { count: shared.games.length })}
        </p>
      </section>

      {/* Custom games come from another service: they never hold the page (own Suspense, nothing while they load). */}
      <Suspense fallback={null}>
        <Trainings id={id} bId={b.profile_id} aName={a.name} lang={lang} />
      </Suspense>

      <section aria-label={t("sideBySide")} className="grid gap-6 md:grid-cols-2">
        <Side p={a} games={gamesA} />
        <Side p={b} games={gamesB} />
      </section>
    </div>
  );
}

export async function generateMetadata({ params }: PageProps<"/[locale]/aoe4/joueurs/[id]/comparer">) {
  return playerPageMetadata("playerCompare", (await params).id, "/comparer");
}

export default async function ComparePage({ params, searchParams }: PageProps<"/[locale]/aoe4/joueurs/[id]/comparer">) {
  const t = await getTranslations("Aoe4Compare");
  return (
    <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("loading")}</p>}>
      <Compare params={params} searchParams={searchParams as Promise<Search>} />
    </Suspense>
  );
}
