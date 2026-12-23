import { ResultMark } from "@/components/common/result-mark";
import { Link } from "@/i18n/navigation";
import { intlLocale, type Lang } from "@/i18n/format";
import { civLabel, formatTime } from "@/games/aoe4/aoe4world/labels";
import { gameMap } from "@/games/aoe4/maps/all-maps";
import { cn } from "@/lib/utils";
import type { CustomGame, CustomPlayer } from "@/games/aoe4/relic/custom-games";

const mapLabel = (g: CustomGame, lang: Lang) => {
  const m = gameMap(g.map);
  return m ? (lang === "en" ? m.en : m.fr) : g.mapName;
};

function Side({ players, lang }: { players: CustomPlayer[]; lang: Lang }) {
  return (
    <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
      {players.map((p) => (
        <span key={p.profileId} className="flex min-w-0 items-center gap-1.5">
          {p.civ && <img src={`/aoe4/flags/${p.civ}.png`} alt={civLabel(p.civ, lang)} title={civLabel(p.civ, lang)} width={36} height={20} className="h-4 w-auto shrink-0" />}
          <Link href={`/aoe4/joueurs/${p.profileId}`} className="truncate hover:text-brand-text hover:underline">
            {p.name}
          </Link>
        </span>
      ))}
    </span>
  );
}

/** One custom game seen from `id`: result, own side, the other side, map, length and date. No link: no analysis exists for these. */
export function CustomGameRow({ game, id, lang, vs }: { game: CustomGame; id: number; lang: Lang; vs: string }) {
  const me = game.players.find((p) => p.profileId === id);
  const mine = game.players.filter((p) => p.team === me?.team);
  const others = game.players.filter((p) => p.team !== me?.team);
  return (
    <li data-motion="1" className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5 text-sm">
      <ResultMark result={me ? (me.won ? "win" : "loss") : null} />
      <Side players={mine} lang={lang} />
      <span className="text-xs text-muted-foreground">{vs}</span>
      <Side players={others} lang={lang} />
      <span className="ml-auto text-xs text-muted-foreground tabular-nums">
        {mapLabel(game, lang)} · {formatTime(game.duration, lang)} ·{" "}
        {new Date(game.startedAt * 1000).toLocaleDateString(intlLocale(lang), { day: "2-digit", month: "2-digit", timeZone: "Europe/Paris" })}
      </span>
    </li>
  );
}

/**
 * A custom game inside a games history, at its date (Martin 23/12): the same shape as the other rows, with a
 * "Personnalisée" tag in place of the mode, and neither 1DIFF grade nor Elo. Nothing here feeds ranked figures, tiers or
 * progress, and there is no analysis to open.
 */
export function CustomGameLine({ game, id, lang, labels }: { game: CustomGame; id: number; lang: Lang; labels: { tag: string; vs: string; win: string; loss: string; winShort: string; lossShort: string } }) {
  const me = game.players.find((p) => p.profileId === id);
  const mine = game.players.filter((p) => p.team === me?.team);
  const others = game.players.filter((p) => p.team !== me?.team);
  const size = Math.max(mine.length, others.length);
  const date = new Date(game.startedAt * 1000);
  return (
    <div data-motion="1" className={cn("flex flex-wrap items-center gap-x-3 gap-y-2 border-l-4 px-3 py-2 text-sm", me?.won ? "border-success bg-success/10" : me ? "border-danger bg-danger/10" : "border-border bg-card")}>
      <span
        aria-label={me ? (me.won ? labels.win : labels.loss) : undefined}
        className={cn("flex size-10 shrink-0 items-center justify-center font-pixel text-base text-background", me?.won ? "bg-success" : me ? "bg-danger" : "border border-border text-muted-foreground")}
      >
        {me ? (me.won ? labels.winShort : labels.lossShort) : "–"}
      </span>
      <span className="min-w-0 flex-1 basis-56 space-y-1">
        <span className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
          <span className="shrink-0 rounded bg-muted px-1.5 py-px font-mono text-xs font-bold text-foreground">{size}v{size}</span>
          <span className="shrink-0 rounded bg-brand/15 px-1.5 py-px font-medium text-brand-text">{labels.tag}</span>
          <span className="truncate">· {mapLabel(game, lang)}</span>
        </span>
        <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
          <Side players={mine} lang={lang} />
          <span className="text-xs text-muted-foreground">{labels.vs}</span>
          <Side players={others} lang={lang} />
        </span>
      </span>
      {/* One line under the players on a phone, two lines on the right on a wide screen. */}
      <span className="w-full pl-[3.25rem] text-xs text-muted-foreground tabular-nums sm:ml-auto sm:w-auto sm:pl-0 sm:text-right">
        <span className="sm:block">{date.toLocaleDateString(intlLocale(lang), { weekday: "short", day: "numeric", month: "short", timeZone: "Europe/Paris" })}</span>
        <span className="sm:hidden"> · </span>
        <span className="sm:block">{date.toLocaleTimeString(intlLocale(lang), { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" })} · {formatTime(game.duration, lang)}</span>
      </span>
    </div>
  );
}
