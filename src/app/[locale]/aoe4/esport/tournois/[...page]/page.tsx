import { ScrollRow } from "@/components/common/scroll-row";
import { Link } from "@/i18n/navigation";
import { io } from "next/cache";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ExternalLink } from "lucide-react";
import { PageSources } from "@/components/common/page-sources";
import { Card, CardContent } from "@/components/ui/card";
import { Bracket, GroupCard } from "@/esport/components/bracket";
import { dateRange, dayKey, isLive, matchDate, place, requestTime, roundLabel, stageLabel, tournamentHref, usd } from "@/esport/components/format";
import { LiveBadge, LpCivFlag, MatchCard, PlayerName, streamUrl, vodUrl } from "@/esport/components/match";
import { getTranslations } from "next-intl/server";
import { civDrafts } from "@/esport/aoe2cm/client";
import { AOE2CM, draftStats } from "@/esport/aoe2cm/draft";
import { aoe4Tournament } from "@/esport/liquipedia/client";
import { LP_CIVS, type Match, type TournamentPage } from "@/esport/liquipedia/tournament";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import { cn } from "@/lib/utils";

type Params = { page: string[] };
type Search = { vue?: string };

const VIEWS = [
  { id: "apercu", label: "Aperçu" },
  { id: "matchs", label: "Matchs" },
  { id: "parties", label: "Parties" },
  { id: "stats", label: "Statistiques" },
] as const;
type View = (typeof VIEWS)[number]["id"];

const pageOf = (segments: string[]) => segments.map(decodeURIComponent).join("/");

export async function generateMetadata({ params }: { params: Promise<Params> }) {
  const page = pageOf((await params).page);
  return { title: `${page.split("/")[0].replace(/_/g, " ")} · E-sport` };
}

const allMatches = (t: TournamentPage) => t.stages.flatMap((s) => s.groups.flatMap((g) => g.matches));

const TYPES: Record<string, string> = { Online: "En ligne", Offline: "Sur place (LAN)", Hybrid: "Hybride" };
const LOCATIONS: Record<string, string> = { World: "Monde", Europe: "Europe", "North America": "Amérique du Nord", Asia: "Asie", China: "Chine" };

