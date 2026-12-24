import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { isOver, standing, type Standing } from "@/games/aoe4/tourney/mine";
import { compute } from "@/games/aoe4/tourney/engine";
import type { Tourney, TourneyState } from "@/games/aoe4/tourney/store";
import { cn } from "@/lib/utils";

const overOf = (s: TourneyState) => isOver(compute(s.config, s.entrants.length, s.results));

/** A tournament and the seat looked at in it (-1: organized only, not played). */
export type TourneyItem = { t: Tourney; e: number; organizer: boolean };

/**
 * "Mes tournois" and the "Tournois" tab of a profile (Martin 23/12): the 1DIFF tournaments being played with the match to
 * play now, those to come, those over with the place, and on one's own page those organized without playing.
 */
export async function TourneysView({ items, own }: { items: TourneyItem[]; own: boolean }) {
  const [t, tt] = await Promise.all([getTranslations("Aoe4MyTourneys"), getTranslations("Aoe4Tourney")]);
  const rows = items.map((it) => ({ ...it, s: it.e >= 0 ? standing(it.t.state, it.e) : null }));
  const playing = rows.filter((r) => r.s);
  const groups: ["live" | "upcoming" | "done" | "organized", typeof rows][] = [
    ["live", playing.filter((r) => r.s!.phase === "live")],
    ["upcoming", playing.filter((r) => r.s!.phase === "upcoming")],
    ["done", playing.filter((r) => r.s!.phase === "done")],
    ["organized", rows.filter((r) => !r.s)],
  ];

  if (rows.length === 0) {
    return (
      <div className="space-y-3 rounded-xl border border-border bg-card p-5">
        <p className="text-base font-semibold">{t(own ? "emptyTitle" : "emptyPlayer")}</p>
        {own ? (
          <>
            <p className="text-sm text-muted-foreground">{t("emptyText")}</p>
            <Link href="/aoe4/outils/tournoi" className="inline-flex h-10 items-center rounded-lg bg-brand px-4 text-sm font-semibold text-brand-foreground">{tt("newOne")}</Link>
          </>
        ) : null}
      </div>
    );
  }

  const status = (s: Standing) => {
    if (s.phase === "upcoming") return t("notStarted");
    if (s.phase === "done") return s.place !== null ? t("place", { place: s.place }) : t("record", { wins: s.wins, losses: s.losses });
    if (s.next) return s.next.opponent ? t(own ? "nextMatch" : "nextMatchPlayer", { name: s.next.opponent }) : t("nextMatchOpen");
    return s.out ? t("out", { wins: s.wins, losses: s.losses }) : t("waitingNext");
  };

  return (
    <div className="space-y-6">
      {groups.filter(([, list]) => list.length).map(([key, list]) => (
        <section key={key} className="space-y-2" aria-labelledby={`tourneys-${key}`}>
          <h2 id={`tourneys-${key}`} className="text-lg font-semibold">{t(key)} <span className="text-sm font-normal text-muted-foreground tabular-nums">{list.length}</span></h2>
          <ul className="space-y-2">
            {list.map(({ t: tourney, s, organizer }) => {
              const st = tourney.state;
              const href = `/aoe4/outils/tournoi/${tourney.id}`;
              return (
                <li key={tourney.id} data-motion="1" className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-border bg-card p-3 sm:p-4">
                  <div className="min-w-0 flex-1 basis-56 space-y-0.5">
                    <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <Link href={href} className="min-w-0 truncate text-base font-semibold hover:underline">{tourney.name}</Link>
                      {own && organizer ? <span className="rounded-md bg-info/15 px-1.5 py-0.5 text-xs font-medium text-info-text">{t("organizerTag")}</span> : null}
                    </p>
                    <p className="text-xs text-muted-foreground tabular-nums">
                      {tt(`kinds.${st.config.kind}.name`)} · {st.teamSize}v{st.teamSize} · BO{st.bestOf} · {tt("entrantCount", { n: st.entrants.length })}
                    </p>
                    {s ? (
                      <p className={cn("text-sm", s.phase === "done" && s.place === 1 ? "font-semibold text-success" : s.next ? "font-medium" : "text-muted-foreground")}>{status(s)}</p>
                    ) : (
                      <p className="text-sm text-muted-foreground">{!st.started ? tt("open") : overOf(st) ? t("finished") : tt("running")}</p>
                    )}
                  </div>
                  {own && s?.next ? (
                    <Link
                      href={s.next.room ? `/aoe4/outils/draft/${s.next.room}` : href}
                      className="inline-flex h-10 shrink-0 items-center rounded-lg bg-brand px-4 text-sm font-semibold text-brand-foreground"
                    >
                      {t(s.next.room ? "goRoom" : "goMatch")}
                    </Link>
                  ) : (
                    <Link href={href} className="inline-flex h-10 shrink-0 items-center rounded-lg border border-border px-4 text-sm hover:border-info">{t("see")}</Link>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      {own ? (
        <p className="text-sm text-muted-foreground">
          {t("joinHint")}{" "}
          <Link href="/aoe4/outils/tournoi" className="font-semibold text-info-text underline underline-offset-4">{tt("newOne")}</Link>
        </p>
      ) : null}
    </div>
  );
}
