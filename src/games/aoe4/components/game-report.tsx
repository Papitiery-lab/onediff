import { Link } from "@/i18n/navigation";
import { ChevronDown, Crosshair } from "lucide-react";
import type { GameReport, PlayerReport } from "@/games/aoe4/analysis/game";
import type { Phase } from "@/games/aoe4/analysis/compositions";
import { civLabel, formatTime } from "@/games/aoe4/aoe4world/labels";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const time = (t: number | null) => (t === null ? "—" : formatTime(t));
const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.round(t % 60)).padStart(2, "0")}`;
const pct = (x: number) => `${Math.round(x * 100)} %`;

/** The opponents' mistakes, one short card per opponent (Martin, 06/12: "à résumer"). */
export function Opportunities({ report }: { report: GameReport }) {
  if (!report.me) return null;
  const byOpponent = new Map<string, GameReport["opportunities"]>();
  for (const o of report.opportunities) byOpponent.set(o.opponent, [...(byOpponent.get(o.opponent) ?? []), o]);
  return (
    <section className="space-y-3">
      <h2 data-reveal className="text-lg font-semibold">
        Leurs erreurs à exploiter
      </h2>
      {byOpponent.size === 0 ? (
        <p data-reveal className="text-sm text-muted-foreground">
          Aucune erreur nette en face sur cette partie.
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[...byOpponent].map(([name, list]) => (
            <Card key={name} data-reveal size="sm" className="border-brand-text/40">
              <CardContent className="space-y-2">
                <p className="flex items-center gap-2 font-medium">
                  <Crosshair className="size-4 shrink-0 text-brand-text" /> {name}
                </p>
                <ul className="space-y-1.5 text-sm">
                  {list.map((o) => (
                    <li key={o.title}>
                      <span className="font-medium">{o.title}</span>
                      <span className="block text-xs text-muted-foreground">{o.detail}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}

function teamResult(team: PlayerReport[]) {
  const r = team[0]?.player.result;
  return r === "win" ? "victoire" : r === "loss" ? "défaite" : "";
}

export function TeamView({ report, viewer }: { report: GameReport; viewer: number }) {
  return (
    <section className="space-y-3">
      <h2 data-reveal className="text-lg font-semibold">
        Vue d&apos;ensemble des équipes
      </h2>
      {report.teams.map((team, i) => (
        <Card key={i} data-reveal size="sm">
          <CardHeader>
            <CardTitle className="text-sm text-muted-foreground">
              {i === 0 && report.me ? "Ton équipe" : `Équipe ${i + 1}`} · {teamResult(team)}
            </CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Joueur</TableHead>
                  <TableHead className="text-right">Féodal</TableHead>
                  <TableHead className="text-right">Château</TableHead>
                  <TableHead className="text-right">Villageois</TableHead>
                  <TableHead className="text-right">Tués / perdus</TableHead>
                  <TableHead className="text-right">Part de l&apos;éco</TableHead>
                  <TableHead className="text-right">Part des kills</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {team.map((p) => (
                  <TableRow key={p.profileId}>
                    <TableCell>
                      <Link
                        href={`/aoe4/joueurs/${p.profileId}`}
                        className={`hover:text-brand-text ${p.profileId === viewer ? "font-semibold" : ""}`}
                      >
                        {p.player.name}
                      </Link>
                      <span className="block text-xs text-muted-foreground">{civLabel(p.player.civilization)}</span>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{time(p.facts.feudalAt)}</TableCell>
                    <TableCell className="text-right tabular-nums">{time(p.facts.castleAt)}</TableCell>
                    <TableCell className="text-right tabular-nums">{p.facts.villagersBuilt}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {p.facts.kills} / {p.facts.losses}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{pct(p.ecoShare)}</TableCell>
                    <TableCell className="text-right tabular-nums">{pct(p.killShare)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ))}
    </section>
  );
}

const KIND_COLOR = { strength: "text-success", weakness: "text-danger", info: "text-muted-foreground" } as const;

function PlayerDetails({ p, open }: { p: PlayerReport; open: boolean }) {
  return (
    <details id={`joueur-${p.profileId}`} data-reveal open={open} className="group scroll-mt-32 rounded-lg border border-border">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0">
          <span className="font-medium">{p.player.name}</span>{" "}
          <span className="text-sm text-muted-foreground">
            {civLabel(p.player.civilization)} · {p.player.result === "win" ? "victoire" : "défaite"}
          </span>
        </span>
        <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
      </summary>
      <div className="grid gap-6 border-t border-border p-4 md:grid-cols-3">
        <div className="min-w-0 space-y-2">
          <h3 className="text-sm font-medium text-muted-foreground">Points forts et faibles</h3>
          <ul className="space-y-2 text-sm">
            {p.findings.map((f) => (
              <li key={f.title}>
                <span className={KIND_COLOR[f.kind]}>{f.title}</span>
                <span className="block text-muted-foreground">{f.detail}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="min-w-0 space-y-2">
          <h3 className="text-sm font-medium text-muted-foreground">Unités produites et perdues</h3>
          <Table>
            <TableBody>
              {p.units.map((u) => (
                <TableRow key={u.key}>
                  <TableCell className="py-1.5">{u.label}</TableCell>
                  <TableCell className="py-1.5 text-right tabular-nums">{u.produced}</TableCell>
                  <TableCell className={`py-1.5 text-right tabular-nums ${u.lost > 0 ? "text-danger" : "text-muted-foreground"}`}>
                    −{u.lost}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        <div className="min-w-0 space-y-2">
          <h3 className="text-sm font-medium text-muted-foreground">Ordre de construction</h3>
          <ol className="space-y-1 text-sm">
            {p.buildOrder.map((s) => (
              <li key={`${s.type}-${s.label}`} className="flex gap-3">
                <span className="w-10 shrink-0 text-right tabular-nums text-muted-foreground">{clock(s.at)}</span>
                <span className={s.type === "Age" ? "font-medium text-brand-text" : ""}>{s.label}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </details>
  );
}

export function EveryPlayer({ report, openId }: { report: GameReport; openId?: number }) {
  return (
    <section className="space-y-3">
      <h2 data-reveal className="text-lg font-semibold">
        Chaque joueur en détail
      </h2>
      {report.teams.flat().map((p) => (
        <PlayerDetails key={p.profileId} p={p} open={openId ? p.profileId === openId : p === report.me} />
      ))}
    </section>
  );
}

const indexColor = (i: number | null) =>
  i === null ? "border-border text-foreground" : i >= 1.2 ? "border-success/50 bg-success/10 text-success" : i <= 0.8 ? "border-danger/50 bg-danger/10 text-danger" : "border-border text-foreground";
const verdictOf = (i: number | null) => (i === null ? "" : i >= 1.2 ? "gagne l'échange" : i <= 0.8 ? "perd l'échange" : "échange égal");

/**
 * Each age: what each player made, and what would have done better against what the other side
 * made (Martin, 06/12: "on a fait ça, on aurait dû faire ça"). Green units win the trade for the
 * same resources, red ones lose it.
 */
export function Compositions({ phases, viewer }: { phases: Phase[]; viewer: string | undefined }) {
  if (phases.length === 0) return null;
  return (
    <section className="space-y-3">
      <h2 data-reveal className="text-lg font-semibold">
        Armées par âge : ce qui a été fait, ce qu&apos;il fallait faire
      </h2>
      <p data-reveal className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
        <span>Chaque unité est jugée contre l&apos;armée d&apos;en face au même âge, à ressources égales.</span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-success" /> gagne l&apos;échange
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-danger" /> perd l&apos;échange
        </span>
      </p>
      {phases.map((ph) => (
        <Card key={ph.age} data-reveal size="sm">
          <CardHeader>
            <CardTitle className="text-sm">
              {ph.label} <span className="font-normal text-muted-foreground">· {formatTime(ph.from)} à {formatTime(ph.to)}</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {ph.sides.flatMap((side) =>
              side.players.map((p) => {
                const made = new Set(p.produced.map((u) => u.key));
                const better = p.best.filter((b) => !made.has(b.key) && (p.score === null || b.score > p.score));
                return (
                  <div key={`${side.team}-${p.name}`} className="grid gap-2 border-t border-border/60 pt-3 first:border-0 first:pt-0 md:grid-cols-[10rem_minmax(0,1fr)_minmax(0,1fr)]">
                    <p className="min-w-0">
                      <span className={p.name === viewer ? "font-semibold" : "font-medium"}>{p.name}</span>
                      <span className="block text-xs text-muted-foreground">{civLabel(p.civilization)}</span>
                    </p>
                    <div className="min-w-0 space-y-1">
                      <p className="text-xs text-muted-foreground">Ce qui a été fait</p>
                      {p.produced.length === 0 ? (
                        <p className="text-sm text-muted-foreground">Aucune unité militaire</p>
                      ) : (
                        <ul className="flex flex-wrap gap-1.5 text-sm">
                          {p.produced.map((u) => (
                            <li key={u.key} title={verdictOf(u.score)} className={`rounded-md border px-2 py-0.5 ${indexColor(u.score)}`}>
                              {u.label} <span className="tabular-nums opacity-80">({u.count})</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                    <div className="min-w-0 space-y-1">
                      <p className="text-xs text-muted-foreground">Ce qu&apos;il fallait faire</p>
                      {better.length === 0 ? (
                        <p className="text-sm text-success">{p.produced.length ? "C'était le bon choix." : "—"}</p>
                      ) : (
                        <ul className="space-y-0.5 text-sm">
                          {better.map((b) => (
                            <li key={b.key}>
                              <span className="font-medium">{b.label}</span>
                              {b.reason && <span className="text-muted-foreground"> · {b.reason}</span>}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                );
              }),
            )}
          </CardContent>
        </Card>
      ))}
    </section>
  );
}
