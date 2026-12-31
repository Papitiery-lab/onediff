/* eslint-disable @next/next/no-img-element -- small remote icons from data.aoe4world, no optimisation needed */
import { UserRound } from "lucide-react";
import type { Game, GamePlayer } from "@/games/aoe4/aoe4world/types";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import type { GameDigest } from "@/games/aoe4/analysis/game-digest";
import { unitIcon } from "@/games/aoe4/data/unit-icons";
import { cn } from "@/lib/utils";
import { useLocale, useTranslations } from "next-intl";
import type { Lang } from "@/i18n/format";
import { TitleTag } from "./stat-blocks";
import { flagSrc } from "./civ-flag";
import { EloPill, GameWhen, ScoreBox } from "./game-meta";
import { GameRowShell } from "./game-row-shell";
import { digestLabel, titleHelp } from "@/games/aoe4/analysis/digest-labels";

/** "3v3", "1v1"… and whether the game was ranked, from the aoe4world leaderboard or kind. */
export function modeParts(game: Pick<Game, "kind" | "leaderboard">): { size: string; ranked: boolean } {
  const src = `${game.leaderboard ?? ""} ${game.kind ?? ""}`;
  const m = src.match(/(\d)v(\d)/);
  const size = m ? `${m[1]}v${m[2]}` : /solo/.test(src) ? "1v1" : "";
  return { size, ranked: /\brm_|ranked/.test(src) };
}

/**
 * One game of the history: tinted by the result, then civilization, mode, account and the civs of
 * both teams, the three most produced units, the title earned, the opening, the rating change,
 * length and date. A tap unfolds the curves and a short table; the arrow opens the full analysis.
 */
