import { useTranslations } from "next-intl";
import { ArrowDown, ArrowRight, ArrowUp } from "lucide-react";
import { Link } from "@/i18n/navigation";
import type { Recap } from "@/games/aoe4/analysis/recap";
import { cn } from "@/lib/utils";
import { StatBlock } from "./stat-blocks";

/**
 * The latest games in one line (average 1DIFF rating and where it is going). The axes and the next thing to work on
 * live in « Mon bilan » of the progress page since 24/12 (Martin: one review, not two), which this links to.
 */
export function RecapBlock({ recap, count, href }: { recap: Recap; count: number; href: string }) {
  const t = useTranslations("Aoe4Recap");
  return (
    <StatBlock title={t("title", { count })} hint={t("hint", { games: recap.games })}>
      <div className="flex flex-wrap items-end gap-x-6 gap-y-2">
        <div>
          <p className="text-xs text-muted-foreground">{t("average")}</p>
          <p className="score text-4xl tabular-nums">{recap.avg}</p>
        </div>
        {recap.trend !== null && recap.trend !== 0 && (
          <p className={cn("inline-flex items-center gap-1 text-sm font-medium", recap.trend > 0 ? "text-success" : "text-muted-foreground")}>
            {recap.trend > 0 ? <ArrowUp className="size-4" aria-hidden /> : <ArrowDown className="size-4" aria-hidden />}
            {recap.trend > 0 ? t("up", { n: recap.trend }) : t("down", { n: -recap.trend })}
          </p>
        )}
        {recap.inWins !== null && recap.inLosses !== null && (
          <p className="text-sm text-muted-foreground tabular-nums">{t("winsLosses", { wins: recap.inWins, losses: recap.inLosses })}</p>
        )}
      </div>
      <Link href={href} className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-info-text hover:underline">
        {t("more")}
        <ArrowRight className="size-4" aria-hidden />
      </Link>
    </StatBlock>
  );
}
