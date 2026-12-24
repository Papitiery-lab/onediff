import { Suspense } from "react";
import { PageBand } from "@/components/common/page-band";
import { connection } from "next/server";
import { getLocale, getTranslations } from "next-intl/server";
import { useTranslations } from "next-intl";
import { pageTitle } from "@/i18n/page-title";
import { FoldedList } from "@/components/common/folded-list";
import { Link } from "@/i18n/navigation";
import { currentUser } from "@/core/account/current";
import { CIV_BAN_CHOICES, FORMATS, TEAM_SIZES } from "@/games/aoe4/draft/engine";
import { DraftMapPicker, type MapPickerLabels } from "@/games/aoe4/components/draft-map-picker";
import { draftMaps, rankedMaps } from "@/games/aoe4/draft/pools";
import { ownDraftProfiles } from "@/games/aoe4/draft/profiles";
import { myRooms } from "@/games/aoe4/draft/store";

export const generateMetadata = pageTitle("draft", { path: "/aoe4/outils/draft" });

const TIMERS = [0, 30, 60, 90, 120];
const chip =
  "cursor-pointer rounded-lg border border-border bg-card px-3 py-2 text-sm font-medium tabular-nums transition-colors hover:border-info has-[:checked]:border-brand has-[:checked]:bg-brand/12 has-[:checked]:text-foreground has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-info";

/**
 * Which of the player's own verified profiles shows the result. Nothing is ticked by default: the player picks it each
 * time, so a series never lands on a profile they did not choose.
 */
function ProfileChoice({ profiles, t }: { profiles: { id: number; name: string }[]; t: (k: "profile" | "profileNone" | "profileHint" | "noVerifiedProfile") => string }) {
  if (!profiles.length) return <p className="text-xs text-muted-foreground">{t("noVerifiedProfile")}</p>;
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-semibold">{t("profile")}</legend>
      <div className="flex flex-wrap gap-2">
        {profiles.map((p) => (
          <label key={p.id} className={chip}>
            <input type="radio" name="profile" value={p.id} required className="sr-only" />
            {p.name}
          </label>
        ))}
        <label className={chip}>
          <input type="radio" name="profile" value="0" required className="sr-only" />
          {t("profileNone")}
        </label>
      </div>
      <p className="text-xs text-muted-foreground">{t("profileHint")}</p>
    </fieldset>
  );
}

