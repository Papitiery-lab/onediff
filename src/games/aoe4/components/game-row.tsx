/* eslint-disable @next/next/no-img-element -- small remote icons from data.aoe4world, no optimisation needed */
import { Link } from "@/i18n/navigation";
import { ChevronRight } from "lucide-react";
import type { Game, GamePlayer } from "@/games/aoe4/aoe4world/types";
import { civLabel, formatTime, modeLabel } from "@/games/aoe4/aoe4world/labels";
import type { GameDigest } from "@/games/aoe4/analysis/game-digest";
import { unitIcon } from "@/games/aoe4/data/unit-icons";
import { cn } from "@/lib/utils";
import { useLocale, useTranslations } from "next-intl";
import { intlLocale, type Lang } from "@/i18n/format";
import { TitleTag } from "./stat-blocks";
import { flagSrc } from "./civ-flag";
import { RatingBadge } from "./rating-badge";

/**
 * One game of the history: tinted by the result, then civilization, the three most
 * produced units, the title earned, the opening, the rating change, length and date.
 */
export function GameRow({
  href,
  game,
  me,
  digest,
  icons,
}: {
  href: string;
  game: Game;
  me: GamePlayer | undefined;
  digest: GameDigest | null;
  icons: Map<string, string>;
}) {
  const t = useTranslations("Aoe4Game");
  const lang = useLocale() as Lang;
  const win = me?.result === "win";
  const loss = me?.result === "loss";
  const diff = me?.rating_diff ?? me?.mmr_diff ?? null;
  const title = digest?.titles.find((x) => x.id === "mvp") ?? digest?.titles[0];
  return (
    <Link
      href={href}
      className={cn(
        "group flex flex-wrap items-center gap-x-4 gap-y-2 border-l-4 px-3 py-2.5 text-sm transition-colors",
        win ? "border-success bg-success/10 hover:bg-success/15" : loss ? "border-danger bg-danger/10 hover:bg-danger/15" : "border-border",
      )}
    >
      <span
        aria-label={win ? t("win") : loss ? t("loss") : t("unknown")}
        className={cn(
          "flex size-10 shrink-0 items-center justify-center font-pixel text-base text-background",
          win ? "bg-success" : loss ? "bg-danger" : "border border-border text-muted-foreground",
        )}
      >
        {win ? t("winShort") : loss ? t("lossShort") : "–"}
      </span>
      {me && (
        <img src={flagSrc(me.civilization)} alt="" width={104} height={56} loading="lazy" className="hidden h-7 w-auto shrink-0 sm:block" />
      )}
      <span className="w-36 min-w-0">
        <span className="block truncate font-medium">{me ? civLabel(me.civilization, lang) : ""}</span>
        <span className="block truncate text-xs text-muted-foreground">
          {modeLabel(game.kind, lang)} · {game.map}
        </span>
      </span>
      <span className="flex gap-1.5" aria-label={digest?.topUnits.length ? t("topUnits", { units: digest.topUnits.map((u) => `${u.count} ${u.label}`).join(", ") }) : undefined}>
        {digest?.topUnits.map((u) => {
          const src = unitIcon(icons, u.key, me?.civilization);
          return (
            <span key={u.key} title={`${u.count} × ${u.label}`} className="relative flex h-11 min-w-11 items-center justify-center border-2 border-border bg-muted">
              {/* Without an icon, the full official name: never cut it. */}
              {src ? <img src={src} alt="" width={40} height={40} className="size-10" loading="lazy" /> : <span className="max-w-24 px-1 pb-2 text-center text-[10px] leading-tight">{u.label}</span>}
              <span className="absolute right-0 bottom-0 bg-background/90 px-0.5 text-[10px] leading-none font-semibold tabular-nums">{u.count}</span>
            </span>
          );
        })}
      </span>
      <span className="flex min-w-0 flex-col items-start gap-1">
        {title && <TitleTag id={title.id} label={title.label} good={title.good} />}
        {digest?.opening && <span className="text-xs text-muted-foreground">{digest.opening.label}</span>}
      </span>
      <span className="ml-auto flex items-center gap-4">
        {digest?.rating != null && <RatingBadge score={digest.rating} />}
        {diff !== null && (
          <span className={cn("score w-10 text-right tabular-nums", diff > 0 ? "text-success" : diff < 0 ? "text-danger" : "text-muted-foreground")}>
            {diff > 0 ? "+" : diff < 0 ? "−" : ""}
            {Math.abs(diff)}
          </span>
        )}
        <span className="hidden w-24 text-right text-muted-foreground sm:block">
          {formatTime(game.duration, lang)}
          <span className="block text-xs">{new Date(game.started_at).toLocaleDateString(intlLocale(lang))}</span>
        </span>
        <ChevronRight className="size-4 text-brand-text opacity-60 transition-transform group-hover:translate-x-0.5 group-hover:opacity-100" />
      </span>
    </Link>
  );
}
