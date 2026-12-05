import { Link } from "@/i18n/navigation";
import { Suspense } from "react";
import { readSession } from "@/core/auth/cookies";
import { profileIds } from "@/core/auth/session";
import { parseProfileIds } from "@/games/aoe4/aoe4world/accounts";
import { getPlayer } from "@/games/aoe4/aoe4world/client";
import { getRatingHistory, playedModes, type RatingPoint } from "@/games/aoe4/aoe4world/rating-history";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import { FilterLinks, withParams } from "@/components/common/filter-links";
import { RatingChart, type ChartSeries } from "@/games/aoe4/components/rating-chart";
import { SeasonPanel } from "@/games/aoe4/components/season-panel";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export const metadata = { title: "Historique de classement" };

type Search = { ids?: string; mode?: string; compte?: string };
const PATH = "/aoe4/historique";
const dateFmt = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", year: "numeric" });

function Tile({ label, value, detail }: { label: string; value: string; detail?: string }) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <p className="font-pixel text-[10px] uppercase text-muted-foreground">{label}</p>
      <p className="mt-1 font-pixel text-2xl tabular-nums">{value}</p>
      {detail && <p className="text-xs text-muted-foreground">{detail}</p>}
    </div>
  );
}

const signed = (n: number) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${Math.abs(n)}`;

async function History({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const ids = sp.ids ? parseProfileIds([sp.ids]) : profileIds(await readSession());
  if (ids.length === 0) {
    return (
      <div className="max-w-xl space-y-4">
        <p className="text-muted-foreground">
          Relie tes comptes pour voir ton rang de la saison, tes saisons passées et l&apos;évolution de ta cote, partie par partie.
        </p>
        <Link href="/compte" className="inline-flex h-10 items-center rounded-lg bg-brand px-4 text-sm font-medium text-on-brand btn-press">
          Relier mes comptes
        </Link>
      </div>
    );
  }

  const players = (await Promise.all(ids.map((id) => getPlayer(id).catch(() => null)))).filter((p) => p !== null);
  if (players.length === 0) return <p className="text-muted-foreground">Ces comptes sont introuvables sur aoe4world.</p>;

  const base = { ids: sp.ids };
  const account = players.find((p) => String(p.profile_id) === sp.compte) ?? players[0];
  const modes = playedModes(players);
  const mode = modes.find((m) => m.mode === sp.mode) ?? modes[0];

  const histories = mode
    ? await Promise.all(
        players.map(async (p) => ({ player: p, points: await getRatingHistory(p.profile_id, mode.filter).catch(() => [] as RatingPoint[]) })),
      )
    : [];
  const withGames = histories.filter((h) => h.points.length > 0);
  const series: ChartSeries[] = withGames.map((h) => ({
    name: h.player.name,
    points: h.points.map((p) => ({ t: p.t, rating: p.rating, opponents: p.opponents, diff: p.diff, result: p.result, civ: civLabel(p.civilization) })),
  }));
  const points = withGames.flatMap((h) => h.points.map((p) => ({ ...p, name: h.player.name }))).sort((a, b) => b.t - a.t);
  const opp = points.filter((p) => p.opponents !== null);
  const best = withGames
    .map((h) => ({ name: h.player.name, last: h.points[h.points.length - 1], first: h.points[0], max: Math.max(...h.points.map((p) => p.rating)) }))
    .sort((a, b) => b.last.rating - a.last.rating)[0];

  return (
    <div className="space-y-10">
      <div className="space-y-4">
        {players.length > 1 && (
          <FilterLinks
            label="Compte"
            current={String(account.profile_id)}
            items={players.map((p) => ({
              value: String(p.profile_id),
              label: p.name,
              href: withParams(PATH, { ...base, mode: sp.mode }, { compte: String(p.profile_id) }),
            }))}
          />
        )}
        <SeasonPanel player={account} />
      </div>

      <section className="space-y-5">
        <h2 className="text-2xl font-bold">Évolution de la cote</h2>
        {!mode ? (
          <p className="text-muted-foreground">Aucune partie classée ou rapide sur ces comptes.</p>
        ) : (
          <>
            <FilterLinks
              label="Mode"
              current={mode.mode}
              items={modes.map((m) => ({ value: m.mode, label: m.label, href: withParams(PATH, { ...base, compte: sp.compte }, { mode: m.mode }) }))}
            />
            {best && (
              <div className="grid gap-3 sm:grid-cols-4">
                <Tile label="Cote actuelle" value={String(best.last.rating)} detail={withGames.length > 1 ? best.name : undefined} />
                <Tile label="Meilleure cote" value={String(best.max)} detail={`sur les ${points.length} dernières parties`} />
                <Tile
                  label="Évolution"
                  value={signed(best.last.rating - best.first.rating)}
                  detail={`depuis le ${dateFmt.format(best.first.t)}`}
                />
                <Tile
                  label="Adversaires"
                  value={opp.length ? String(Math.round(opp.reduce((s, p) => s + p.opponents!, 0) / opp.length)) : "–"}
                  detail="cote moyenne en face"
                />
              </div>
            )}
            <div className="rounded-xl border border-border bg-card p-3 sm:p-4">
              <RatingChart series={series} />
            </div>
            {mode.filter.startsWith("rm_") && mode.filter !== "rm_1v1" ? (
              <p className="text-xs text-muted-foreground">
                En classé équipe, aoe4world donne par partie le MMR (la cote cachée du matchmaking) et pas les points de
                classement : la courbe suit ce MMR.
              </p>
            ) : null}
            <details className="text-sm">
              <summary className="cursor-pointer text-muted-foreground hover:text-foreground">Voir les parties en tableau</summary>
              <Table className="mt-3">
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    {withGames.length > 1 && <TableHead>Compte</TableHead>}
                    <TableHead>Civilisation</TableHead>
                    <TableHead>Résultat</TableHead>
                    <TableHead className="text-right">Cote</TableHead>
                    <TableHead className="text-right">Écart</TableHead>
                    <TableHead className="text-right">Adversaires</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {points.slice(0, 100).map((p) => (
                    <TableRow key={`${p.account}-${p.gameId}`}>
                      <TableCell>
                        <Link className="hover:text-brand-text" href={`/aoe4/joueurs/${p.account}/parties/${p.gameId}`}>
                          {dateFmt.format(p.t)}
                        </Link>
                      </TableCell>
                      {withGames.length > 1 && <TableCell>{p.name}</TableCell>}
                      <TableCell>{civLabel(p.civilization)}</TableCell>
                      <TableCell>{p.result === "win" ? "Victoire" : p.result === "loss" ? "Défaite" : "–"}</TableCell>
                      <TableCell className="text-right tabular-nums">{p.rating}</TableCell>
                      <TableCell className="text-right tabular-nums">{p.diff ? signed(p.diff) : "–"}</TableCell>
                      <TableCell className="text-right tabular-nums">{p.opponents ?? "–"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </details>
          </>
        )}
      </section>
    </div>
  );
}

export default function HistoryPage({ searchParams }: { searchParams: Promise<Search> }) {
  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <h1 className="text-4xl font-bold tracking-tight">Historique de classement</h1>
        <p className="max-w-2xl text-muted-foreground">
          Ton rang de la saison en solo et en équipe, tes saisons passées, puis ta cote partie par partie sur tous tes comptes,
          face à celle de tes adversaires.
        </p>
      </header>
      <Suspense fallback={<p className="text-muted-foreground">Chargement de l&apos;historique…</p>}>
        <History searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
