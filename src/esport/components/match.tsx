import type { ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import { LP_CIVS, type Match } from "@/esport/liquipedia/tournament";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import { flagSrc } from "@/games/aoe4/components/civ-flag";
import { votingState } from "@/core/predictions/scoring";
import { cn } from "@/lib/utils";
import { isLive, matchDate, playerHref } from "./format";
import { useTranslations, useLocale } from "next-intl";
import type { Lang } from "@/i18n/format";

/** A civilization flag from a Liquipedia code ("mal"); the name is in alt and title. */
export function LpCivFlag({ code, className }: { code: string | null; className?: string }) {
  const lang = useLocale() as Lang;
  const slug = code ? LP_CIVS[code] : undefined;
  if (!slug) return <span className={cn("inline-block h-4 w-[30px] shrink-0 border border-dashed border-border", className)} aria-hidden />;
  const label = civLabel(slug, lang);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={flagSrc(slug)} alt={label} title={label} width={104} height={56} loading="lazy" className={cn("inline-block h-4 w-auto shrink-0", className)} />
  );
}

export const streamUrl = (s: Match["streams"][number]) =>
  s.platform === "twitch" ? `https://www.twitch.tv/${s.channel}` : `https://www.youtube.com/@${s.channel.replace(/^@/, "")}`;

