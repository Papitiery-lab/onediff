import { Link } from "@/i18n/navigation";
import { ChevronDown, Crosshair } from "lucide-react";
import type { GameReport, Opportunity, PlayerReport } from "@/games/aoe4/analysis/game";
import type { Phase } from "@/games/aoe4/analysis/compositions";
import { civLabel, formatTime } from "@/games/aoe4/aoe4world/labels";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useTranslations, useLocale } from "next-intl";
import type { Lang } from "@/i18n/format";
import { pick } from "@/i18n/format";

const time = (t: number | null) => (t === null ? "—" : formatTime(t));
const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.round(t % 60)).padStart(2, "0")}`;
const pct = (x: number) => `${Math.round(x * 100)} %`;
const pctLang = (x: number, lang: string) => (lang === "en" ? `${Math.round(x * 100)}%` : `${Math.round(x * 100)} %`);
const share = (n: number, total: number, lang: string) => (total ? pctLang(n / total, lang) : "");

/** The opponents' mistakes, one short card per opponent (Martin, 06/12: "à résumer"). */
/** One player's Top 3 and strengths (verdicts.ts), as plain data for the page. */
export type VerdictLines = { top: { title: string; why: string }[]; strengths: string[] };

export function Opportunities({ report, opportunities }: { report: GameReport; opportunities: Opportunity[] }) {
  const t = useTranslations("Aoe4GameReport");
  if (!report.me) return null;
  const byOpponent = new Map<string, Opportunity[]>();
  for (const o of opportunities) byOpponent.set(o.opponent, [...(byOpponent.get(o.opponent) ?? []), o]);
  return (
    <section className="space-y-3">
      <h2 data-reveal className="text-lg font-semibold">
        {t("theirMistakesToExploit")}</h2>
      {byOpponent.size === 0 ? (
        <p data-reveal className="text-sm text-muted-foreground">
          {t("noClearMistakeOnThe")}</p>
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

function teamResult(team: PlayerReport[], lang: string) {
  const r = team[0]?.player.result;
  return r === "win" ? pick(lang, "victoire", "victory") : r === "loss" ? pick(lang, "défaite", "defeat") : "";
}

export function TeamView({ report, viewer }: { report: GameReport; viewer: number }) {
  const lang = useLocale() as Lang;
  const t = useTranslations("Aoe4GameReport");
  return (
    <section className="space-y-3">
      <h2 data-reveal className="text-lg font-semibold">
        {t("teamOverview")}</h2>
      {report.teams.map((team, i) => (
        <Card key={i} data-reveal size="sm">
          <CardHeader>
            <CardTitle className="text-sm text-muted-foreground">
              {i === 0 && report.me ? pick(lang, "Ton équipe", "Your team") : `${pick(lang, "Équipe", "Team")} ${i + 1}`} · {teamResult(team, lang)}
            </CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("player")}</TableHead>
                  <TableHead className="text-right">{t("feudal")}</TableHead>
                  <TableHead className="text-right">{t("castle")}</TableHead>
                  <TableHead className="text-right">{t("villagers")}</TableHead>
                  <TableHead className="text-right">{t("killedLost")}</TableHead>
                  <TableHead className="text-right">{t("economyShare")}</TableHead>
                  <TableHead className="text-right">{t("killShare")}</TableHead>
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
                      <span className="block text-xs text-muted-foreground">{civLabel(p.player.civilization, lang)}</span>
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

function PlayerDetails({ p, open, verdict }: { p: PlayerReport; open: boolean; verdict?: VerdictLines }) {
  const lang = useLocale() as Lang;
  const tx = useTranslations("Aoe4GameReport");
  return (
    <details id={`joueur-${p.profileId}`} data-reveal open={open} className="group scroll-mt-32 rounded-lg border border-border">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0">
          <span className="font-medium">{p.player.name}</span>{" "}
          <span className="text-sm text-muted-foreground">
            {civLabel(p.player.civilization, lang)} · {p.player.result === "win" ? pick(lang, "victoire", "victory") : pick(lang, "défaite", "defeat")}
          </span>
        </span>
        <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
      </summary>
      <div className="grid gap-6 border-t border-border p-4 md:grid-cols-3">
        <div className="min-w-0 space-y-2">
          <h3 className="text-sm font-medium text-muted-foreground">{tx("strengthsAndWeaknesses")}</h3>
          <ul className="space-y-2 text-sm">
            {verdict?.strengths.map((s) => (
              <li key={s} className="text-success">
                {s}
              </li>
            ))}
            {verdict?.top.map((w) => (
              <li key={w.title}>
                <span className="text-danger">{w.title}</span>
                <span className="block text-muted-foreground">{w.why}</span>
              </li>
            ))}
            {p.findings.map((f) => (
              <li key={f.title}>
                <span className={KIND_COLOR[f.kind]}>{f.title}</span>
                <span className="block text-muted-foreground">{f.detail}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="min-w-0 space-y-2">
          <h3 className="text-sm font-medium text-muted-foreground">{tx("unitsProducedAndLost")}</h3>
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
          <h3 className="text-sm font-medium text-muted-foreground">{tx("buildOrder")}</h3>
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

export function EveryPlayer({ report, openId, verdicts }: { report: GameReport; openId?: number; verdicts?: Record<number, VerdictLines> }) {
  const t = useTranslations("Aoe4GameReport");
  return (
    <section className="space-y-3">
      <h2 data-reveal className="text-lg font-semibold">
        {t("eachPlayerInDetail")}</h2>
      {report.teams.flat().map((p) => (
        <PlayerDetails key={p.profileId} p={p} open={openId ? p.profileId === openId : p === report.me} verdict={verdicts?.[p.profileId]} />
      ))}
    </section>
  );
}

const indexColor = (i: number | null) =>
  i === null ? "border-border text-foreground" : i >= 1.2 ? "border-success/50 bg-success/10 text-success" : i <= 0.8 ? "border-danger/50 bg-danger/10 text-danger" : "border-border text-foreground";
const verdictOf = (i: number | null, lang: string) => (i === null ? "" : i >= 1.2 ? pick(lang, "gagne l'échange", "wins the trade") : i <= 0.8 ? pick(lang, "perd l'échange", "loses the trade") : pick(lang, "échange égal", "even trade"));

/**
 * Each age: what each player made, and what would have done better against what the other side
 * made (Martin, 06/12: "on a fait ça, on aurait dû faire ça"). Green units win the trade for the
 * same resources, red ones lose it.
 */
export function Compositions({ phases, viewer }: { phases: Phase[]; viewer: string | undefined }) {
  const lang = useLocale() as Lang;
  const tx = useTranslations("Aoe4GameReport");
  if (phases.length === 0) return null;
  return (
    <section className="space-y-3">
      <h2 data-reveal className="text-lg font-semibold">
        {tx("armiesByAgeWhatWas")}</h2>
      <p data-reveal className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
        <span>{tx("eachUnitIsJudgedAgainst")}</span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-success" /> {tx("winsTheTrade")}</span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-danger" /> {tx("losesTheTrade")}</span>
      </p>
      {phases.map((ph) => (
        <Card key={ph.age} data-reveal size="sm">
          <CardHeader>
            <CardTitle className="text-sm">
              {ph.label} <span className="font-normal text-muted-foreground">· {formatTime(ph.from)} {pick(lang, "à", "to")} {formatTime(ph.to)}</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {ph.sides.map((side) => {
              const total = side.enemy.reduce((n, u) => n + u.count, 0);
              return (
                <div key={side.team} className="space-y-2">
                  {/* The army each side faced at this age, the one the ideal mix answers (backlog 04/12). */}
                  <p className="text-xs text-muted-foreground">
                    <span className="font-medium text-foreground">{tx("facing")}</span>{" "}
                    {total === 0 ? tx("noEnemyArmy") : side.enemy.slice(0, 5).map((u) => `${u.label} ${share(u.count, total, lang)}`).join(" · ")}
                  </p>
                  <div className="overflow-hidden rounded-lg border border-border/60">
                    <div className="hidden bg-muted/40 px-3 py-1.5 text-xs text-muted-foreground md:grid md:grid-cols-[10rem_minmax(0,1fr)_minmax(0,1fr)_7rem] md:gap-3">
                      <span>{tx("player")}</span>
                      <span>{tx("whatWasDone")}</span>
                      <span>{tx("idealArmy")}</span>
                      <span className="text-right">{tx("winningShare")}</span>
                    </div>
                    {side.players.map((p) => {
                      const made = p.produced.reduce((n, u) => n + u.count, 0);
                      const done = new Set(p.produced.map((u) => u.key));
                      return (
                        <div key={p.name} className="grid gap-2 border-t border-border/60 px-3 py-2.5 first:border-0 md:grid-cols-[10rem_minmax(0,1fr)_minmax(0,1fr)_7rem] md:gap-3 [&:nth-child(2)]:border-0">
                          <p className="min-w-0">
                            <span className={p.name === viewer ? "font-semibold" : "font-medium"}>{p.name}</span>
                            <span className="block text-xs text-muted-foreground">{civLabel(p.civilization, lang)}</span>
                          </p>
                          <div className="min-w-0 space-y-1">
                            <p className="text-xs text-muted-foreground md:hidden">{tx("whatWasDone")}</p>
                            {p.produced.length === 0 ? (
                              <p className="text-sm text-muted-foreground">{tx("noMilitaryUnit")}</p>
                            ) : (
                              <ul className="flex flex-wrap gap-1.5 text-sm">
                                {p.produced.map((u) => (
                                  <li key={u.key} title={verdictOf(u.score, lang)} className={`rounded-md border px-2 py-0.5 ${indexColor(u.score)}`}>
                                    {u.label} <span className="tabular-nums opacity-80">{share(u.count, made, lang)}</span>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>
                          <div className="min-w-0 space-y-1">
                            <p className="text-xs text-muted-foreground md:hidden">{tx("idealArmy")}</p>
                            {p.ideal.length === 0 ? (
                              <p className="text-sm text-muted-foreground">—</p>
                            ) : (
                              <ul className="flex flex-wrap gap-1.5 text-sm">
                                {p.ideal.map((b) => (
                                  <li key={b.key} title={b.reason} className={`rounded-md border px-2 py-0.5 ${done.has(b.key) ? "border-success/50 bg-success/10" : "border-border"}`}>
                                    {b.label} <span className="tabular-nums opacity-80">{pctLang(b.share, lang)}</span>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>
                          <p className="flex items-baseline justify-between gap-2 text-sm md:block md:text-right">
                            <span className="text-xs text-muted-foreground md:hidden">{tx("winningShare")}</span>
                            <span className={`font-medium tabular-nums ${p.winning === null ? "text-muted-foreground" : p.winning >= 0.6 ? "text-success" : p.winning < 0.4 ? "text-danger" : ""}`}>
                              {p.winning === null ? "—" : pctLang(p.winning, lang)}
                            </span>
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      ))}
    </section>
  );
}
