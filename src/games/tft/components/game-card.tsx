import { ChevronDown } from "lucide-react";
import type { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { gameDay, num, type Lang } from "@/i18n/format";
import { riotIdSlug, type Platform } from "@/games/lol/riot/regions";
import { tftTips } from "../analysis";
import type { TftMatch, TftParticipant } from "../riot/client";
import { Augments, PlacementBadge, Traits, Units, type Lookup } from "./match-parts";

export type TT = Awaited<ReturnType<typeof getTranslations<"TftProfile">>>;

export const tftQueueName = (t: TT, id: number) => (t.has(`queue${id}` as "queue1100") ? t(`queue${id}` as "queue1100") : t("queueOther"));

/** One TFT game: a line with the placement and the board, opening on the 8 players and tips. */
export function TftGameCard({ m, me, platform, lk, t, lang }: { m: TftMatch; me: TftParticipant; platform: Platform; lk: Lookup; t: TT; lang: Lang }) {
  const all = [...m.info.participants].sort((a, b) => a.placement - b.placement);
  const tips = tftTips(me, all, lang);
  const mins = Math.round(m.info.game_length / 60);
  return (
    <details className="group rounded-xl border border-border bg-card">
      <summary className="flex cursor-pointer list-none flex-wrap items-center gap-3 p-3 [&::-webkit-details-marker]:hidden">
        <PlacementBadge n={me.placement} />
        <div className="min-w-0 flex-1 space-y-1.5">
          <p className="text-xs text-muted-foreground">
            {tftQueueName(t, m.info.queue_id)} · {gameDay(m.info.game_datetime, lang)} · {t("minutes", { n: mins })} · {t("level", { n: me.level })}
          </p>
          <Units p={me} lk={lk} size={32} />
        </div>
        <ChevronDown className="size-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
      </summary>
      <div className="space-y-4 border-t border-border p-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Traits p={me} lk={lk} />
          <Augments p={me} lk={lk} />
        </div>
        <p className="text-sm text-muted-foreground">
          {t("damage", { n: num(me.total_damage_to_players, lang) })} · {t("goldLeft", { n: me.gold_left })} · {t("round", { n: me.last_round })} · {t("eliminated", { n: me.players_eliminated })}
        </p>
        <ul className="space-y-1.5 text-sm">
          {tips.map((x, i) => (
            <li key={i} className={x.tone === "good" ? "text-success" : "text-foreground"}>
              {x.tone === "good" ? "✓ " : "→ "}
              {x.text}
            </li>
          ))}
        </ul>
        <ol className="space-y-2">
          {all.map((p) => (
            <li key={p.puuid} className="grid gap-1.5 rounded-lg bg-muted/40 p-2 sm:grid-cols-[10rem_minmax(0,1fr)] sm:items-center">
              <div className="flex items-center gap-2">
                <PlacementBadge n={p.placement} className="size-7 text-sm" />
                {p.riotIdGameName ? (
                  <Link href={`/tft/joueurs/${platform}/${riotIdSlug(p.riotIdGameName, p.riotIdTagline ?? "")}`} className={p.puuid === me.puuid ? "truncate font-semibold text-brand-text" : "truncate hover:underline"}>
                    {p.riotIdGameName}
                  </Link>
                ) : (
                  <span className="truncate text-muted-foreground">?</span>
                )}
              </div>
              <Units p={p} lk={lk} size={26} />
            </li>
          ))}
        </ol>
      </div>
    </details>
  );
}
