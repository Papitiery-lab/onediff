import { Suspense } from "react";
import { PageBand } from "@/components/common/page-band";
import { connection } from "next/server";
import { getLocale, getTranslations } from "next-intl/server";
import { useTranslations } from "next-intl";
import { pageTitle } from "@/i18n/page-title";
import { Link } from "@/i18n/navigation";
import { currentUser } from "@/core/account/current";
import { CIV_BAN_CHOICES, FORMATS, TEAM_SIZES } from "@/games/aoe4/draft/engine";
import { DraftMapPicker, type MapPickerLabels } from "@/games/aoe4/components/draft-map-picker";
import { draftMaps, rankedMaps } from "@/games/aoe4/draft/pools";
import { KINDS } from "@/games/aoe4/tourney/engine";
import { myTourneys } from "@/games/aoe4/tourney/store";

export const generateMetadata = pageTitle("tournament", { path: "/aoe4/outils/tournoi" });

const TIMERS = [0, 30, 60, 90, 120];
const chip =
  "cursor-pointer rounded-lg border border-border bg-card px-3 py-2 text-sm font-medium tabular-nums transition-colors hover:border-info has-[:checked]:border-brand has-[:checked]:bg-brand/12 has-[:checked]:text-foreground has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-info";
const field = "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus-visible:border-info focus-visible:outline-none";
/** Shown only while the format it belongs to is ticked. */
const only = {
  single: "hidden group-has-[input[name=kind][value=single]:checked]/t:block",
  groups: "hidden group-has-[input[name=kind][value=groups]:checked]/t:block",
  swiss: "hidden group-has-[input[name=kind][value=swiss]:checked]/t:block",
  knockout: "hidden group-has-[input[name=kind][value=single]:checked]/t:block group-has-[input[name=kind][value=groups]:checked]/t:block",
};

