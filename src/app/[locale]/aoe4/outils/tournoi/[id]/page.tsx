import { Suspense } from "react";
import { connection } from "next/server";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { currentUser } from "@/core/account/current";
import { getDb, hasDatabase } from "@/core/db";
import { siteUrl } from "@/core/site/url";
import { CopyButton } from "@/components/common/copy-button";
import { TourneyRefresh } from "@/games/aoe4/components/tourney-refresh";
import { EntrantList, TourneyBoard, type BoardLabels } from "@/games/aoe4/components/tourney-board";
import { ownDraftProfiles } from "@/games/aoe4/draft/profiles";
import { MAX_ENTRANTS, MIN_ENTRANTS } from "@/games/aoe4/tourney/engine";
import { boardOf, isTourneyId, loadTourney, syncRooms } from "@/games/aoe4/tourney/store";

// Reached by its link: never indexed.
export const metadata = { robots: { index: false, follow: false } };

const BOARD_LABELS = [
  "final", "semi", "quarter", "round", "grandFinal", "thirdPlace", "winners", "losers", "bracket", "group", "groups", "swiss", "roundRobin", "table",
  "winnerOf", "loserOf", "placeOf", "bye", "matchN", "bo", "openRoom", "joinRoom", "seeRoom", "enterScore", "save", "clear", "locked", "played",
  "wins", "losses", "games", "buchholz", "champion", "toPlay", "waiting", "roundOf",
] as const;
const ERRORS = ["forbidden", "started", "notStarted", "full", "already", "name", "few", "match", "locked", "score", "busy", "notYou"];
const chip =
  "cursor-pointer rounded-lg border border-border bg-card px-3 py-2 text-sm font-medium transition-colors hover:border-info has-[:checked]:border-brand has-[:checked]:bg-brand/12 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-info";
const field = "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus-visible:border-info focus-visible:outline-none";

/** Which of the player's own verified profiles shows the results; nothing ticked by default, as in the draft. */
function Profiles({ profiles, labels }: { profiles: { id: number; name: string }[]; labels: { title: string; none: string; hint: string } }) {
  if (!profiles.length) return null;
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-semibold">{labels.title}</legend>
      <div className="flex flex-wrap gap-2">
        {profiles.map((p) => (
          <label key={p.id} className={chip}>
            <input type="radio" name="profile" value={p.id} required className="sr-only" />
            {p.name}
          </label>
        ))}
        <label className={chip}>
          <input type="radio" name="profile" value="0" required className="sr-only" />
          {labels.none}
        </label>
      </div>
      <p className="text-xs text-muted-foreground">{labels.hint}</p>
    </fieldset>
  );
}

