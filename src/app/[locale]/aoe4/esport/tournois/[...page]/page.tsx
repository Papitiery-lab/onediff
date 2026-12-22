import { pick } from "@/i18n/format";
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
import { getTranslations, getLocale } from "next-intl/server";
import { VoteSlot } from "@/esport/components/vote-slot";
import { PredictionBlock } from "@/esport/components/prediction-block";
import { civDraft, civDrafts } from "@/esport/aoe2cm/client";
import type { Draft } from "@/esport/aoe2cm/draft";
import { AOE2CM, draftStats } from "@/esport/aoe2cm/draft";
import { aoe4Tournament } from "@/esport/liquipedia/client";
import { LP_CIVS, type Match, type TournamentPage } from "@/esport/liquipedia/tournament";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import { cn } from "@/lib/utils";
import { useTranslations, useLocale } from "next-intl";
import type { Lang } from "@/i18n/format";
import { intlLocale } from "@/i18n/format";

type Params = { page: string[] };
type Search = { vue?: string; match?: string; tri?: string };

const VIEWS = [
  { id: "apercu", label: "Aperçu", en: "Overview" },
  { id: "matchs", label: "Matchs", en: "Matches" },
  { id: "parties", label: "Parties", en: "Games" },
  { id: "stats", label: "Statistiques", en: "Stats" },
] as const;
type View = (typeof VIEWS)[number]["id"];

const pageOf = (segments: string[]) => segments.map(decodeURIComponent).join("/");

export async function generateMetadata({ params }: { params: Promise<Params> }) {
  const page = pageOf((await params).page);
  return { title: `${page.split("/")[0].replace(/_/g, " ")} · Esports` };
}

const allMatches = (t: TournamentPage) => t.stages.flatMap((s) => s.groups.flatMap((g) => g.matches));

/** The most recent played matches, newest first (Martin, 07/12: the latest result at the very top). */
const lastPlayed = (t: TournamentPage, n: number) =>
  allMatches(t)
    .filter((m) => m.winner && m.opponents[0] && m.opponents[1])
    .sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""))
    .slice(0, n);

const TYPES = (lang: string): Record<string, string> => ({ Online: pick(lang, "En ligne", "Online"), Offline: pick(lang, "Sur place (LAN)", "On site (LAN)"), Hybrid: pick(lang, "Hybride", "Hybrid") });
const LOCATIONS = (lang: string): Record<string, string> => ({ World: pick(lang, "Monde", "World"), Europe: "Europe", "North America": pick(lang, "Amérique du Nord", "North America"), Asia: pick(lang, "Asie", "Asia"), China: pick(lang, "Chine", "China") });