/** The form, or the sign-in prompt; then the player's tournaments. Read per request (it depends on the account). */
async function Create({ error }: { error: Promise<string | undefined> }) {
  await connection();
  const [c, err, lang, t, td] = await Promise.all([currentUser(), error, getLocale(), getTranslations("Aoe4Tourney"), getTranslations("Aoe4Draft")]);
  if (!c) {
    return (
      <p className="rounded-xl border border-border bg-card p-5 text-sm">
        {t("signIn")}{" "}
        <Link href="/compte" className="font-semibold text-info-text underline underline-offset-4">{td("signInLink")}</Link>
      </p>
    );
  }
  const [maps, ranked, mine] = [draftMaps(lang === "en" ? "en" : "fr"), new Set(await rankedMaps()), await myTourneys(c.db, c.user.id).catch(() => [])];
  const mapLabels = Object.fromEntries((["all", "land", "hybrid", "water", "checkAll", "uncheckAll", "ranked"] as const).map((k) => [k, td(`map_${k}`)])) as MapPickerLabels;
  const { createTournament } = await import("./actions");
  return (
    <>
      <form action={createTournament} className="group/t space-y-5 rounded-xl border border-border bg-card p-4 sm:p-5">
        {err ? <p role="alert" className="rounded-lg bg-danger/12 px-3 py-2 text-sm text-danger">{t(err === "trop" ? "errorTooMany" : "errorOptions")}</p> : null}
        <label className="block space-y-1.5">
          <span className="text-sm font-semibold">{t("name")}</span>
          <input type="text" name="name" required maxLength={60} autoComplete="off" className={field} />
        </label>
        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold">{t("kind")}</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {KINDS.map((k) => (
              <label key={k} className={`${chip} block`}>
                <input type="radio" name="kind" value={k} defaultChecked={k === "single"} className="sr-only" />
                <span className="block">{t(`kinds.${k}.name`)}</span>
                <span className="mt-0.5 block text-xs font-normal text-muted-foreground">{t(`kinds.${k}.text`)}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <label className={`${only.knockout} flex items-center gap-2 text-sm`}>
          <input type="checkbox" name="thirdPlace" value="1" className="size-4 accent-[var(--brand)]" /> {t("thirdPlace")}
        </label>
        <div className={`${only.groups} space-y-3`}>
          <label className="block space-y-1.5">
            <span className="text-sm font-semibold">{t("groupCount")}</span>
            <input type="number" name="groups" min={1} max={16} inputMode="numeric" placeholder={t("auto")} className={`${field} sm:w-40`} />
            <span className="block text-xs text-muted-foreground">{t("groupCountHint")}</span>
          </label>
          <fieldset className="space-y-2">
            <legend className="text-sm font-semibold">{t("qualify")}</legend>
            <div className="flex flex-wrap gap-2">
              {[1, 2].map((n) => (
                <label key={n} className={chip}>
                  <input type="radio" name="qualify" value={n} defaultChecked={n === 2} className="sr-only" />
                  {n}
                </label>
              ))}
            </div>
          </fieldset>
        </div>
        <label className={`${only.swiss} space-y-1.5`}>
          <span className="block text-sm font-semibold">{t("swissRounds")}</span>
          <input type="number" name="rounds" min={1} max={9} inputMode="numeric" placeholder={t("auto")} className={`${field} sm:w-40`} />
          <span className="block text-xs text-muted-foreground">{t("swissRoundsHint")}</span>
        </label>
        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold">{td("mode")}</legend>
          <div className="flex flex-wrap gap-2">
            {TEAM_SIZES.map((n) => (
              <label key={n} className={chip}>
                <input type="radio" name="team" value={n} defaultChecked={n === 1} className="sr-only" />
                {n}v{n}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold">{t("matchFormat")}</legend>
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
          <legend className="text-sm font-semibold">{t("finalFormat")}</legend>
          <div className="flex flex-wrap gap-2">
            <label className={chip}>
              <input type="radio" name="finalFormat" value="" defaultChecked className="sr-only" />
              {t("same")}
            </label>
            {FORMATS.filter((f) => f > 1).map((f) => (
              <label key={f} className={chip}>
                <input type="radio" name="finalFormat" value={f} className="sr-only" />
                BO{f}
              </label>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">{t("finalFormatHint")}</p>
        </fieldset>
        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold">{td("civBansChoice")}</legend>
          <div className="flex flex-wrap gap-2">
            <label className={chip}>
              <input type="radio" name="civBans" value="auto" defaultChecked className="sr-only" />
              {td("civBansAuto")}
            </label>
            {CIV_BAN_CHOICES.map((n) => (
              <label key={n} className={chip}>
                <input type="radio" name="civBans" value={n} className="sr-only" />
                {n}
              </label>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">{td("civBansHint")}</p>
        </fieldset>
        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold">{td("timer")}</legend>
          <div className="flex flex-wrap gap-2">
            {TIMERS.map((s) => (
              <label key={s} className={chip}>
                <input type="radio" name="timer" value={s} defaultChecked={s === 60} className="sr-only" />
                {s ? td("seconds", { n: s }) : td("noTimer")}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold">{td("maps")}</legend>
          <p className="text-xs text-muted-foreground">{t("mapsHint")}</p>
          <DraftMapPicker maps={maps} ranked={[...ranked]} labels={mapLabels} />
        </fieldset>
        <button type="submit" className="w-full rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-on-brand transition-opacity hover:opacity-90 sm:w-auto">
          {t("create")}
        </button>
      </form>
      <section className="space-y-2" aria-labelledby="tourney-mine">
        <h2 id="tourney-mine" className="text-lg font-semibold">{t("mine")}</h2>
        {mine.length ? (
          <ul className="divide-y divide-border rounded-xl border border-border bg-card text-sm">
            {mine.map((x) => (
              <li key={x.id}>
                <Link href={`/aoe4/outils/tournoi/${x.id}`} className="flex items-center gap-3 px-4 py-2.5 hover:bg-muted/40">
                  <span className="min-w-0 flex-1 truncate font-semibold">{x.name}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {t(`kinds.${x.kind}.name`)} · {t("entrantCount", { n: x.entrants })} · {t(x.started ? "running" : "open")}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">{t("noneMine")}</p>
        )}
      </section>
    </>
  );
}

/** Tournament maker (Martin, 22/12): a format, registrations, and trees filled by the draft rooms' scores. */
export default function TournamentHome({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const t = useTranslations("Aoe4Tourney");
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