/** The form, or the sign-in prompt; then the player's last rooms. Read per request (it depends on the account). */
async function Create({ error }: { error: Promise<string | undefined> }) {
  await connection();
  const [c, err, lang, t] = await Promise.all([currentUser(), error, getLocale(), getTranslations("Aoe4Draft")]);
  if (!c) {
    return (
      <p className="rounded-xl border border-border bg-card p-5 text-sm">
        {t("signIn")}{" "}
        <Link href="/compte" className="font-semibold text-info-text underline underline-offset-4">{t("signInLink")}</Link>
      </p>
    );
  }
  const [maps, ranked] = [draftMaps(lang === "en" ? "en" : "fr"), new Set(await rankedMaps())];
  const mapLabels = Object.fromEntries((["all", "land", "hybrid", "water", "checkAll", "uncheckAll", "ranked"] as const).map((k) => [k, t(`map_${k}`)])) as MapPickerLabels;
  const [rooms, profiles] = await Promise.all([myRooms(c.db, c.user.id).catch(() => []), ownDraftProfiles(c.db, c.user.id)]);
  const { createDraftRoom } = await import("./actions");
  return (
    <>
      <form action={createDraftRoom} className="group/draft space-y-5 rounded-xl border border-border bg-card p-4 sm:p-5">
        {err ? <p role="alert" className="rounded-lg bg-danger/12 px-3 py-2 text-sm text-danger">{t(err === "trop" ? "errorBusy" : "errorPool")}</p> : null}
        <label className="block space-y-1.5">
          <span className="text-sm font-semibold">{t("tournament")}</span>
          <input type="text" name="tournament" maxLength={60} autoComplete="off" className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus-visible:border-info focus-visible:outline-none" />
          <span className="block text-xs text-muted-foreground">{t("tournamentHint")}</span>
        </label>
        <ProfileChoice profiles={profiles} t={t} />
        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold">{t("mode")}</legend>
          <div className="flex flex-wrap gap-2">
            {TEAM_SIZES.map((n) => (
              <label key={n} className={chip}>
                <input type="radio" name="team" value={n} defaultChecked={n === 1} className="sr-only" />
                {n}v{n}
              </label>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">{t("modeHint")}</p>
        </fieldset>
        {/* Shown only for 2v2 and 3v3. */}
        <label className="hidden space-y-1.5 group-has-[input[name=team][value='2']:checked]/draft:block group-has-[input[name=team][value='3']:checked]/draft:block">
          <span className="text-sm font-semibold">{t("teamName")}</span>
          <input type="text" name="teamName" maxLength={40} autoComplete="off" className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus-visible:border-info focus-visible:outline-none" />
        </label>
        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold">{t("format")}</legend>
          <div className="flex flex-wrap gap-2">
            {FORMATS.map((f) => (
              <label key={f} className={chip}>
                <input type="radio" name="format" value={f} defaultChecked={f === 3} className="sr-only" />
                BO{f}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold">{t("civBansChoice")}</legend>
          <div className="flex flex-wrap gap-2">
            <label className={chip}>
              <input type="radio" name="civBans" value="auto" defaultChecked className="sr-only" />
              {t("civBansAuto")}
            </label>
            {CIV_BAN_CHOICES.map((n) => (
              <label key={n} className={chip}>
                <input type="radio" name="civBans" value={n} className="sr-only" />
                {n}
              </label>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">{t("civBansHint")}</p>
        </fieldset>
        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold">{t("timer")}</legend>
          <div className="flex flex-wrap gap-2">
            {TIMERS.map((s) => (
              <label key={s} className={chip}>
                <input type="radio" name="timer" value={s} defaultChecked={s === 60} className="sr-only" />
                {s ? t("seconds", { n: s }) : t("noTimer")}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold">{t("maps")}</legend>
          <p className="text-xs text-muted-foreground">{t("mapsHint")}</p>
          <DraftMapPicker maps={maps} ranked={[...ranked]} labels={mapLabels} />
        </fieldset>
        <button type="submit" className="w-full rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-on-brand transition-opacity hover:opacity-90 sm:w-auto">
          {t("create")}
        </button>
      </form>
      <section className="space-y-2" aria-labelledby="draft-mine">
        <h2 id="draft-mine" className="text-lg font-semibold">{t("myRooms")}</h2>
        {rooms.length ? (
          <FoldedList
            className="divide-y divide-border rounded-xl border border-border bg-card text-sm"
            first={3}
            more={(n) => t("moreRooms", { n })}
            items={rooms.map((r) => (
              <li key={r.id}>
                <Link href={`/aoe4/outils/draft/${r.id}`} className="flex min-h-11 items-center gap-3 px-4 py-2.5 hover:bg-muted/40">
                  <span className="font-semibold tabular-nums">BO{r.format}</span>
                  <span className="min-w-0 flex-1 truncate">{r.opponent ? t("vs", { name: r.opponent }) : t("waitingGuest")}</span>
                </Link>
              </li>
            ))}
          />
        ) : (
          <p className="text-sm text-muted-foreground">{t("noRooms")}</p>
        )}
      </section>
    </>
  );
}

/** Tournament draft between two 1DIFF accounts (Martin, 22/12). */
export default function DraftPage({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const t = useTranslations("Aoe4Draft");
  const error = searchParams.then((s) => s.erreur);
  return (
    <section className="space-y-5">
      <PageBand tone="aoe4" title={t("title")} />
      <p className="max-w-2xl text-muted-foreground">{t("lead")}</p>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted/30" aria-hidden />}>
        <Create error={error} />
      </Suspense>
      <details className="rounded-xl border border-border bg-card p-4 text-sm">
        <summary className="cursor-pointer font-semibold">{t("how")}</summary>
        <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-muted-foreground">
          <li>{t("how1")}</li>
          <li>{t("how2")}</li>
          <li>{t("how3")}</li>
          <li>{t("how4")}</li>
        </ol>
      </details>
    </section>
  );
}