export function GameRow({
  href,
  game,
  me,
  digest,
  icons,
  account,
  accountName,
}: {
  href: string;
  game: Game;
  me: GamePlayer | undefined;
  digest: GameDigest | null;
  icons: Map<string, string>;
  /** Profile the game is read from (for the unfolded preview). */
  account: number;
  /** Shown when the list mixes several accounts of the player (Martin, 06/12). */
  accountName?: string;
}) {
  const t = useTranslations("Aoe4Game");
  const tm = useTranslations("Aoe4GameMeta");
  const lang = useLocale() as Lang;
  const win = me?.result === "win";
  const loss = me?.result === "loss";
  // aoe4world lists a game while it is played, with no result and no duration yet.
  const ongoing = game.ongoing === true || (!win && !loss && !game.duration);
  const diff = me?.rating_diff ?? me?.mmr_diff ?? null;
  const title = digest?.titles.find((x) => x.id === "mvp") ?? digest?.titles[0];
  const mode = modeParts(game);
  const myTeam = game.teams.find((team) => team.some((x) => x.player.profile_id === me?.profile_id));
  const allies = (myTeam ?? []).filter((x) => x.player.profile_id !== me?.profile_id).map((x) => x.player);
  const enemies = game.teams.filter((team) => team !== myTeam).flat().map((x) => x.player);
  const flag = (p: GamePlayer) => (
    <img key={p.profile_id} src={flagSrc(p.civilization)} alt={civLabel(p.civilization, lang)} title={`${p.name} · ${civLabel(p.civilization, lang)}`} width={30} height={16} loading="lazy" className="h-3.5 w-auto rounded-[2px]" />
  );
  return (
    <GameRowShell href={href} profileId={account} gameId={game.game_id} tone={win ? "win" : loss ? "loss" : "none"} map={game.map}>
      <span
        aria-label={win ? t("win") : loss ? t("loss") : ongoing ? tm("ongoing") : t("unknown")}
        className={cn(
          "flex size-10 shrink-0 items-center justify-center font-pixel text-base text-background",
          win ? "bg-success" : loss ? "bg-danger" : "border border-border text-muted-foreground",
        )}
      >
        {win ? t("winShort") : loss ? t("lossShort") : "–"}
      </span>
      {me && (
        <img src={flagSrc(me.civilization)} alt={civLabel(me.civilization, lang)} title={civLabel(me.civilization, lang)} width={104} height={56} loading="lazy" className="h-7 w-auto shrink-0" />
      )}
      <span className="min-w-40 max-w-full flex-1 sm:w-40 sm:flex-none">
        <span className="mt-0.5 flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
          {mode.size && (
            <span className={cn("shrink-0 rounded px-1.5 py-px font-mono text-xs font-bold", mode.ranked ? "bg-info/20 text-info-text" : "bg-muted text-foreground")}>
              {mode.size}
            </span>
          )}
          <span className="shrink-0">{tm(mode.ranked ? "ranked" : "quick")}</span>
          <span className="truncate">· {game.map}</span>
        </span>
        {accountName && (
          <span className="mt-0.5 flex items-start gap-1 text-xs break-words text-muted-foreground">
            <UserRound aria-hidden className="mt-0.5 size-3 shrink-0" />
            <span className="sr-only">{tm("account")}</span>
            <span className="min-w-0">{accountName}</span>
          </span>
        )}
      </span>
      {enemies.length > 0 && (
        <span className="grid grid-cols-[auto_1fr] items-center gap-x-2 gap-y-1" aria-label={tm("teamsAria", { allies: [me, ...allies].filter((p): p is GamePlayer => !!p).map((p) => civLabel(p.civilization, lang)).join(", ") || "—", enemies: enemies.map((p) => civLabel(p.civilization, lang)).join(", ") })}>
          {/* Two labelled rows, my own civilization first and ringed, so the teams are never mixed up. */}
          <span aria-hidden className="text-xs font-semibold text-success uppercase">{tm("myTeam")}</span>
          <span className="flex items-center gap-1">
            {me && (
              <img src={flagSrc(me.civilization)} alt="" width={30} height={16} loading="lazy" className="h-4 w-auto rounded-[2px] ring-2 ring-success ring-offset-1 ring-offset-card" />
            )}
            {allies.map(flag)}
          </span>
          <span aria-hidden className="text-xs font-semibold text-danger uppercase">{tm("opponents")}</span>
          <span className="flex items-center gap-1">{enemies.map(flag)}</span>
        </span>
      )}
      <span className="flex gap-1.5" aria-label={digest?.topUnits.length ? t("topUnits", { units: digest.topUnits.map((u) => `${u.count} ${u.label}`).join(", ") }) : undefined}>
        {digest?.topUnits.map((u) => {
          const src = unitIcon(icons, u.key, me?.civilization, u.pbgid);
          return (
            <span key={u.key} title={`${u.count} × ${u.label}`} className="relative flex h-11 min-w-11 items-center justify-center border-2 border-border bg-muted">
              {/* Without an icon, the full official name: never cut it. */}
              {src ? <img src={src} alt="" width={40} height={40} className="size-10" loading="lazy" /> : <span className="max-w-24 px-1 pb-2 text-center text-xs leading-tight">{u.label}</span>}
              <span className="absolute right-0 bottom-0 bg-background/90 px-0.5 text-xs leading-none font-semibold tabular-nums">{u.count}</span>
            </span>
          );
        })}
      </span>
      <span className="flex min-w-0 flex-col items-start gap-1">
        {title && <TitleTag id={title.id} label={digestLabel(title.label, lang)} good={title.good} help={titleHelp(title.id, lang)} />}
        {digest?.opening && <span className="text-xs text-muted-foreground">{digestLabel(digest.opening.label, lang)}</span>}
      </span>
      <span className="ml-auto flex items-center gap-3 sm:gap-4">
        {/* From the tablet up each value keeps its place, shown or not, so the columns line up down the list. */}
        {digest?.rating != null ? <ScoreBox score={digest.rating} axes={digest.ratingAxes} /> : <span aria-hidden className="hidden w-10 sm:block" />}
        {diff !== null ? <EloPill diff={diff} className="w-[5.5rem] justify-center" /> : <span aria-hidden className="hidden w-[5.5rem] sm:block" />}
        <GameWhen iso={game.started_at} duration={game.duration} ongoing={ongoing} className="w-[5.5rem]" />
      </span>
    </GameRowShell>
  );
}
