import { Play, Radio, Tv } from "lucide-react";
import type { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { matchDate } from "@/esport/components/format";
import type { Lang } from "@/i18n/format";
import { cn } from "@/lib/utils";
import { isLive, stageKey, type EsMatch, type EsTeam } from "./model";

export type T = Awaited<ReturnType<typeof getTranslations<"LolEsport">>>;
export type Teams = Record<string, EsTeam>;

/** Address of a tournament page in the site: the wiki page, spaces as underscores. */
export const tournamentHref = (page: string) =>
  `/lol/esport/tournois/${page
    .split("/")
    .map((s) => encodeURIComponent(s.replace(/ /g, "_")))
    .join("/")}`;

/** "Finals" → "Finale", "Round 3" → "Tour 3". */
export function stageLabel(stage: string, t: T): string {
  const k = stageKey(stage);
  switch (k.key) {
    case "raw":
      return k.text;
    case "round":
    case "week":
    case "day":
      return t(`stage.${k.key}`, { n: k.n });
    default:
      return t(`stage.${k.key}`);
  }
}

/** A team's logo, or its initials on a plain disc when the wiki has none. */
export function TeamLogo({ name, teams, size = 24, className }: { name: string | null; teams: Teams; size?: number; className?: string }) {
  const team = name ? teams[name] : undefined;
  if (team?.logo)
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={team.logo} alt="" width={size} height={size} loading="lazy" className={cn("shrink-0 object-contain", className)} style={{ width: size, height: size }} />
    );
  return (
    <span
      aria-hidden
      className={cn("inline-flex shrink-0 items-center justify-center rounded-full bg-muted font-pixel text-[9px] text-muted-foreground", className)}
      style={{ width: size, height: size }}
    >
      {(team?.short ?? name ?? "?").slice(0, 3).toUpperCase()}
    </span>
  );
}

export function TeamName({ name, teams, t, className }: { name: string | null; teams: Teams; t: T; className?: string }) {
  return (
    <span className={cn("flex min-w-0 items-center gap-2", className)}>
      <TeamLogo name={name} teams={teams} />
      {name ? <span className="truncate">{name}</span> : <span className="truncate italic text-muted-foreground">{t("tbd")}</span>}
    </span>
  );
}

export function LiveBadge({ t }: { t: T }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-danger/60 bg-danger/10 px-1.5 py-0.5 text-[10px] leading-none font-bold text-danger uppercase">
      <Radio className="size-3 animate-pulse" aria-hidden />
      {t("live")}
    </span>
  );
}

/** One match: both teams with logo and score. A blue bar marks the winner, a red one the loser. */
export function MatchRow({
  m,
  teams,
  t,
  lang,
  now,
  tournament,
}: {
  m: EsMatch;
  teams: Teams;
  t: T;
  lang: Lang;
  now: number;
  /** Name of the tournament, shown on lists that mix several. */
  tournament?: { name: string; href: string };
}) {
  const live = isLive(m, now);
  const when = matchDate(m.hasTime ? m.date : m.date.slice(0, 10), lang);
  return (
    <div className={cn("overflow-hidden rounded-xl border bg-card text-sm", live ? "border-danger/60" : "border-border")}>
      <div className="flex items-center gap-2 border-b border-border px-3 py-1.5 text-[11px] text-muted-foreground">
        {live ? <LiveBadge t={t} /> : <span className="truncate">{[stageLabel(m.stage, t), when].filter(Boolean).join(" · ")}</span>}
        {live && <span className="truncate">{stageLabel(m.stage, t)}</span>}
        <span className="ml-auto shrink-0 tabular-nums">{m.bestOf ? t("bo", { n: m.bestOf }) : ""}</span>
      </div>
      {[0, 1].map((i) => {
        const won = m.winner === i + 1;
        const lost = m.winner !== 0 && !won;
        return (
          <div
            key={i}
            className={cn("flex items-center gap-2 border-l-4 px-3 py-1.5", won ? "border-info bg-info/5" : lost ? "border-danger/70 text-muted-foreground" : "border-transparent")}
          >
            <TeamName name={m.teams[i]} teams={teams} t={t} className={cn("flex-1", won && "font-semibold text-foreground")} />
            <span className={cn("w-5 shrink-0 text-right font-mono tabular-nums", won && "font-bold")}>{m.score[i] ?? ""}</span>
          </div>
        );
      })}
      {(tournament || m.replay || (m.stream && m.winner === 0)) && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-border px-3 py-1.5 text-[11px]">
          {tournament && (
            <Link href={tournament.href} className="min-w-0 flex-1 truncate text-muted-foreground hover:text-foreground hover:underline">
              {tournament.name}
            </Link>
          )}
          {m.winner === 0 && m.stream && (
            <a href={m.stream} className="inline-flex items-center gap-1 font-medium text-brand-text hover:underline">
              <Tv className="size-3" aria-hidden /> {t("watch")}
            </a>
          )}
          {m.replay && (
            <a href={m.replay} className="inline-flex items-center gap-1 font-medium text-brand-text hover:underline">
              <Play className="size-3" aria-hidden /> {t("highlights")}
            </a>
          )}
        </div>
      )}
    </div>
  );
}