function Section({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("min-w-0 space-y-2", className)}>
      <h2 className="text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function Overview({ t, now }: { t: TournamentPage; now: number }) {
  const matches = allMatches(t);
  const upcoming = matches
    .filter((m) => !m.winner && m.opponents[0] && m.opponents[1] && m.date && Date.parse(m.date) + 5 * 3600 * 1000 > now)
    .sort((a, b) => (a.date ?? "").localeCompare(b.date ?? ""))
    .slice(0, 6);
  const info: [string, React.ReactNode][] = (
    [
      ["Organisateur", t.organizer],
      ["Format", t.format],
      ["Type", t.type && (TYPES[t.type] ?? t.type)],
      ["Lieu", t.location && (LOCATIONS[t.location] ?? t.location)],
      ["Dates", dateRange(t.start, t.end)],
      ["Version du jeu", t.version],
      ["Cagnotte", usd(t.prizeUsd)],
      ["Joueurs", t.participants.length || null],
    ] as [string, React.ReactNode][]
  ).filter(([, v]) => v);

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <div className="min-w-0 space-y-8">
        {upcoming.length > 0 && (
          <Section title="Prochains matchs">
            <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {upcoming.map((m) => (
                <li key={m.key}>
                  <MatchCard m={m} now={now} label={roundLabel(m.label)} />
                </li>
              ))}
            </ul>
          </Section>
        )}

        {t.participants.length > 0 && (
          <Section title={`Participants (${t.participants.length})`}>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-1 sm:grid-cols-3 xl:grid-cols-4">
              {t.participants.map((p) => (
                <li key={p} className="flex min-w-0 border-b border-foreground/10 py-1.5 text-sm">
                  <PlayerName name={p} />
                </li>
              ))}
            </ul>
          </Section>
        )}

        {t.prizes.length > 0 && (
          <Section title="Cagnotte">
            <Card size="sm">
              <CardContent className="divide-y divide-border">
                {t.prizes.map((p) => (
                  <div key={p.from} className="flex items-center gap-4 py-2 text-sm">
                    <span className={cn("w-24 shrink-0 font-pixel text-xs whitespace-nowrap", p.from === 1 && "text-mustard")}>{place(p.from, p.to)}</span>
                    <span className="min-w-0 flex-1 truncate">
                      {p.opponents.length ? (
                        p.opponents.map((o, i) => (
                          <span key={o}>
                            {i > 0 && ", "}
                            <PlayerName name={o} />
                          </span>
                        ))
                      ) : (
                        <span className="text-muted-foreground">À jouer</span>
                      )}
                    </span>
                    <span className="shrink-0 tabular-nums">{usd(p.usd)}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </Section>
        )}
      </div>

      <aside className="space-y-8">
        <Section title="Infos">
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
            {info.map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="text-muted-foreground">{k}</dt>
                <dd className="text-right">{v}</dd>
              </div>
            ))}
          </dl>
        </Section>
        {t.maps.length > 0 && (
          <Section title="Cartes">
            <ul className="flex flex-wrap gap-1.5">
              {t.maps.map((m) => (
                <li key={m} className="rounded-md border border-foreground/20 px-2 py-1 text-xs">
                  {m}
                </li>
              ))}
            </ul>
          </Section>
        )}
        {t.broadcasts.length > 0 && (
          <Section title="Diffusion">
            <ul className="space-y-2 text-sm">
              {t.broadcasts.map((b, i) => (
                <li key={i}>
                  <span className="block text-xs text-muted-foreground">{[b.position, b.lang].filter(Boolean).join(" · ")}</span>
                  {b.people.map((p) => p.name).join(", ")}
                </li>
              ))}
            </ul>
          </Section>
        )}
        {t.links.length > 0 && (
          <Section title="Liens">
            <ul className="space-y-1 text-sm">
              {t.links.map((l) => (
                <li key={l.url}>
                  <a href={l.url} className="inline-flex items-center gap-1.5 hover:text-brand-text hover:underline">
                    {l.label}
                    <ExternalLink className="size-3" aria-hidden />
                  </a>
                </li>
              ))}
            </ul>
          </Section>
        )}
      </aside>
    </div>
  );
}

function Matches({ t, now }: { t: TournamentPage; now: number }) {
  if (!t.stages.length) return <p className="text-muted-foreground">Les matchs ne sont pas encore annoncés.</p>;
  return (
    <div className="space-y-10">
      {t.stages.map((s) => {
        const small = s.groups.length > 1 && s.groups.every((g) => g.matches.length <= 8);
        return (
          <Section key={s.title} title={stageLabel(s.title)}>
            {small ? (
              <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
                {s.groups.map((g, i) => (
                  <GroupCard key={i} group={g} now={now} title={g.title && stageLabel(g.title)} />
                ))}
              </div>
            ) : (
              s.groups.map((g, i) => (
                <div key={i} className="space-y-2">
                  {g.title && s.groups.length > 1 && <h3 className="font-semibold">{stageLabel(g.title)}</h3>}
                  <Bracket group={g} now={now} />
                </div>
              ))
            )}
          </Section>
        );
      })}
    </div>
  );
}

/** Stream, VOD and draft links of a played match. */
async function MatchLinks({ m }: { m: Match }) {
  const tr = await getTranslations("EsportPro");
  const links: { label: string; url: string }[] = [];
  const vod = vodUrl(m.vod);
  if (vod) links.push({ label: tr("replay"), url: vod });
  else if (m.streams[0]) links.push({ label: m.streams[0].platform === "twitch" ? "Twitch" : "YouTube", url: streamUrl(m.streams[0]) });
  m.civDrafts.forEach((id, i) => links.push({ label: m.civDrafts.length > 1 ? `${tr("draftLink")} ${i + 1}` : tr("draftLink"), url: `${AOE2CM}/draft/${id}` }));
  if (!links.length) return null;
  return (
    <p className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
      {links.map((l) => (
        <a key={l.url} href={l.url} className="inline-flex items-center gap-1 text-brand-text hover:underline">
          {l.label}
          <ExternalLink className="size-3" aria-hidden />
        </a>
      ))}
    </p>
  );
}