function Section({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("min-w-0 space-y-2", className)}>
      <h2 className="text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function Overview({ t, now }: { t: TournamentPage; now: number }) {
  const lang = useLocale() as Lang;
  const tx = useTranslations("Aoe4Tournament");
  const matches = allMatches(t);
  const upcoming = matches
    .filter((m) => !m.winner && m.opponents[0] && m.opponents[1] && m.date && Date.parse(m.date) + 5 * 3600 * 1000 > now)
    .sort((a, b) => (a.date ?? "").localeCompare(b.date ?? ""))
    .slice(0, 6);
  const info: [string, React.ReactNode][] = (
    [
      [pick(lang, "Organisateur", "Organizer"), t.organizer],
      ["Format", t.format],
      ["Type", t.type && (TYPES(lang)[t.type] ?? t.type)],
      [pick(lang, "Lieu", "Location"), t.location && (LOCATIONS(lang)[t.location] ?? t.location)],
      ["Dates", dateRange(t.start, t.end, lang)],
      [pick(lang, "Version du jeu", "Game version"), t.version],
      [pick(lang, "Cagnotte", "Prize pool"), usd(t.prizeUsd, lang)],
      [pick(lang, "Joueurs", "Players"), t.participants.length || null],
    ] as [string, React.ReactNode][]
  ).filter(([, v]) => v);

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <div className="min-w-0 space-y-8">
        {lastPlayed(t, 3).length > 0 && (
          <Section title={tx("latestMatchesPlayed")}>
            <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {lastPlayed(t, 3).map((m) => (
                <li key={m.key}>
                  <MatchCard m={m} now={now} label={roundLabel(m.label, lang)} href={matchHrefOf(t)(m)} vote={<VoteSlot game="aoe4" tournament={t.page} match={m} now={now} />} />
                </li>
              ))}
            </ul>
          </Section>
        )}
        {upcoming.length === 0 && !matches.some((m) => m.winner) && !(t.end && Date.parse(t.end) + 86400000 < now) && (
          <p className="rounded-lg border border-info/40 bg-info/10 p-3 text-sm">
            {pick(
              lang,
              "Pronostics pas encore ouverts : les matchs de ce tournoi sont encore « à déterminer ». Le vote s'ouvre match par match dès que l'horaire et les deux joueurs sont publiés sur Liquipedia, et il reste ouvert jusqu'au début du match.",
              "Predictions are not open yet: this tournament's matches are still \"to be determined\". Voting opens match by match as soon as the time and both players are published on Liquipedia, and stays open until the match starts.",
            )}
          </p>
        )}
        {upcoming.length > 0 && (
          <Section title={tx("upcomingMatches")}>
            <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {upcoming.map((m, i) => (
                <li key={m.key}>
                  <MatchCard m={m} now={now} label={roundLabel(m.label, lang)} href={matchHrefOf(t)(m)} featured={i === 0} vote={<VoteSlot game="aoe4" tournament={t.page} match={m} now={now} />} />
                </li>
              ))}
            </ul>
          </Section>
        )}

        {t.participants.length > 0 && (
          <Section title={`${pick(lang, "Participants", "Participants")} (${t.participants.length})`}>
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
          <Section title={tx("prizePool")}>
            <Card size="sm">
              <CardContent className="divide-y divide-border">
                {t.prizes.map((p) => (
                  <div key={p.from} className="flex items-center gap-4 py-2 text-sm">
                    <span className={cn("w-24 shrink-0 font-pixel text-xs whitespace-nowrap", p.from === 1 && "text-mustard-text")}>{place(p.from, p.to, lang)}</span>
                    <span className="min-w-0 flex-1 truncate">
                      {p.opponents.length ? (
                        p.opponents.map((o, i) => (
                          <span key={o}>
                            {i > 0 && ", "}
                            <PlayerName name={o} />
                          </span>
                        ))
                      ) : (
                        <span className="text-muted-foreground">{tx("toPlay")}</span>
                      )}
                    </span>
                    <span className="shrink-0 tabular-nums">{usd(p.usd, lang)}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </Section>
        )}
      </div>

      <aside className="space-y-8">
        <Section title={tx("info")}>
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
          <Section title={tx("maps")}>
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
          <Section title={tx("broadcast")}>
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
          <Section title={tx("links")}>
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

/** Address of one match's detail: same tournament page, ?match=<key>. */
const matchHrefOf = (t: TournamentPage) => (m: Match) => `${tournamentHref(t.page)}?match=${encodeURIComponent(m.key)}`;

function Matches({ t, now }: { t: TournamentPage; now: number }) {
  const lang = useLocale() as Lang;
  const tx = useTranslations("Aoe4Tournament");
  const href = matchHrefOf(t);
  if (!t.stages.length) return <p className="text-muted-foreground">{tx("matchesHaveNotBeenAnnounced")}</p>;
  return (
    <div className="space-y-10">
      {lastPlayed(t, 4).length > 0 && (
        <Section title={tx("latestMatchesPlayed")}>
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {lastPlayed(t, 4).map((m) => (
              <li key={m.key}>
                <MatchCard m={m} now={now} label={roundLabel(m.label, lang)} href={href(m)} vote={<VoteSlot game="aoe4" tournament={t.page} match={m} now={now} />} />
              </li>
            ))}
          </ul>
        </Section>
      )}
      {/* Finals first, the group stage last (Martin, 07/12). */}
      {[...t.stages].reverse().map((s) => {
        const small = s.groups.length > 1 && s.groups.every((g) => g.matches.length <= 8);
        return (
          <Section key={s.title} title={stageLabel(s.title, lang)}>
            {small ? (
              <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
                {s.groups.map((g, i) => (
                  <GroupCard key={i} group={g} now={now} title={g.title && stageLabel(g.title, lang)} matchHref={href} />
                ))}
              </div>
            ) : (
              s.groups.map((g, i) => (
                <div key={i} className="space-y-2">
                  {g.title && s.groups.length > 1 && <h3 className="font-semibold">{stageLabel(g.title, lang)}</h3>}
                  <Bracket group={g} now={now} matchHref={href} />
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
  else {
    for (const x of m.streams) links.push({ label: x.platform === "twitch" ? "Twitch" : "YouTube", url: streamUrl(x) });
    if (!m.streams.some((x) => x.platform === "youtube"))
      links.push({ label: "YouTube", url: `https://www.youtube.com/results?search_query=${encodeURIComponent(`${m.opponents.filter(Boolean).join(" vs ")} Age of Empires IV`)}` });
  }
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
  const lang = (await getLocale()) as Lang;
  const tx = await getTranslations("Aoe4Tournament");
  const tr = await getTranslations("EsportPro");
  const href = matchHrefOf(t);
  const ms = allMatches(t)
    .filter((m) => m.games.some((g) => g.winner))
    .sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""));
  if (!ms.length) return <p className="text-muted-foreground">{tx("noGamePlayedYet")}</p>;
  const days = new Map<string, Match[]>();
  for (const m of ms) days.set(dayKey(m.date), [...(days.get(dayKey(m.date)) ?? []), m]);
  return (
    <div className="space-y-8">
      {[...days].map(([day, list]) => (
        <Section key={day} title={day ? new Date(`${day}T12:00:00Z`).toLocaleDateString(intlLocale(lang), { weekday: "long", day: "numeric", month: "long" }) : pick(lang, "Sans date", "No date")}>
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
                      <span className="ml-auto text-xs text-muted-foreground">{[roundLabel(m.label, lang), matchDate(m.date, lang)?.split(", ")[1]].filter(Boolean).join(" · ")}</span>
                    </p>
                    <ol className="divide-y divide-foreground/10 text-sm">
                      {m.games
                        .filter((g) => g.winner)
                        .map((g, i) => (
                          <li key={i} className="grid grid-cols-[1.5rem_minmax(0,1fr)_auto_auto_auto] items-center gap-2 py-1.5">
                            <span className="text-xs text-muted-foreground tabular-nums">{i + 1}</span>
                            <span className="flex min-w-0 items-center gap-1.5">
                              <span className="truncate">{g.map ?? pick(lang, "Carte inconnue", "Unknown map")}</span>
                              {vodUrl(g.vod) && (
                                <a href={vodUrl(g.vod)!} className="shrink-0 text-xs text-brand-text hover:underline" aria-label={tr("replayGame", { n: i + 1 })}>
                                  ▶
                                </a>
                              )}
                            </span>
                            <span className={cn("flex items-center gap-1", g.winner !== 1 && "opacity-40")}>
                              <LpCivFlag code={g.civs[0]} />
                            </span>
                            <span className="text-xs text-muted-foreground">{tx("vs")}</span>
                            <span className={cn("flex items-center gap-1", g.winner !== 2 && "opacity-40")}>
                              <LpCivFlag code={g.civs[1]} />
                            </span>
                          </li>
                        ))}
                    </ol>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <MatchLinks m={m} />
                      <Link href={href(m)} className="text-xs text-brand-text hover:underline">
                        {tr("matchDetail")} →
                      </Link>
                    </div>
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

/** Flags of a list of civilizations (aoe4world slugs), with their names for screen readers and on hover. */
function CivList({ slugs, tone }: { slugs: string[]; tone?: "ban" }) {
  const lang = useLocale() as Lang;
  if (!slugs.length) return <span className="text-xs text-muted-foreground">–</span>;
  const code = (slug: string) => Object.keys(LP_CIVS).find((k) => LP_CIVS[k] === slug) ?? null;
  return (
    <ul className="flex flex-wrap gap-1.5">
      {slugs.map((c) => (
        <li key={c} className={cn("inline-flex items-center gap-1.5 rounded-md border px-1.5 py-0.5 text-xs", tone === "ban" ? "border-danger/40 text-muted-foreground line-through decoration-danger/70" : "border-foreground/20")}>
          <LpCivFlag code={code(c)} className={cn("h-3", tone === "ban" && "opacity-50 grayscale")} />
          {civLabel(c, lang)}
        </li>
      ))}
    </ul>
  );
}

/** One match: each game with its map and both civilizations, then the drafts (bans and picks) from aoe2cm. */
async function MatchDetail({ t, m, now }: { t: TournamentPage; m: Match; now: number }) {
  const lang = (await getLocale()) as Lang;
  const tx = await getTranslations("Aoe4Tournament");
  const tr = await getTranslations("EsportPro");
  const results = await Promise.all(m.civDrafts.map((id) => civDraft(id)));
  const drafts = results.filter((d): d is Draft => d !== null && d !== "gone");
  const unreachable = results.filter((d) => d === null).length;
  const games = m.games.filter((g) => g.winner || g.map || g.civs[0] || g.civs[1]);
  const name = (i: 0 | 1) => m.opponents[i] ?? "?";
  return (
    <div className="space-y-8">
      <Link href={`${tournamentHref(t.page)}?vue=matchs`} className="text-sm text-muted-foreground hover:text-foreground">
        ← {tr("allMatches")}
      </Link>
      <header className="space-y-1">
        <p className="text-xs text-muted-foreground">{[roundLabel(m.label, lang), matchDate(m.date, lang), m.bestOf ? `BO${m.bestOf}` : null].filter(Boolean).join(" · ")}</p>
        <h2 className="flex flex-wrap items-baseline gap-x-3 text-2xl font-semibold">
          <PlayerName name={m.opponents[0]} className={cn(m.winner === 2 && "text-muted-foreground")} />
          <span className="tabular-nums">
            {m.score[0] ?? "–"} – {m.score[1] ?? "–"}
          </span>
          <PlayerName name={m.opponents[1]} className={cn(m.winner === 1 && "text-muted-foreground")} />
        </h2>
        <MatchLinks m={m} />
      </header>

      <PredictionBlock tournament={t.page} m={m} now={now} />

      <Section title={tr("gamesTitle")}>
        {games.length === 0 ? (
          <p className="text-sm text-muted-foreground">{tr("noGamesYet")}</p>
        ) : (
          <Card size="sm">
            <CardContent className="divide-y divide-border">
              {games.map((g, i) => (
                <div key={i} className="grid grid-cols-[2rem_minmax(0,1fr)] items-center gap-3 py-3 text-sm sm:grid-cols-[2rem_10rem_minmax(0,1fr)]">
                  <span className="font-pixel text-xs text-muted-foreground tabular-nums">{i + 1}</span>
                  <span className="flex min-w-0 items-center gap-1.5">
                    <span className="truncate font-medium">{g.map ?? pick(lang, "Carte inconnue", "Unknown map")}</span>
                    {vodUrl(g.vod) && (
                      <a href={vodUrl(g.vod)!} className="shrink-0 text-xs text-brand-text hover:underline" aria-label={tr("replayGame", { n: i + 1 })}>
                        ▶
                      </a>
                    )}
                  </span>
                  <div className="col-span-2 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 sm:col-span-1">
                    {([0, 1] as const).map((side) => {
                      const slug = g.civs[side] ? LP_CIVS[g.civs[side]!] : undefined;
                      const won = g.winner === side + 1;
                      const cell = (
                        <span key={side} className={cn("flex min-w-0 items-center gap-2", side === 0 && "justify-end text-right", g.winner && !won && "opacity-50")}>
                          {side === 1 && <LpCivFlag code={g.civs[side]} />}
                          <span className="min-w-0">
                            <span className={cn("block truncate", won && "font-semibold")}>{slug ? civLabel(slug, lang) : "?"}</span>
                            <span className="block truncate text-xs text-muted-foreground">
                              {name(side)}
                              {won && <span className="ml-1 text-success">· {tr("won")}</span>}
                            </span>
                          </span>
                          {side === 0 && <LpCivFlag code={g.civs[side]} />}
                        </span>
                      );
                      return side === 0 ? (
                        cell
                      ) : (
                        <span key="pair" className="contents">
                          <span className="text-xs text-muted-foreground">{tx("vs2")}</span>
                          {cell}
                        </span>
                      );
                    })}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        )}
      </Section>

      <Section title={tr("draftTitle")}>
        {m.civDrafts.length === 0 ? (
          <p className="text-sm text-muted-foreground">{tr("noMatchDraft")}</p>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {drafts.map((d, i) => (
              <Card key={d.id} size="sm">
                <CardContent className="space-y-3">
                  <p className="flex items-center justify-between text-sm font-medium">
                    {drafts.length > 1 ? `${tr("draftLink")} ${i + 1}` : tr("draftLink")}
                    <a href={d.url} className="inline-flex items-center gap-1 text-xs font-normal text-brand-text hover:underline">
                      aoe2cm.net
                      <ExternalLink className="size-3" aria-hidden />
                    </a>
                  </p>
                  {([0, 1] as const).map((side) => (
                    <div key={side} className="space-y-1.5">
                      <p className="text-xs font-medium">{d.players[side] || name(side)}</p>
                      <div className="grid grid-cols-[4.5rem_minmax(0,1fr)] items-start gap-2">
                        <span className="pt-0.5 text-xs text-muted-foreground">{tr("bans")}</span>
                        <CivList slugs={d.bans[side]} tone="ban" />
                        <span className="pt-0.5 text-xs text-muted-foreground">{tr("picks")}</span>
                        <CivList slugs={d.picks[side]} />
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
        {unreachable > 0 && <p className="text-xs text-muted-foreground">{tr("draftsMissing", { count: unreachable })}</p>}
        {drafts.length > 0 && <p className="text-xs text-muted-foreground">{tr("bansHelp")}</p>}
      </Section>
    </div>
  );
}

const SORTS = ["played", "wins", "picked", "banned"] as const;
type Sort = (typeof SORTS)[number];

async function Stats({ t, sort, base }: { t: TournamentPage; sort: Sort; base: string }) {
  const lang = (await getLocale()) as Lang;
  const tx = await getTranslations("Aoe4Tournament");
  const tr = await getTranslations("EsportPro");
  const played = allMatches(t).filter((m) => m.games.some((g) => g.winner));
  const games = played.flatMap((m) => m.games.filter((g) => g.winner));
  if (!games.length) return <p className="text-muted-foreground">{tx("statsArriveWithTheFirst")}</p>;
  const { drafts, missing, skipped } = await civDrafts(played.flatMap((m) => m.civDrafts));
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
  const key = (slug: string, s: { picks: number; wins: number }): number[] => {
    const d = drafted.get(slug);
    const by = { played: s.picks, wins: s.wins, picked: d?.picked ?? 0, banned: d?.banned ?? 0 }[sort];
    return [by, s.picks, d?.banned ?? 0];
  };
  const civRows = [...civs].sort((a, b) => {
    const ka = key(a[0], a[1]);
    const kb = key(b[0], b[1]);
    return kb[0] - ka[0] || kb[1] - ka[1] || kb[2] - ka[2];
  });
  const sortHead = (id: Sort, label: string, help?: string) => (
    <Link
      href={id === "played" ? `${base}?vue=stats` : `${base}?vue=stats&tri=${id}`}
      scroll={false}
      title={help}
      aria-label={tr("sortBy", { column: label })}
      className={cn("inline-flex items-center gap-0.5 hover:text-foreground", sort === id && "font-medium text-foreground")}
    >
      {label}
      {sort === id && <span aria-hidden>↓</span>}
    </Link>
  );
  const maxPicks = Math.max(1, ...civRows.map(([, s]) => s.picks));
  const mostBanned = [...drafted].filter(([, d]) => d.banned > 0).sort((a, b) => b[1].banned - a[1].banned).slice(0, 5);
  const mapRows = [...maps].sort((a, b) => b[1] - a[1]);
  const code = (slug: string) => Object.keys(LP_CIVS).find((k) => LP_CIVS[k] === slug) ?? null;
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <Section title={`${pick(lang, "Civilisations", "Civilizations")} (${games.length} ${pick(lang, "parties", "games")})`}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[30rem] text-sm">
            <thead className="text-left text-xs text-muted-foreground">
              <tr>
                <th className="py-1 font-normal">{tx("civilization")}</th>
                <th className="w-1/4 py-1 font-normal">{sortHead("played", tr("played"))}</th>
                <th className="py-1 text-right font-normal">{sortHead("wins", tr("winRate"))}</th>
                {hasDrafts && (
                  <>
                    <th className="py-1 text-right font-normal">{sortHead("picked", tr("picked"), tr("pickedHelp"))}</th>
                    <th className="py-1 text-right font-normal">{sortHead("banned", tr("banned"), tr("bannedHelp"))}</th>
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
                        {civLabel(slug, lang)}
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
              . {tr("pickedHelp")} {tr("bannedHelp")} {missing > 0 && tr("draftsMissing", { count: missing })} {skipped > 0 && tr("draftsSkipped", { count: skipped })}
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
                  <span className="min-w-0 flex-1 truncate">{civLabel(slug, lang)}</span>
                  <span className="tabular-nums text-muted-foreground">
                    {d.banned}/{drafts.length}
                  </span>
                </li>
              ))}
            </ul>
          </Section>
        )}
        <Section title={tx("mapsPlayed")}>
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
  const lang = (await getLocale()) as Lang;
  const tx = await getTranslations("Aoe4Tournament");
  const [{ page: segments }, sp] = await Promise.all([params, searchParams]);
  const page = pageOf(segments);
  const t = await aoe4Tournament(page);
  if (t === "missing") notFound();
  if (!t)
    return (
      <p className="text-muted-foreground">
        {tx("liquipediaIsnTAnsweringRight")}{" "}
        <a className="underline underline-offset-2" href={`https://liquipedia.net/ageofempires/${page}`}>
          {tx("theTournamentPageOnLiquipedia")}</a>
        .
      </p>
    );
  const match = sp.match ? (allMatches(t).find((m) => m.key === sp.match) ?? null) : null;
  // A match detail belongs to the Matches tab.
  const view: View = match ? "matchs" : VIEWS.some((v) => v.id === sp.vue) ? (sp.vue as View) : "apercu";
  await io();
  const now = requestTime();
  const live = allMatches(t).some((m) => isLive(m, now));
  const base = tournamentHref(t.page);

  return (
    <article className="space-y-6">
      <header className="space-y-3">
        <Link href="/aoe4/esport" className="text-sm text-muted-foreground hover:text-foreground">
          {tx("esports")}</Link>
        <div className="flex flex-wrap items-center gap-3">
          {t.tier && <span className="rounded-md border border-mustard bg-mustard/15 px-2 py-1 font-pixel text-xs">{tx("tier")}{" "}{t.tier.replace("-Tier", "")}</span>}
          <h1 className="h1-sm">{t.name}</h1>
          {live && <LiveBadge />}
        </div>
        <p className="text-sm text-muted-foreground">
          {[dateRange(t.start, t.end, lang), usd(t.prizeUsd, lang), t.organizer && `${pick(lang, "par", "by")} ${t.organizer}`].filter(Boolean).join(" · ")}
        </p>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-mustard/40 bg-mustard/10 px-3 py-2 text-sm">
          <span>
            <strong>{tx("predictions")}</strong> {tx("pickTheWinnerRightUnder")}</span>
          <Link href="/pronostics?jeu=aoe4" className="font-medium text-brand-text hover:underline">
            {tx("seeTheLeaderboard")}</Link>
        </p>
        {t.tabs.length > 1 && (
          <nav aria-label={tx("tournamentStages")} className="flex flex-wrap gap-1.5">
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
                {stageLabel(x.name, lang)}
              </Link>
            ))}
          </nav>
        )}
      </header>

      <ScrollRow aria-label={tx("views")} className="-mx-4 flex gap-1 overflow-x-auto border-b border-border px-4">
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
            {pick(lang, v.label, v.en)}
          </Link>
        ))}
      </ScrollRow>

      {match ? (
        <MatchDetail t={t} m={match} now={now} />
      ) : (
        <>
          {view === "apercu" && <Overview t={t} now={now} />}
          {view === "matchs" && <Matches t={t} now={now} />}
          {view === "parties" && <Games t={t} />}
          {view === "stats" && <Stats t={t} sort={SORTS.find((x) => x === sp.tri) ?? "played"} base={base} />}
        </>
      )}

      <p className="text-xs text-muted-foreground">
        {tx("basedOn")}{" "}
        <a className="underline underline-offset-2" href={t.url}>
          {tx("theTournamentSLiquipediaPage")}</a>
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
        {tx("tournamentLiquipediaPage")}{" "}{t.page.replace(/_/g, " ")} {tx("refreshedEveryFifteenMinutesDuring")}</PageSources>
    </article>
  );
}

export default function TournamentPageRoute({ params, searchParams }: PageProps<"/[locale]/aoe4/esport/tournois/[...page]">) {
  const t = useTranslations("Aoe4Tournament");
  return (
    <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("loadingTheTournament")}</p>}>
      <Tournament params={params as Promise<Params>} searchParams={searchParams as Promise<Search>} />
    </Suspense>
  );
}
