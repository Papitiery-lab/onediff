import { useTranslations } from "next-intl";
import { ArrowDown, ArrowUp, Flag } from "lucide-react";
import type { Recap } from "@/games/aoe4/analysis/recap";
import { cn } from "@/lib/utils";
import { StatBlock } from "./stat-blocks";

/**
 * The recap of the latest games (Martin, 11/12): the average 1DIFF rating and where it is going, the axes from the
 * weakest to the strongest, and one challenge for the next game, picked on the weakest axis.
 */
export function RecapBlock({ recap, count }: { recap: Recap; count: number }) {
  const t = useTranslations("Aoe4Recap");
  const focus = recap.weakest[0];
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
      <ul className="space-y-2" aria-label={t("axes")}>
        {recap.axes.map((a) => {
          const weak = recap.weakest.includes(a.key);
          return (
            <li key={a.key} className="grid grid-cols-[6.5rem_1fr_2rem] items-center gap-3 text-sm">
              <span className={cn(weak && "font-medium")}>{t(`axis.${a.key}`)}</span>
              <span className="h-2.5 overflow-hidden bg-muted" aria-hidden>
                <span className={cn("block h-full", weak ? "bg-mustard" : a.key === recap.strongest ? "bg-success" : "bg-brand")} style={{ width: `${Math.max(3, Math.min(100, a.avg))}%` }} />
              </span>
              <span className="text-right tabular-nums">{a.avg}</span>
            </li>
          );
        })}
      </ul>
      {focus ? (
        <div className="space-y-1 border-l-[3px] border-mustard bg-muted/60 p-3 text-sm leading-relaxed">
          <p className="inline-flex items-center gap-1.5 font-medium">
            <Flag className="size-4 text-mustard-text" aria-hidden />
            {t("challenge", { axis: t(`axis.${focus}`) })}
          </p>
          <p>{t(`tip.${focus}`)}</p>
        </div>
      ) : (
        <p className="border-l-[3px] border-success bg-muted/60 p-3 text-sm">{t("balanced", { axis: t(`axis.${recap.strongest}`) })}</p>
      )}
    </StatBlock>
  );
}