async function Games({ t }: { t: TournamentPage }) {
  const tr = await getTranslations("EsportPro");
  const ms = allMatches(t)
    .filter((m) => m.games.some((g) => g.winner))
    .sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""));
  if (!ms.length) return <p className="text-muted-foreground">Aucune partie jouée pour l&apos;instant.</p>;
  const days = new Map<string, Match[]>();
  for (const m of ms) days.set(dayKey(m.date), [...(days.get(dayKey(m.date)) ?? []), m]);
  return (
    <div className="space-y-8">
      {[...days].map(([day, list]) => (
        <Section key={day} title={day ? new Date(`${day}T12:00:00Z`).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }) : "Sans date"}>
          <ul className="grid gap-3 lg:grid-cols-2">
            {list.map((m) => (
              <li key={m.key}>
                <Card size="sm">
                  <CardContent className="space-y-2">
                    <p className="flex flex-wrap items-baseline gap-x-2 text-sm">
                      <PlayerName name={m.opponents[0]} className={cn(m.winner === 1 && "font-semibold")} />
                      <span className="tabular-nums text-muted-foreground">
                        {m.score[0]}–{m.score[1]}
                      </span>
                      <PlayerName name={m.opponents[1]} className={cn(m.winner === 2 && "font-semibold")} />
                      <span className="ml-auto text-xs text-muted-foreground">{[roundLabel(m.label), matchDate(m.date)?.split(", ")[1]].filter(Boolean).join(" · ")}</span>
                    </p>
                    <ol className="divide-y divide-foreground/10 text-sm">
                      {m.games
                        .filter((g) => g.winner)
                        .map((g, i) => (
                          <li key={i} className="grid grid-cols-[1.5rem_minmax(0,1fr)_auto_auto_auto] items-center gap-2 py-1.5">
                            <span className="text-xs text-muted-foreground tabular-nums">{i + 1}</span>
                            <span className="flex min-w-0 items-center gap-1.5">
                              <span className="truncate">{g.map ?? "Carte inconnue"}</span>
                              {vodUrl(g.vod) && (
                                <a href={vodUrl(g.vod)!} className="shrink-0 text-xs text-brand-text hover:underline" aria-label={tr("replayGame", { n: i + 1 })}>
                                  ▶
                                </a>
                              )}
                            </span>
                            <span className={cn("flex items-center gap-1", g.winner !== 1 && "opacity-40")}>
                              <LpCivFlag code={g.civs[0]} />
                            </span>
                            <span className="text-xs text-muted-foreground">contre</span>
                            <span className={cn("flex items-center gap-1", g.winner !== 2 && "opacity-40")}>
                              <LpCivFlag code={g.civs[1]} />
                            </span>
                          </li>
                        ))}
                    </ol>
                    <MatchLinks m={m} />
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>
        </Section>
      ))}
    </div>
  );
}

