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

export function Opportunities({ report }: { report: GameReport }) {
  if (!report.me) return null;
  return (
    <section className="space-y-3">
      <h2 data-reveal className="text-lg font-semibold">
        Erreurs adverses à exploiter
      </h2>
      {report.opportunities.length === 0 ? (
        <p data-reveal className="text-sm text-muted-foreground">
          Aucune erreur nette chez les adversaires sur cette partie.
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {report.opportunities.map((o) => (
            <Card key={`${o.opponent}-${o.title}`} data-reveal size="sm" className="border-brand-text/50">
              <CardContent className="flex gap-3">
                <Crosshair className="mt-0.5 size-5 shrink-0 text-brand-text" />
                <div className="min-w-0">
                  <p className="font-medium">
                    {o.opponent} · {o.title}
                  </p>
                  <p className="text-muted-foreground">{o.detail}</p>
                </div>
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
    <details data-reveal open={open} className="group rounded-lg border border-border">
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

export function EveryPlayer({ report }: { report: GameReport }) {
  return (
    <section className="space-y-3">
      <h2 data-reveal className="text-lg font-semibold">
        Chaque joueur en détail
      </h2>
      {report.teams.flat().map((p) => (
        <PlayerDetails key={p.profileId} p={p} open={p === report.me} />
      ))}
    </section>
  );
}

const indexColor = (i: number | null) =>
  i === null ? "text-muted-foreground" : i >= 1.2 ? "text-success" : i <= 0.8 ? "text-danger" : "text-foreground";
const fmtIndex = (i: number | null) => (i === null ? "—" : `×${i.toFixed(2).replace(".", ",")}`);

export function Compositions({ phases, viewer }: { phases: Phase[]; viewer: string | undefined }) {
  if (phases.length === 0) return null;
  return (
    <section className="space-y-3">
      <h2 data-reveal className="text-lg font-semibold">
        Compositions d&apos;armée par phase
      </h2>
      <p data-reveal className="text-sm text-muted-foreground">
        Chaque unité est notée contre l&apos;armée produite en face pendant la même phase, à ressources égales :
        au-dessus de ×1 elle gagne l&apos;échange, en dessous elle le perd. Les meilleurs choix sont pris dans les unités
        de la civilisation à cet âge. Calcul à partir des dégâts, bonus et armures de data.aoe4world, sans les
        technologies ni la micro.
      </p>
      {phases.map((ph) => (
        <Card key={ph.age} data-reveal size="sm">
          <CardHeader>
            <CardTitle className="text-sm">
              {ph.label} <span className="font-normal text-muted-foreground">· {formatTime(ph.from)} à {formatTime(ph.to)}</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Joueur</TableHead>
                  <TableHead>Unités produites</TableHead>
                  <TableHead className="text-right">Efficacité</TableHead>
                  <TableHead>Meilleurs choix contre l&apos;adversaire</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {ph.sides.flatMap((side) =>
                  side.players.map((p) => (
                    <TableRow key={`${side.team}-${p.name}`}>
                      <TableCell className="align-top">
                        <span className={p.name === viewer ? "font-semibold" : ""}>{p.name}</span>
                        <span className="block text-xs text-muted-foreground">{civLabel(p.civilization)}</span>
                      </TableCell>
                      <TableCell className="align-top whitespace-normal">
                        {p.produced.length === 0 ? (
                          <span className="text-muted-foreground">Aucune unité militaire</span>
                        ) : (
                          <span className="flex flex-wrap gap-x-3 gap-y-1">
                            {p.produced.map((u) => (
                              <span key={u.key}>
                                {u.label} ×{u.count} <span className={`tabular-nums ${indexColor(u.score)}`}>{fmtIndex(u.score)}</span>
                              </span>
                            ))}
                          </span>
                        )}
                      </TableCell>
                      <TableCell className={`text-right align-top font-medium tabular-nums ${indexColor(p.score)}`}>
                        {fmtIndex(p.score)}
                      </TableCell>
                      <TableCell className="align-top whitespace-normal">
                        <span className="flex flex-wrap gap-x-3 gap-y-1">
                          {p.best.map((b) => (
                            <span key={b.key} title={b.reason}>
                              {b.label} <span className={`tabular-nums ${indexColor(b.score)}`}>{fmtIndex(b.score)}</span>
                            </span>
                          ))}
                        </span>
                      </TableCell>
                    </TableRow>
                  )),
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ))}
    </section>
  );
}
