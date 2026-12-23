import { pick } from "@/i18n/format";
import type { Lang } from "@/i18n/format";
import { Link } from "@/i18n/navigation";
import { seoMetadata } from "@/core/site/seo";
import { getLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { getDb, hasDatabase } from "@/core/db";
import { currentUser } from "@/core/account/current";
import { getUserBuild, isUserBuildId } from "@/games/aoe4/builds/user-builds";
import { CopyPlus, ExternalLink } from "lucide-react";
import { isFavorite } from "@/games/aoe4/builds/favorites";
import { economyPoints } from "@/games/aoe4/builds/economy";
import { BuildEconomy } from "@/games/aoe4/components/build-economy";
import { SendBuild } from "@/games/aoe4/components/send-build";
import { FavoriteButton, type FavoriteLabels } from "@/games/aoe4/components/favorite-button";
import { buildUrl, getBuild, type Aoe4GuidesError } from "@/games/aoe4/aoe4guides/client";
import { ageName } from "@/games/aoe4/data/catalog";
import { AGES, CIVS, civCodeLabel, isCivCode, mapLabel } from "@/games/aoe4/aoe4guides/civs";
import { buildStyle, styleLabel, styleOf } from "@/games/aoe4/aoe4guides/styles";
import { CivFlag } from "@/games/aoe4/components/civ-flag";
import { formatSeconds } from "@/games/aoe4/aoe4guides/rich-text";
import type { BuildSection, BuildStepDetail } from "@/games/aoe4/aoe4guides/types";
import { timerSteps } from "@/games/aoe4/aoe4guides/build-timer";
import { BuildTimer } from "@/games/aoe4/components/build-timer";
import { RichText, SourceCredit } from "@/games/aoe4/components/rich-text";
import { Card, CardContent } from "@/components/ui/card";
import { YouTubeEmbed } from "@/games/aoe4/components/youtube-embed";
import { watchUrl, youtubeId } from "@/games/aoe4/youtube/feed";
import { useLocale, useTranslations } from "next-intl";

function sectionTitle(s: BuildSection, lang: Lang) {
  const age = s.age ?? 0;
  if (lang === "en") {
    if (s.type === "ageUp") return ageName(age + 1, "en") ? `Advancing to the ${ageName(age + 1, "en")}` : "Age up";
    return ageName(age, "en") || "Steps";
  }
  if (s.type === "ageUp") return AGES[age + 1] ? `Passage à l'${AGES[age + 1].replace(/^Âge /, "âge ")}` : "Passage d'âge";
  return AGES[age] || "Étapes";
}

const PILL_EN: Record<string, string> = { food: "Food", wood: "Wood", gold: "Gold", stone: "Stone" };
const PILLS = [
  ["food", "Nourriture", "bg-res-food"],
  ["wood", "Bois", "bg-res-wood"],
  ["gold", "Or", "bg-res-gold"],
  ["stone", "Pierre", "bg-res-stone"],
] as const;

type PillKey = (typeof PILLS)[number][0];

/** A villager count on one resource: a colored square, then the number. Empty when the author left it blank. */
function Pill({ value, color, label }: { value?: string; color: string; label: string }) {
  const v = value?.trim();
  if (!v) return <span className="text-muted-foreground/40">·</span>;
  return (
    <span className="inline-flex items-center gap-1 tabular-nums" title={`${label}: ${v}`}>
      <span aria-hidden className={`inline-block size-2.5 ${color}`} />
      <span className="sr-only">{label} </span>
      {v}
    </span>
  );
}

function StepsTable({ steps, pills }: { steps: BuildStepDetail[]; pills: (typeof PILLS)[number][] }) {
  const t = useTranslations("Aoe4BuildPage");
  const lang = useLocale();
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="border-b border-border text-left font-pixel text-xs uppercase text-muted-foreground">
            <th scope="col" className="w-16 py-2 pr-3 font-normal">
              {t("time")}</th>
            {pills.map(([k, labelFr, color]) => {
              const label = lang === "en" ? PILL_EN[k] : labelFr;
              return (
              <th key={k} scope="col" className="w-12 py-2 pr-3 font-normal" title={label}>
                <span aria-hidden className={`inline-block size-2.5 ${color}`} />
                <span className="sr-only">{label}</span>
              </th>
              );
            })}
            <th scope="col" className="py-2 font-normal">
              {t("step")}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {steps.map((st, j) => {
            const empty = !st.description && pills.every(([k]) => !st[k as PillKey]?.trim());
            if (empty && st.gameplan)
              return (
                <tr key={j}>
                  <td colSpan={pills.length + 2} className="bg-brand/10 px-3 py-2">
                    <RichText html={st.gameplan} />
                  </td>
                </tr>
              );
            return (
              <tr key={j} className="align-top">
                <td className="py-2.5 pr-3 font-pixel text-xs text-brand-text tabular-nums">{st.time || ""}</td>
                {pills.map(([k, label, color]) => (
                  <td key={k} className="py-2.5 pr-3 text-xs">
                    <Pill value={st[k as PillKey]} color={color} label={label} />
                  </td>
                ))}
                <td lang="en" className="py-2 leading-7">
                  <RichText html={st.description} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** A build written in the 1DIFF editor, read at each visit (its author may have just changed it). */
async function userBuild(id: string) {
  await connection();
  const db = hasDatabase() ? await getDb() : null;
  return db ? getUserBuild(db, id).catch(() => null) : null;
}

/** The heart, read for the visitor alone: the build itself stays cached for everyone. */
async function FavoriteSlot({ id }: { id: string }) {
  await connection();
  const [c, t] = await Promise.all([currentUser().catch(() => null), getTranslations("Aoe4BuildPage")]);
  const on = c ? await isFavorite(c.db, c.user.id, id).catch(() => false) : false;
  const labels: FavoriteLabels = { add: t("favAdd"), remove: t("favRemove"), signin: t("favSignin"), limit: t("favLimit"), error: t("favError") };
  return <FavoriteButton id={id} on={on} signedIn={!!c} labels={labels} />;
}

async function Build({ params }: { params: Promise<{ id: string }> }) {
  const lang = (await getLocale()) as Lang;
  const tr = await getTranslations("Aoe4BuildPage");
  const { id } = await params;
  let b;
  // Its author sees an "edit" link.
  let mine = false;
  try {
    if (isUserBuildId(id)) {
      const own = await userBuild(id);
      if (!own) notFound();
      b = own;
      mine = (await currentUser())?.user.id === own.authorUid;
    } else b = await getBuild(id);
  } catch (e) {
    // The error crosses the cache boundary, so check its status rather than its class.
    const status = (e as Partial<Aoe4GuidesError>).status;
    if (status === 404 || status === 400) notFound();
    throw e;
  }
  const t = b.ageTimings ?? {};
  const videoId = youtubeId(b.video);
  const timings = [
    [pick(lang, "Féodal", "Feudal"), t.feudal],
    [pick(lang, "Château", "Castle"), t.castle],
    [pick(lang, "Impérial", "Imperial"), t.imperial],
  ].filter((x): x is [string, { t: number; e?: boolean }] => Boolean(x[1]));

  const usesStone = b.steps.some((sec) => sec.steps.some((st) => st.stone?.trim() && st.stone.trim() !== "0"));
  const pills = PILLS.filter(([k]) => k !== "stone" || usesStone);

  return (
    <article className="space-y-8">
      <header className="space-y-3">
        <Link href={`/aoe4/builds?civ=${b.civ ?? ""}`} className="text-sm text-muted-foreground hover:text-foreground">
          {tr("builds")}{" "}{civCodeLabel(b.civ, lang)}
        </Link>
        <h1 className="h1-sm">{b.title}</h1>
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
          {isCivCode(b.civ) ? (
            <Link href={`/aoe4/encyclopedie/civilisations/${CIVS[b.civ].slug}`} className="inline-flex min-h-6 items-center gap-2 font-medium text-foreground hover:text-brand-text">
              <CivFlag code={b.civ} />
              {civCodeLabel(b.civ, lang)}
            </Link>
          ) : (
            <CivFlag code={b.civ} />
          )}
          <span aria-hidden className={`inline-block size-3 ${styleOf(buildStyle(b)).swatch}`} />
          {[isCivCode(b.civ) ? null : civCodeLabel(b.civ, lang), styleLabel(buildStyle(b), lang), mapLabel(b.map, lang), b.season?.replace(/^Season/i, pick(lang, "Saison", "Season")), b.author && `${pick(lang, "par", "by")} ${b.author}`]
            .filter(Boolean)
            .join(" · ")}
        </p>
        {isUserBuildId(b.id) ? (
          <p className="text-sm text-muted-foreground">
            {tr("madeOn1diff")}{" "}
            {mine ? (
              <Link href={`/aoe4/builds/editeur?id=${b.id}`} className="font-medium text-brand-text hover:underline">{tr("editBuild")}</Link>
            ) : null}
            {b.remixOf ? (
              // The build it was copied from is named and linked (asked by aoe4guides for theirs).
              <span className="block">
                {tr("remixOf")}{" "}
                <Link href={`/aoe4/builds/${b.remixOf.id}`} className="font-medium text-brand-text hover:underline">{b.remixOf.title}</Link>
                {b.remixOf.author ? ` (${b.remixOf.author})` : ""}
              </span>
            ) : null}
          </p>
        ) : b.local ? (
          // Written on 1DIFF from the video: the creator and the video are the source.
          <p className="text-sm text-muted-foreground">
            {tr("fromVideo", { creator: b.creatorName ?? "" })}{" "}
            {videoId && (
              <a href={watchUrl(videoId)} className="inline-flex items-center gap-1 font-medium text-brand-text hover:underline">
                {tr("openOnYoutube")}{" "}<ExternalLink className="size-3" />
              </a>
            )}
          </p>
        ) : (
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <SourceCredit href={buildUrl(b.id)} label={tr("thisBuildOnAoe4guidesCom")} />
            <a href={buildUrl(b.id)} className="inline-flex items-center gap-1 text-sm font-medium text-brand-text hover:underline">
              {tr("seeTheFullGuide")}{" "}<ExternalLink className="size-3" />
            </a>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <Suspense fallback={<span className="inline-block h-11 w-28 animate-pulse rounded-lg bg-muted/40" aria-hidden />}>
            <FavoriteSlot id={b.id} />
          </Suspense>
          <Link href={`/aoe4/builds/editeur?depuis=${b.id}`} rel="nofollow" className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border px-3 text-sm font-semibold hover:border-info">
            <CopyPlus className="size-4" aria-hidden />
            {tr("remix")}
          </Link>
          <SendBuild title={b.title} label={tr("send")} copied={tr("sendCopied")} />
        </div>
      </header>

      {videoId && (
        <section aria-label={`${pick(lang, "Vidéo", "Video")}${b.creatorName ? ` ${pick(lang, "de", "by")} ${b.creatorName}` : ""}`} className="max-w-3xl space-y-2">
          <YouTubeEmbed id={videoId} title={b.title} playLabel={pick(lang, "Lire la vidéo", "Play the video")} />
          <p className="text-sm text-muted-foreground">
            {tr("video")}{b.creatorName ? ` ${pick(lang, "de", "by")} ${b.creatorName}` : ""} ·{" "}
            <a href={watchUrl(videoId)} className="inline-flex items-center gap-1 hover:text-foreground hover:underline">
              {tr("openOnYoutube")}{" "}<ExternalLink className="size-3" />
            </a>
          </p>
        </section>
      )}

      {timings.length > 0 && (
        <dl className="flex flex-wrap divide-x divide-border overflow-hidden rounded-lg border border-border">
          {timings.map(([label, v]) => (
            <div key={label} className="flex-1 px-5 py-4">
              <dt className="text-xs text-muted-foreground">{label}</dt>
              <dd className="score text-2xl tabular-nums">
                {formatSeconds(v.t)}
                {v.e && <span className="ml-1 text-xs font-normal text-muted-foreground">{tr("estimated")}</span>}
              </dd>
            </div>
          ))}
        </dl>
      )}

      <BuildEconomy
        points={economyPoints(b)}
        ages={timings.map(([label, v]) => ({ label, t: v.t }))}
        labels={{ food: pick(lang, "Nourriture", "Food"), wood: pick(lang, "Bois", "Wood"), gold: pick(lang, "Or", "Gold"), stone: pick(lang, "Pierre", "Stone") }}
        title={tr("economy")}
      />

      <BuildTimer steps={timerSteps(b)} />

      <p className="max-w-2xl text-sm text-muted-foreground">
        {b.local ? tr("localSteps") : tr("theStepsAreWrittenBy")}</p>

      {b.description && (
        <p lang={b.local ? "fr" : "en"} className="max-w-2xl whitespace-pre-line text-muted-foreground">
          {b.description}
        </p>
      )}

      {b.steps.filter((s) => s.steps.length > 0 || s.gameplan).map((s, i) => (
        <section key={i} className="space-y-2">
          <h2 className="text-lg font-semibold">{sectionTitle(s, lang)}</h2>
          {s.gameplan && (
            <p className="text-sm text-muted-foreground">
              <RichText html={s.gameplan} />
            </p>
          )}
          {s.steps.length > 0 && (
            <Card>
              <CardContent>
                <StepsTable steps={s.steps} pills={pills} />
              </CardContent>
            </Card>
          )}
        </section>
      ))}
    </article>
  );
}

export async function generateMetadata({ params }: PageProps<"/[locale]/aoe4/builds/[id]">) {
  const lang = (await getLocale()) as Lang;
  const { id } = await params;
  const [locale, t] = await Promise.all([getLocale(), getTranslations("Seo")]);
  const path = `/aoe4/builds/${id}`;
  // Players' own builds are reached by link only: never indexed, and no database read for the title.
  if (isUserBuildId(id)) return seoMetadata({ path, locale, title: t("builds.title"), description: t("builds.description"), noindex: true });
  const b = await getBuild(id).catch(() => null);
  if (!b) return seoMetadata({ path, locale, title: t("builds.title"), description: t("builds.description"), noindex: true });
  const values = { title: b.title, civ: civCodeLabel(b.civ, lang) };
  return seoMetadata({ path, locale, title: t("build.title", values), description: t("build.description", values) });
}

export default function BuildPage({ params }: PageProps<"/[locale]/aoe4/builds/[id]">) {
  const t = useTranslations("Aoe4BuildPage");
  return (
    <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("loadingBuild")}</p>}>
      <Build params={params} />
    </Suspense>
  );
}