async function Stats({ t }: { t: TournamentPage }) {
  const tr = await getTranslations("EsportPro");
  const played = allMatches(t).filter((m) => m.games.some((g) => g.winner));
  const games = played.flatMap((m) => m.games.filter((g) => g.winner));
  if (!games.length) return <p className="text-muted-foreground">Les statistiques arrivent avec les premières parties.</p>;
  const { drafts, missing } = await civDrafts(played.flatMap((m) => m.civDrafts));
  const drafted = draftStats(drafts);
  const civs = new Map<string, { picks: number; wins: number }>();
  const maps = new Map<string, number>();
  for (const g of games) {
    if (g.map) maps.set(g.map, (maps.get(g.map) ?? 0) + 1);
    g.civs.forEach((c, i) => {
      if (!c || !LP_CIVS[c]) return;
      const s = civs.get(LP_CIVS[c]) ?? { picks: 0, wins: 0 };
      s.picks++;
      if (g.winner === i + 1) s.wins++;
      civs.set(LP_CIVS[c], s);
    });
  }
  // Civilizations only seen in drafts (banned every time, or never played) still get a row.
  for (const slug of drafted.keys()) if (!civs.has(slug)) civs.set(slug, { picks: 0, wins: 0 });
  const hasDrafts = drafts.length > 0;
  const civRows = [...civs].sort(
    (a, b) => b[1].picks - a[1].picks || (drafted.get(b[0])?.banned ?? 0) - (drafted.get(a[0])?.banned ?? 0),
  );
  const maxPicks = Math.max(1, ...civRows.map(([, s]) => s.picks));
  const mostBanned = [...drafted].filter(([, d]) => d.banned > 0).sort((a, b) => b[1].banned - a[1].banned).slice(0, 5);
  const mapRows = [...maps].sort((a, b) => b[1] - a[1]);
  const code = (slug: string) => Object.keys(LP_CIVS).find((k) => LP_CIVS[k] === slug) ?? null;
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <Section title={`Civilisations (${games.length} parties)`}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[30rem] text-sm">
            <thead className="text-left text-xs text-muted-foreground">
              <tr>
                <th className="py-1 font-normal">Civilisation</th>
                <th className="w-1/4 py-1 font-normal">{tr("played")}</th>
                <th className="py-1 text-right font-normal">{tr("winRate")}</th>
                {hasDrafts && (
                  <>
                    <th className="py-1 text-right font-normal" title={tr("pickedHelp")}>
                      {tr("picked")}
                    </th>
                    <th className="py-1 text-right font-normal" title={tr("bannedHelp")}>
                      {tr("banned")}
                    </th>
                  </>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-foreground/10">
              {civRows.map(([slug, s]) => {
                const d = drafted.get(slug);
                return (
                  <tr key={slug}>
                    <td className="py-1.5">
                      <span className="flex items-center gap-2">
                        <LpCivFlag code={code(slug)} />
                        {civLabel(slug)}
                      </span>
                    </td>
                    <td className="py-1.5">
                      <span className="flex items-center gap-2">
                        {s.picks > 0 && <span className="h-2 bg-brand" style={{ width: `${(s.picks / maxPicks) * 100}%` }} aria-hidden />}
                        <span className="tabular-nums text-muted-foreground">{s.picks}</span>
                      </span>
                    </td>
                    <td className="py-1.5 text-right tabular-nums">
                      {s.picks ? (
                        <>
                          {Math.round((s.wins / s.picks) * 100)} %<span className="ml-1 text-xs text-muted-foreground">({s.wins})</span>
                        </>
                      ) : (
                        <span className="text-muted-foreground">–</span>
                      )}
                    </td>
                    {hasDrafts && (
                      <>
                        <td className="py-1.5 text-right tabular-nums">{d?.picked || <span className="text-muted-foreground">0</span>}</td>
                        <td className={cn("py-1.5 text-right tabular-nums", d?.banned && "text-danger")}>{d?.banned || <span className="text-muted-foreground">0</span>}</td>
                      </>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-muted-foreground">
          {hasDrafts ? (
            <>
              <a className="underline underline-offset-2" href={AOE2CM}>
                {tr("draftsSource", { count: drafts.length })}
              </a>
              . {tr("pickedHelp")} {tr("bannedHelp")} {missing > 0 && tr("draftsMissing", { count: missing })}
            </>
          ) : (
            tr("noDrafts")
          )}
        </p>
      </Section>
      <div className="min-w-0 space-y-8">
        {mostBanned.length > 0 && (
          <Section title={tr("mostBanned")}>
            <ul className="divide-y divide-foreground/10 text-sm">
              {mostBanned.map(([slug, d]) => (
                <li key={slug} className="flex items-center gap-2 py-1.5">
                  <LpCivFlag code={code(slug)} />
                  <span className="min-w-0 flex-1 truncate">{civLabel(slug)}</span>
                  <span className="tabular-nums text-muted-foreground">
                    {d.banned}/{drafts.length}
                  </span>
                </li>
              ))}
            </ul>
          </Section>
        )}
        <Section title="Cartes jouées">
          <ul className="divide-y divide-foreground/10 text-sm">
            {mapRows.map(([m, n]) => (
              <li key={m} className="flex justify-between py-1.5">
                <span>{m}</span>
                <span className="tabular-nums text-muted-foreground">{n}</span>
              </li>
            ))}
          </ul>
        </Section>
      </div>
    </div>
  );
}

async function Tournament({ params, searchParams }: { params: Promise<Params>; searchParams: Promise<Search> }) {
  const [{ page: segments }, sp] = await Promise.all([params, searchParams]);
  const page = pageOf(segments);
  const t = await aoe4Tournament(page);
  if (t === "missing") notFound();
  if (!t)
    return (
      <p className="text-muted-foreground">
        Liquipedia ne répond pas pour l&apos;instant. Réessaie dans quelques minutes, ou ouvre{" "}
        <a className="underline underline-offset-2" href={`https://liquipedia.net/ageofempires/${page}`}>
          la page du tournoi sur Liquipedia
        </a>
        .
      </p>
    );
  const view: View = VIEWS.some((v) => v.id === sp.vue) ? (sp.vue as View) : "apercu";
  await io();
  const now = requestTime();
  const live = allMatches(t).some((m) => isLive(m, now));
  const base = tournamentHref(t.page);

  return (
    <article className="space-y-6">
      <header className="space-y-3">
        <Link href="/aoe4/esport" className="text-sm text-muted-foreground hover:text-foreground">
          ← E-sport
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          {t.tier && <span className="rounded-md border border-mustard bg-mustard/15 px-2 py-1 font-pixel text-xs">Tier {t.tier.replace("-Tier", "")}</span>}
          <h1 className="h1-sm">{t.name}</h1>
          {live && <LiveBadge />}
        </div>
        <p className="text-sm text-muted-foreground">
          {[dateRange(t.start, t.end), usd(t.prizeUsd), t.organizer && `par ${t.organizer}`].filter(Boolean).join(" · ")}
        </p>
        {t.tabs.length > 1 && (
          <nav aria-label="Étapes du tournoi" className="flex flex-wrap gap-1.5">
            {t.tabs.map((x) => (
              <Link
                key={x.page}
                href={tournamentHref(x.page)}
                aria-current={x.page === t.page ? "page" : undefined}
                className={cn(
                  "rounded-md border px-3 py-1 text-xs",
                  x.page === t.page ? "border-info bg-info/15" : "border-border text-muted-foreground hover:text-foreground",
                )}
              >
                {stageLabel(x.name)}
              </Link>
            ))}
          </nav>
        )}
      </header>

      <ScrollRow aria-label="Vues" className="-mx-4 flex gap-1 overflow-x-auto border-b border-border px-4">
        {VIEWS.map((v) => (
          <Link
            key={v.id}
            href={v.id === "apercu" ? base : `${base}?vue=${v.id}`}
            aria-current={view === v.id ? "page" : undefined}
            className={cn(
              "-mb-px shrink-0 border-b-2 px-3 py-2 text-sm",
              view === v.id ? "border-info text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {v.label}
          </Link>
        ))}
      </ScrollRow>

      {view === "apercu" && <Overview t={t} now={now} />}
      {view === "matchs" && <Matches t={t} now={now} />}
      {view === "parties" && <Games t={t} />}
      {view === "stats" && <Stats t={t} />}

      <p className="text-xs text-muted-foreground">
        D&apos;après{" "}
        <a className="underline underline-offset-2" href={t.url}>
          la page Liquipedia du tournoi
        </a>
        .
      </p>
      <PageSources
        summary={
          <>
            <a className="underline underline-offset-2" href={t.url}>
              Liquipedia
            </a>
            ,{" "}
            <a className="underline underline-offset-2" href="https://creativecommons.org/licenses/by-sa/3.0/">
              CC BY-SA
            </a>
          </>
        }
      >
        Tournoi : page Liquipedia « {t.page.replace(/_/g, " ")} », mise à jour toutes les quinze minutes pendant le tournoi. Bans et choix des
        civilisations : drafts publics d&apos;aoe2cm.net, lus une seule fois par match.
      </PageSources>
    </article>
  );
}

export default function TournamentPageRoute({ params, searchParams }: PageProps<"/[locale]/aoe4/esport/tournois/[...page]">) {
  return (
    <Suspense fallback={<p className="animate-pulse text-muted-foreground">Chargement du tournoi…</p>}>
      <Tournament params={params as Promise<Params>} searchParams={searchParams as Promise<Search>} />
    </Suspense>
  );
}