/** A Liquipedia VOD value, kept only when it is a web link. */
export const vodUrl = (v: string | null | undefined) => (v && /^https:\/\//.test(v) ? v : null);

export function PlayerName({ name, className }: { name: string | null; className?: string }) {
  const t = useTranslations("EsportMatch");
  if (!name) return <span className={cn("italic text-muted-foreground", className)}>{t("toBeDecided")}</span>;
  // A team of a 2v2, 3v3 or 4v4 is one name "A + B": each player keeps their own link.
  const members = name.split(" + ");
  if (members.length > 1)
    return (
      <span className={cn("flex min-w-0 flex-wrap items-baseline gap-x-1", className)}>
        {members.map((n, i) => (
          <span key={n} className="min-w-0">
            {i > 0 && <span className="mr-1 text-muted-foreground">+</span>}
            <Link href={playerHref(n)} className="hover:text-brand-text hover:underline">
              {n}
            </Link>
          </span>
        ))}
      </span>
    );
  return (
    <Link href={playerHref(name)} className={cn("truncate hover:text-brand-text hover:underline", className)}>
      {name}
    </Link>
  );
}

export function LiveBadge() {
  const t = useTranslations("EsportMatch");
  return (
    <span className="inline-flex items-center gap-1 border border-destructive/60 bg-destructive/10 px-1.5 py-0.5 font-pixel text-xs leading-none text-destructive uppercase">
      <span className="size-1.5 animate-pulse rounded-full bg-destructive" aria-hidden />
      {t("live")}</span>
  );
}

/** Where to watch: every stream Liquipedia lists, and always a YouTube link (a search when no channel is known). */
export function WatchLinks({ m, query }: { m: Match; query?: string }) {
  const tx = useTranslations("EsportMatch");
  const youtube = m.streams.find((x) => x.platform === "youtube");
  const search = `https://www.youtube.com/results?search_query=${encodeURIComponent(query ?? `${m.opponents.filter(Boolean).join(" vs ")} Age of Empires IV`)}`;
  const link = "inline-flex h-7 items-center rounded-md border border-border px-2 text-xs font-medium text-brand-text hover:border-brand hover:underline";
  return (
    <div className="flex flex-wrap gap-1.5 border-t border-foreground/10 px-2 py-1.5">
      {m.streams
        .filter((x) => x.platform === "twitch")
        .map((x) => (
          <a key={x.channel} href={streamUrl(x)} className={link}>
            {tx("watchOnTwitch")}</a>
        ))}
      {youtube ? (
        <a href={streamUrl(youtube)} className={link}>
          {tx("watchOnYoutube")}</a>
      ) : (
        <a href={search} className={link}>
          {tx("watchOnYoutube")}</a>
      )}
    </div>
  );
}

/** Liquipedia-style preview: the civilizations played in each game, on hover, focus or tap of the match. */
function CivPreview({ m }: { m: Match }) {
  const t = useTranslations("EsportMatch");
  const [a, b] = m.opponents;
  const games = m.games.filter((g) => g.civs[0] || g.civs[1]);
  if (games.length === 0) return null;
  return (
    <div
      role="tooltip"
      className="pointer-events-none invisible absolute top-full left-0 z-[var(--z-popover)] mt-1 w-80 max-w-[92vw] max-sm:hidden max-sm:group-focus-within/match:block max-sm:group-hover/match:block rounded-lg border border-foreground/20 bg-popover p-2 text-xs opacity-0 shadow-lg transition-opacity group-focus-within/match:visible group-focus-within/match:opacity-100 group-hover/match:visible group-hover/match:opacity-100"
    >
      <p className="mb-1 font-semibold text-muted-foreground">{t("civilizationsPlayed")}</p>
      <ul className="space-y-1.5">
        {games.map((g, i) => {
          const ring = (side: 1 | 2) => (g.winner === side ? "ring-2 ring-info" : g.winner ? "ring-2 ring-danger" : "");
          return (
            <li key={i} className="space-y-0.5">
              <div className="flex items-center gap-1.5">
                <span className="w-4 shrink-0 text-muted-foreground tabular-nums">{i + 1}</span>
                <span className="min-w-0 flex-1 truncate text-right">{a ?? "?"}</span>
                <LpCivFlag code={g.civs[0]} className={ring(1)} />
                <span className="text-muted-foreground">{t("vs")}</span>
                <LpCivFlag code={g.civs[1]} className={ring(2)} />
                <span className="min-w-0 flex-1 truncate">{b ?? "?"}</span>
              </div>
              {g.map && <p className="truncate pl-5 text-xs text-muted-foreground">{g.map}</p>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** One match: date and format on top, then both players with their score. The winner is in bold. */
export function MatchCard({
  m,
  now,
  label,
  className,
  href,
  featured = false,
  vote,
}: {
  m: Match;
  now: number;
  label?: string | null;
  className?: string;
  /** Link to the match detail (maps, civilizations, draft), shown once a game has a civ or a result. */
  href?: string;
  /** The next match at the top of a tournament: its "games and civilizations" and watch buttons show right away. */
  featured?: boolean;
  /** The vote strip of the match (buttons while it is open, the player's own vote afterwards). */
  vote?: ReactNode;
}) {
  const lang = useLocale() as Lang;
  const tx = useTranslations("EsportMatch");
  const hasGames = m.games.some((g) => g.winner || g.civs[0] || g.civs[1]);
  const detailed = Boolean(href) && (hasGames || featured);
  const live = isLive(m, now);
  const votable = Boolean(href) && votingState(m, now) === "open";
  return (
    <div className={cn("group/match relative w-full min-w-0 text-sm", className)} tabIndex={hasGames ? 0 : undefined}>
      <div className={cn("overflow-hidden rounded-lg border bg-card", live ? "border-destructive/60" : featured ? "border-brand/60 shadow-stack" : "border-foreground/20")}>
        <div className="flex items-center gap-2 border-b border-foreground/10 px-2 py-1 text-xs text-muted-foreground">
          {live ? <LiveBadge /> : <span className="truncate">{[label, matchDate(m.date, lang)].filter(Boolean).join(" · ")}</span>}
          <span className="ml-auto shrink-0 tabular-nums">{m.bestOf ? `BO${m.bestOf}` : ""}</span>
        </div>
        {[0, 1].map((i) => {
          const won = m.winner === i + 1;
          const lost = m.winner !== 0 && !won;
          return (
            <div key={i} className={cn("flex items-center gap-2 border-l-4 px-2 py-1", won ? "border-l-info" : lost ? "border-l-danger" : "border-l-transparent", lost && "text-muted-foreground")}>
              <PlayerName name={m.opponents[i]} className={cn("min-w-0 flex-1", won && "font-semibold")} />
              <span className={cn("w-4 shrink-0 text-right tabular-nums", won && "font-semibold text-brand-text")}>{m.score[i] ?? ""}</span>
            </div>
          );
        })}
        {(live || (featured && !m.winner)) && <WatchLinks m={m} />}
        {vote}
        {!vote && votable && !detailed && (
          <Link href={href!} className="flex items-center gap-1 border-t border-foreground/10 px-2 py-1 text-xs font-medium text-mustard-text hover:underline">
            <span className="truncate">{tx("voteOnThisMatch1coins")}</span>
            <span className="ml-auto" aria-hidden>
              →
            </span>
          </Link>
        )}
        {detailed && (
          <Link
            href={href!}
            className={cn(
              "flex items-center gap-1 border-t border-foreground/10 px-2 py-1 text-xs text-brand-text hover:underline",
              featured && "py-1.5 text-xs font-medium",
            )}
          >
            <span className="truncate">{tx("gamesAndCivilizations")}</span>
            <span className="ml-auto" aria-hidden>
              →
            </span>
          </Link>
        )}
      </div>
      <CivPreview m={m} />
    </div>
  );
}