async function Tournament({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ erreur?: string }> }) {
  await connection();
  const [{ id }, { erreur }, t] = await Promise.all([params, searchParams, getTranslations("Aoe4Tourney")]);
  const c = await currentUser();
  const db = c?.db ?? (hasDatabase() ? await getDb() : null);
  // The rooms that ended since the last visit fill the tree first.
  if (db && isTourneyId(id)) await syncRooms(db, id).catch(() => undefined);
  const tourney = db ? await loadTourney(db, id).catch(() => null) : null;
  if (!tourney) {
    return (
      <div className="space-y-3 rounded-xl border border-border bg-card p-5 text-sm">
        <p>{t("notFound")}</p>
        <Link href="/aoe4/outils/tournoi" className="font-semibold text-info-text underline underline-offset-4">{t("newOne")}</Link>
      </div>
    );
  }
  const s = tourney.state;
  const owner = c?.user.id === tourney.ownerId;
  const meIndex = c ? s.entrants.findIndex((e) => e.userId === c.user.id) : -1;
  const me = meIndex >= 0 ? meIndex : null;
  const board = boardOf(s);
  const { tournamentAction } = await import("../actions");
  const kind = s.config.kind;
  const facts = [
    t(`kinds.${kind}.name`), `${s.teamSize}v${s.teamSize}`, `BO${s.bestOf}${s.finalBestOf !== s.bestOf ? ` (${t("finalShort")} BO${s.finalBestOf})` : ""}`,
    s.civBans === null ? t("bansAuto") : t("bansFact", { n: s.civBans }),
    t("entrantCount", { n: s.entrants.length }), t("by", { name: tourney.ownerName }),
  ];
  return (
    <>
      <header className="space-y-2">
        <p className="text-sm text-muted-foreground">
          <Link href="/aoe4/outils/tournoi" className="hover:text-foreground">{t("title")}</Link>
        </p>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{tourney.name}</h1>
        <p className="flex flex-wrap gap-x-3 gap-y-1 text-sm text-muted-foreground">
          {facts.map((f) => (
            <span key={f}>{f}</span>
          ))}
        </p>
        <CopyButton text={`${siteUrl()}/aoe4/outils/tournoi/${tourney.id}`} label={t("share")} done={t("copied")} className="min-h-9" />
      </header>
      {erreur && ERRORS.includes(erreur) ? <p role="alert" className="rounded-lg bg-danger/12 px-3 py-2 text-sm text-danger">{t(`errors.${erreur}` as never)}</p> : null}

      {board ? (
        <>
          <TourneyRefresh />
          <TourneyBoard
            id={tourney.id} state={s} board={board} me={me} owner={owner} action={tournamentAction}
            L={Object.fromEntries(BOARD_LABELS.map((k) => [k, t.raw(`board.${k}`) as string])) as BoardLabels}
          />
          {owner ? <p className="text-xs text-muted-foreground">{t("ownerHint")}</p> : null}
        </>
      ) : (
        <>
          <TourneyRefresh seconds={30} />
          <section className="space-y-3">
            <h2 className="text-lg font-semibold">{t("entrants")}</h2>
            <p className="text-sm text-muted-foreground">{t("entrantsHint", { min: MIN_ENTRANTS[kind], max: MAX_ENTRANTS[kind] })}</p>
            {s.entrants.length ? (
              <EntrantList id={tourney.id} state={s} owner={owner} me={me} action={tournamentAction} labels={{ up: t("up"), down: t("down"), remove: t("remove"), you: t("you"), byHand: t("byHand") }} />
            ) : (
              <p className="rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">{t("noEntrants")}</p>
            )}
          </section>

          {!c ? (
            <p className="rounded-xl border border-border bg-card p-4 text-sm">
              {t("signInToRegister")}{" "}
              <Link href="/compte" className="font-semibold text-info-text underline underline-offset-4">{t("signInLink")}</Link>
            </p>
          ) : me !== null ? (
            <form action={tournamentAction} className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card p-4 text-sm">
              <input type="hidden" name="id" value={tourney.id} />
              <span className="min-w-0 flex-1">{t("registered")}</span>
              <button name="do" value="unregister" className="inline-flex min-h-10 items-center rounded-lg border border-border px-3 font-semibold hover:border-danger">{t("unregister")}</button>
            </form>
          ) : (
            <form action={tournamentAction} className="space-y-4 rounded-xl border border-border bg-card p-4">
              <input type="hidden" name="id" value={tourney.id} />
              <h2 className="text-base font-semibold">{t("registerTitle")}</h2>
              {s.teamSize > 1 ? (
                <label className="block space-y-1.5">
                  <span className="text-sm font-semibold">{t("teamName")}</span>
                  <input type="text" name="teamName" required maxLength={40} autoComplete="off" className={field} />
                  <span className="block text-xs text-muted-foreground">{t("teamHint")}</span>
                </label>
              ) : null}
              <Profiles profiles={await ownDraftProfiles(c.db, c.user.id)} labels={{ title: t("profile"), none: t("profileNone"), hint: t("profileHint") }} />
              <button name="do" value="register" className="inline-flex min-h-10 items-center rounded-lg bg-brand px-4 text-sm font-semibold text-on-brand hover:opacity-90">{t("register")}</button>
            </form>
          )}

          {owner ? (
            <section className="space-y-3 rounded-xl border border-border bg-card p-4">
              <h2 className="text-base font-semibold">{t("organizer")}</h2>
              <form action={tournamentAction} className="flex flex-wrap items-end gap-2">
                <input type="hidden" name="id" value={tourney.id} />
                <label className="min-w-0 flex-1 space-y-1.5">
                  <span className="text-sm font-semibold">{t("addName")}</span>
                  <input type="text" name="name" required maxLength={40} autoComplete="off" className={field} />
                </label>
                <button name="do" value="add" className="inline-flex h-10 items-center rounded-lg border border-border px-3 text-sm font-semibold hover:border-info">{t("add")}</button>
              </form>
              <p className="text-xs text-muted-foreground">{t("addHint")}</p>
              <form action={tournamentAction} className="flex flex-wrap gap-2">
                <input type="hidden" name="id" value={tourney.id} />
                <button name="do" value="shuffle" disabled={s.entrants.length < 2} className="inline-flex min-h-10 items-center rounded-lg border border-border px-3 text-sm font-semibold hover:border-info disabled:opacity-40">{t("shuffle")}</button>
                <button name="do" value="start" disabled={s.entrants.length < MIN_ENTRANTS[kind]} className="inline-flex min-h-10 items-center rounded-lg bg-brand px-4 text-sm font-semibold text-on-brand hover:opacity-90 disabled:opacity-40">{t("start")}</button>
              </form>
              <p className="text-xs text-muted-foreground">{t("startHint")}</p>
            </section>
          ) : null}
        </>
      )}
      {owner ? (
        <details className="rounded-xl border border-border bg-card p-4 text-sm">
          <summary className="cursor-pointer font-semibold text-danger">{t("deleteTitle")}</summary>
          <form action={tournamentAction} className="mt-3 space-y-3">
            <input type="hidden" name="id" value={tourney.id} />
            <p className="text-muted-foreground">{t("deleteWarn")}</p>
            <button name="do" value="delete" className="inline-flex min-h-10 items-center rounded-lg bg-danger px-4 font-semibold text-white hover:opacity-90">{t("deleteConfirm")}</button>
          </form>
        </details>
      ) : null}
    </>
  );
}

export default function TournamentPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ erreur?: string }> }) {
  return (
    <section className="space-y-5">
      <Suspense fallback={<div className="h-[32rem] animate-pulse rounded-xl bg-muted/30" aria-hidden />}>
        <Tournament params={params} searchParams={searchParams} />
      </Suspense>
    </section>
  );
}
