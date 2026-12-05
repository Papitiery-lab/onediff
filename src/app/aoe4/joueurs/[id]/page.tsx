import Link from "next/link";
import { ResultMark } from "@/components/common/result-mark";
import { FollowButtons } from "@/games/aoe4/components/follow-buttons";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ChevronRight, ExternalLink } from "lucide-react";
import { Aoe4WorldError, getPlayer, getPlayerGames } from "@/games/aoe4/aoe4world/client";
import { FilterLinks, withParams } from "@/components/common/filter-links";
import { civLabel, formatTime, isListedMode, modeLabel, modeOrder } from "@/games/aoe4/aoe4world/labels";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CountUp } from "@/components/motion/count-up";
import { Reveal } from "@/components/motion/reveal";
import { SeasonPanel } from "@/games/aoe4/components/season-panel";
import { PlayerTabs } from "@/games/aoe4/components/player-tabs";

type Search = { mode?: string; page?: string };

async function Profile({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Search> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const sp = await searchParams;
  const filter = sp.mode && /^(rm|qm)_\w+$/.test(sp.mode) ? sp.mode : undefined;
  const page = Math.min(Math.max(Number(sp.page) || 1, 1), 50);

  let player, games;
  try {
    [player, games] = await Promise.all([getPlayer(id), getPlayerGames(id, { limit: 20, page, leaderboard: filter })]);
  } catch (e) {
    if (e instanceof Aoe4WorldError && e.status === 404) notFound();
    throw e;
  }

  const modes = Object.entries(player.modes)
    .filter(([key, m]) => m.games_count > 0 && m.rating !== undefined && key !== "rm_1v1" && isListedMode(key))
    .sort((a, b) => modeOrder(a[0]) - modeOrder(b[0]));
  const main = [...modes].sort((a, b) => b[1].games_count - a[1].games_count)[0];

  const recent = games.games.map((g) => ({ g, me: g.teams.flat().find((t) => t.player.profile_id === id)?.player }));
  const path = `/aoe4/joueurs/${id}`;
  const wins = recent.filter((r) => r.me?.result === "win").length;

  return (
    <Reveal className="space-y-8">
      <header data-reveal className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-semibold tracking-tight">{player.name}</h1>
          <a
            className="mt-1 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
            href={player.site_url}
          >
            {player.country?.toUpperCase()} · voir sur aoe4world <ExternalLink className="size-3" />
          </a>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Suspense fallback={null}>
              <FollowButtons id={id} />
            </Suspense>
            <Link href={`/aoe4/historique?ids=${id}`} className="text-sm text-brand-text hover:underline">
              Historique de classement →
            </Link>
          </div>
        </div>
      </header>

      <PlayerTabs id={id} current="parties" />

      <div data-reveal>
        <SeasonPanel player={player} />
      </div>

      <section className="grid gap-3 sm:grid-cols-3">
        {main && (
          <Card data-reveal>
            <CardHeader>
              <p className="text-xs text-muted-foreground">{modeLabel(main[0])}</p>
              <CardTitle className="score text-3xl tabular-nums">
                <CountUp value={main[1].rating ?? 0} />
              </CardTitle>
              <p className="text-xs text-muted-foreground">max {main[1].max_rating}</p>
            </CardHeader>
          </Card>
        )}
        <Card data-reveal>
          <CardHeader>
            <p className="text-xs text-muted-foreground">Forme sur {recent.length} parties</p>
            <CardTitle className="score text-3xl tabular-nums">
              <CountUp value={wins} /> <span className="text-base text-muted-foreground">victoires</span>
            </CardTitle>
            <div className="flex gap-0.5 pt-1">
              {recent.map(({ g, me }) => (
                <span
                  key={g.game_id}
                  className={`h-2 flex-1 rounded-full ${me?.result === "win" ? "bg-success" : "bg-danger/70"}`}
                />
              ))}
            </div>
          </CardHeader>
        </Card>
        <Card data-reveal>
          <CardHeader>
            <p className="text-xs text-muted-foreground">Parties classées et rapides</p>
            <CardTitle className="score text-3xl tabular-nums">
              <CountUp value={modes.reduce((s, [, m]) => s + m.games_count, 0)} />
            </CardTitle>
          </CardHeader>
        </Card>
      </section>

      <Card data-reveal>
        <CardHeader>
          <CardTitle>Classements</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Mode</TableHead>
                <TableHead className="text-right">Elo</TableHead>
                <TableHead className="text-right">Max</TableHead>
                <TableHead className="text-right">Parties</TableHead>
                <TableHead className="text-right">Victoires</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {modes.map(([key, m]) => (
                <TableRow key={key}>
                  <TableCell>{modeLabel(key)}</TableCell>
                  <TableCell className="text-right tabular-nums">{m.rating}</TableCell>
                  <TableCell className="text-right tabular-nums text-muted-foreground">{m.max_rating}</TableCell>
                  <TableCell className="text-right tabular-nums">{m.games_count}</TableCell>
                  <TableCell className="text-right tabular-nums">{m.win_rate?.toFixed(1).replace(".", ",")} %</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card data-reveal>
        <CardHeader>
          <CardTitle>Historique des parties</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <FilterLinks
            label="Mode de jeu"
            current={filter ?? "all"}
            items={[
              { value: "all", label: "Tous les modes", href: path },
              ...modes.map(([key]) => ({ value: key, label: modeLabel(key), href: withParams(path, {}, { mode: key }) })),
            ]}
          />
          {recent.length === 0 && <p className="py-4 text-sm text-muted-foreground">Aucune partie pour ce mode.</p>}
          <div className="divide-y divide-border">
          {recent.map(({ g, me }) => (
            <Link
              key={g.game_id}
              href={`/aoe4/joueurs/${id}/parties/${g.game_id}`}
              className="group flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5 text-sm"
            >
              <ResultMark result={me?.result} />
              <span className="font-medium">{me ? civLabel(me.civilization) : ""}</span>
              <span className="text-muted-foreground">
                {modeLabel(g.kind)} · {g.map} · {formatTime(g.duration)}
              </span>
              <span className="text-muted-foreground">{new Date(g.started_at).toLocaleDateString("fr-FR")}</span>
              <span className="ml-auto inline-flex items-center gap-1 text-brand-text opacity-70 transition-opacity group-hover:opacity-100">
                Analyser <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          ))}
          </div>
          <nav aria-label="Pages" className="flex items-center justify-between pt-2 text-sm">
            {page > 1 ? (
              <Link className="text-brand-text hover:underline" href={withParams(path, { mode: filter }, { page: String(page - 1) })}>
                ← Plus récentes
              </Link>
            ) : (
              <span />
            )}
            <span className="text-muted-foreground">Page {page}</span>
            {recent.length === 20 ? (
              <Link className="text-brand-text hover:underline" href={withParams(path, { mode: filter }, { page: String(page + 1) })}>
                Plus anciennes →
              </Link>
            ) : (
              <span />
            )}
          </nav>
        </CardContent>
      </Card>
    </Reveal>
  );
}

export default function PlayerPage({ params, searchParams }: PageProps<"/aoe4/joueurs/[id]">) {
  return (
    <Suspense fallback={<p className="text-muted-foreground">Chargement du profil…</p>}>
      <Profile params={params} searchParams={searchParams as Promise<Search>} />
    </Suspense>
  );
}
