/* eslint-disable @next/next/no-img-element -- small static flags and unit icons */
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { AccountGame } from "@/games/aoe4/aoe4world/accounts";
import { digestOrNull } from "@/games/aoe4/aoe4world/digest-cache";
import { civLabel, modeLabel } from "@/games/aoe4/aoe4world/labels";
import { digestLabel, titleHelp } from "@/games/aoe4/analysis/digest-labels";
import { flagSrc } from "@/games/aoe4/components/civ-flag";
import { EloPill, GameWhen, ScoreBox } from "@/games/aoe4/components/game-meta";
import { TitleTag } from "@/games/aoe4/components/stat-blocks";
import { unitIcon, unitIconMap } from "@/games/aoe4/data/unit-icons";
import { mapName } from "@/games/aoe4/maps/maps";
import type { Lang } from "@/i18n/format";
import { cn } from "@/lib/utils";

const CARD = "rounded-xl border border-border bg-gradient-to-b from-muted/60 to-card";

/**
 * The latest games as cards: result, civ, map, mode, top units, titles, 1DIFF score and Elo. One look for the AoE IV home
 * and the top of a player's profile (Martin, 25/12: the profile opens on the same 4 games as the home page).
 */
export async function LastGameCards({ last }: { last: AccountGame[] }) {
  const lang = (await getLocale()) as Lang;
  const t = await getTranslations("Aoe4Home");
  const [icons, digests] = await Promise.all([unitIconMap(), Promise.all(last.map((g) => digestOrNull(g.account, g.game.game_id)))]);
  return (
    <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
      {last.map(({ game, account, me }, i) => {
        const win = me?.result === "win";
        const loss = me?.result === "loss";
        const diff = me?.rating_diff ?? me?.mmr_diff ?? null;
        const d = digests[i];
        return (
          <Link
            key={game.game_id}
            href={`/aoe4/joueurs/${account}/parties/${game.game_id}`}
            className={cn(
              CARD,
              // The latest game carries the logo's stacked shadow: the one highlighted block of the screen.
              i === 0 && "logo-stack",
              "relative flex flex-col overflow-hidden p-4 pl-5 transition-[transform,box-shadow] duration-150 hover:-translate-y-1 motion-reduce:hover:translate-y-0",
              "before:absolute before:inset-y-0 before:left-0 before:w-1",
              win && "before:bg-success before:shadow-[0_0_16px_var(--success)] hover:shadow-[0_0_0_1px_rgb(20_196_180/0.4),0_12px_30px_rgb(20_196_180/0.12)]",
              loss && "before:bg-danger before:shadow-[0_0_16px_var(--danger)] hover:shadow-[0_0_0_1px_rgb(255_106_85/0.4),0_12px_30px_rgb(255_106_85/0.12)]",
            )}
          >
            <span className="flex items-center justify-between">
              <span
                className={cn(
                  "rounded-md px-2 py-0.5 text-[13px] font-extrabold",
                  win ? "bg-success/15 text-success" : loss ? "bg-danger/15 text-danger" : "bg-muted text-muted-foreground",
                )}
              >
                {win ? t("win") : loss ? t("loss") : "—"}
              </span>
              <GameWhen iso={game.started_at} duration={game.duration} />
            </span>
            <span className="mt-3 flex items-center gap-2.5 font-semibold">
              {me && (
                <img
                  src={flagSrc(me.civilization)}
                  alt={civLabel(me.civilization, lang)}
                  title={civLabel(me.civilization, lang)}
                  width={30}
                  height={20}
                  className="h-5 w-[30px] rounded-[2px] object-cover"
                />
              )}
              <span className="truncate">{mapName(game.map, lang)}</span>
            </span>
            <span className="block text-[13px] text-muted-foreground">{modeLabel(game.kind, lang)}</span>
            {/* Compact card (UI/UX review, 13/12): no empty rows when a game has no units or titles to show. */}
            {d?.topUnits.length ? (
            <span className="mt-3 flex gap-1.5">
              {d.topUnits.map((u) => {
                const src = unitIcon(icons, u.key, me?.civilization, u.pbgid);
                return src ? (
                  <img key={u.key} src={src} alt={u.label} title={`${u.count} × ${u.label}`} width={34} height={34} className="size-[34px] rounded-md border border-border" />
                ) : null;
              })}
            </span>
            ) : null}
            {/* Titles earned in the game (MVP first), as in the history. */}
            {d?.titles.length ? (
            <span className="mt-2.5 flex flex-wrap gap-1.5">
              {[...d.titles]
                .sort((a, b) => Number(b.id === "mvp") - Number(a.id === "mvp"))
                .slice(0, 3)
                .map((ti) => (
                  <TitleTag key={ti.id} id={ti.id} label={digestLabel(ti.label, lang)} good={ti.good} help={titleHelp(ti.id, lang)} />
                ))}
            </span>
            ) : null}
            <span className="mt-3 flex items-center justify-between gap-2 border-t border-border pt-3">
              {d?.rating != null ? <ScoreBox score={d.rating} axes={d.ratingAxes} tip={{ align: "left", placement: "top", compact: true }} /> : <span />}
              {diff !== null && <EloPill diff={diff} />}
            </span>
          </Link>
        );
      })}
    </div>
  );
}
