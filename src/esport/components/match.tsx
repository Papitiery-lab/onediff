import { Link } from "@/i18n/navigation";
import { LP_CIVS, type Match } from "@/esport/liquipedia/tournament";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import { flagSrc } from "@/games/aoe4/components/civ-flag";
import { cn } from "@/lib/utils";
import { isLive, matchDate, playerHref } from "./format";

/** A civilization flag from a Liquipedia code ("mal"); the name is in alt and title. */
export function LpCivFlag({ code, className }: { code: string | null; className?: string }) {
  const slug = code ? LP_CIVS[code] : undefined;
  if (!slug) return <span className={cn("inline-block h-4 w-[30px] shrink-0 border border-dashed border-border", className)} aria-hidden />;
  const label = civLabel(slug);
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
  if (!name) return <span className={cn("italic text-muted-foreground", className)}>À déterminer</span>;
  return (
    <Link href={playerHref(name)} className={cn("truncate hover:text-brand-text hover:underline", className)}>
      {name}
    </Link>
  );
}

export function LiveBadge() {
  return (
    <span className="inline-flex items-center gap-1 border border-destructive/60 bg-destructive/10 px-1.5 py-0.5 font-pixel text-[10px] leading-none text-destructive uppercase">
      <span className="size-1.5 animate-pulse rounded-full bg-destructive" aria-hidden />
      En direct
    </span>
  );
}

/** One match: date and format on top, then both players with their score. The winner is in bold. */
export function MatchCard({
  m,
  now,
  label,
  className,
  href,
}: {
  m: Match;
  now: number;
  label?: string | null;
  className?: string;
  /** Link to the match detail (maps, civilizations, draft), shown once a game has a civ or a result. */
  href?: string;
}) {
  const detailed = Boolean(href) && m.games.some((g) => g.winner || g.civs[0] || g.civs[1]);
  const live = isLive(m, now);
  const stream = m.streams[0];
  return (
    <div className={cn("w-full min-w-0 overflow-hidden rounded-lg border bg-card text-sm", live ? "border-destructive/60" : "border-foreground/20", className)}>
      <div className="flex items-center gap-2 border-b border-foreground/10 px-2 py-1 text-[11px] text-muted-foreground">
        {live ? <LiveBadge /> : <span className="truncate">{[label, matchDate(m.date)].filter(Boolean).join(" · ")}</span>}
        <span className="ml-auto shrink-0 tabular-nums">{m.bestOf ? `BO${m.bestOf}` : ""}</span>
      </div>
      {[0, 1].map((i) => {
        const won = m.winner === i + 1;
        const lost = m.winner !== 0 && !won;
        return (
          <div key={i} className={cn("flex items-center gap-2 px-2 py-1", lost && "text-muted-foreground")}>
            <PlayerName name={m.opponents[i]} className={cn("min-w-0 flex-1", won && "font-semibold")} />
            <span className={cn("w-4 shrink-0 text-right tabular-nums", won && "font-semibold text-brand-text")}>{m.score[i] ?? ""}</span>
          </div>
        );
      })}
      {live && stream && (
        <a
          href={streamUrl(stream)}
          className="block border-t border-foreground/10 px-2 py-1 text-[11px] text-brand-text hover:underline"
        >
          Regarder sur {stream.platform === "twitch" ? "Twitch" : "YouTube"}
        </a>
      )}
      {detailed && (
        <Link href={href!} className="flex items-center gap-1 border-t border-foreground/10 px-2 py-1 text-[11px] text-brand-text hover:underline">
          <span className="truncate">Parties et civilisations</span>
          <span className="ml-auto" aria-hidden>
            →
          </span>
        </Link>
      )}
    </div>
  );
}
