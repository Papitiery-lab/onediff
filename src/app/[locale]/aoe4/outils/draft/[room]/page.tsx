import { withSeat } from "@/games/aoe4/tourney/store";
import { Suspense } from "react";
import { connection } from "next/server";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { currentUser } from "@/core/account/current";
import { getDb, hasDatabase } from "@/core/db";
import { DraftRoom, type DraftLabels } from "@/games/aoe4/components/draft-room";
import { draftCivs, draftMaps } from "@/games/aoe4/draft/pools";
import { ownDraftProfiles } from "@/games/aoe4/draft/profiles";
import { isRoomId, readRoom } from "@/games/aoe4/draft/store";

// A room is private to its players and their link: never indexed.
export const metadata = { robots: { index: false, follow: false } };

const LABELS = [
  "roomTitle", "share", "copied", "join", "spectator", "waiting", "waitingSpectator", "you", "yourTurn", "theirTurn", "doMapBan", "doMapPick", "doCivBan",
  "doPick2", "doSnipe", "doReport", "waitPick2", "waitSnipe", "waitOther", "confirm", "picked", "mapBan", "mapPick", "decider", "civBans", "mapsTitle",
  "civsTitle", "playedHint", "games", "game", "hidden", "sniped", "plays", "iWon", "theyWon", "reported", "disagree", "won", "done", "doneNoWinner", "recap", "auto",
  "offline", "error", "signIn", "signInLink", "snipeIt", "profile", "profileNone", "profileHint", "noVerifiedProfile",
  "teamNameJoin", "joinTeam", "joinCaptain", "mateInfo", "weWon",
] as const;

async function Room({ params }: { params: Promise<{ room: string }> }) {
  await connection();
  const [{ room }, locale, t] = await Promise.all([params, getLocale(), getTranslations("Aoe4Draft")]);
  const lang = locale === "en" ? "en" : "fr";
  const c = await currentUser();
  const db = c?.db ?? (hasDatabase() ? await getDb() : null);
  const read = db && isRoomId(room) ? await readRoom(db, room, c?.user.id ?? null).catch(() => null) : null;
  const view = db && read ? await withSeat(db, read, c?.user.id ?? null) : null;
  if (!view) {
    return (
      <div className="space-y-3 rounded-xl border border-border bg-card p-5 text-sm">
        <p>{t("notFound")}</p>
        <Link href="/aoe4/outils/draft" className="font-semibold text-info-text underline underline-offset-4">{t("newRoom")}</Link>
      </div>
    );
  }
  const labels = Object.fromEntries(LABELS.map((k) => [k, t.raw(k) as string])) as DraftLabels;
  const pool = new Set(view.draft.mapPool);
  const maps = draftMaps(lang, true).filter((m) => pool.has(m.slug));
  // Only someone who may still join needs their profiles (to choose where the result shows).
  const profiles = c && (view.canJoin || view.canJoinTeam.some(Boolean)) ? await ownDraftProfiles(c.db, c.user.id) : [];
  return <DraftRoom initial={view} maps={maps} civs={draftCivs(lang)} labels={labels} signedIn={!!c} profiles={profiles} />;
}

export default function DraftRoomPage({ params }: { params: Promise<{ room: string }> }) {
  return (
    <section className="space-y-5">
      <Suspense fallback={<div className="h-[32rem] animate-pulse rounded-xl bg-muted/30" aria-hidden />}>
        <Room params={params} />
      </Suspense>
    </section>
  );
}
