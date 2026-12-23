import { Suspense } from "react";
import { PageBand } from "@/components/common/page-band";
import { connection } from "next/server";
import { getLocale, getTranslations } from "next-intl/server";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { pageTitle } from "@/i18n/page-title";
import { currentUser } from "@/core/account/current";
import { CIVS, civCodeLabel, type CivCode } from "@/games/aoe4/aoe4guides/civs";
import { buildStyle, styleLabel } from "@/games/aoe4/aoe4guides/styles";
import { ageName } from "@/games/aoe4/data/catalog";
import { BuildEditor, type BuildEditorLabels } from "@/games/aoe4/components/build-editor";
import { CivFlag } from "@/games/aoe4/components/civ-flag";
import { isUserBuildId, myDraft, myUserBuilds, publicDraft, STRATEGIES, type BuildDraft } from "@/games/aoe4/builds/user-builds";
import { anyBuild } from "@/games/aoe4/builds/any-build";
import { buildIdFrom } from "@/games/aoe4/builds/favorites";
import { draftFromBuild } from "@/games/aoe4/builds/import";
import { getDb, hasDatabase } from "@/core/db";

export const generateMetadata = pageTitle("buildEditor", { path: "/aoe4/builds/editeur" });

const LABELS = [
  "name", "civ", "pickCiv", "style", "noStyle", "description", "video", "videoHint", "steps", "time", "villagers", "food", "wood", "gold", "stone",
  "what", "whatPlaceholder", "addStep", "addBelow", "duplicate", "remove", "up", "down", "more", "nextAge", "prevAge", "save", "saved", "view", "delete",
  "confirmDelete", "errorInvalid", "errorLimit", "errorSignin", "errorBusy", "errorNotFound", "stepN", "localDraft", "icons", "iconsSearch", "iconsPickCiv",
  "iconsNone", "iconsResources", "iconsLandmarks", "iconsUnits", "iconsBuildings", "iconsTechnologies", "iconsLoading", "import", "importFile", "importPaste", "importPasteGo", "importBad",
  "importReplace", "export", "keys", "copyOf", "needs", "needName", "needCiv", "needStep",
] as const;

/** The lines of a build to copy: a build of the editor keeps its pictures, any other gives its words. */
async function copyOf(id: string, suffix: string): Promise<BuildDraft | null> {
  const db = hasDatabase() ? await getDb().catch(() => null) : null;
  const b = await anyBuild(db, id);
  if (!b) return null;
  const stored = db && isUserBuildId(id) ? await publicDraft(db, id).catch(() => null) : null;
  const d = stored ?? draftFromBuild(b);
  return { ...d, title: `${d.title} ${suffix}`.slice(0, 80), remixOf: { id, title: b.title, ...(b.author ? { author: b.author } : {}) } };
}

/** The editor (a new build, or one of the player's own with ?id=) and the player's builds. Read per request. */
async function Editor({ searchParams }: { searchParams: Promise<{ id?: string; depuis?: string }> }) {
  await connection();
  const [{ id, depuis }, locale, t, c] = await Promise.all([searchParams, getLocale(), getTranslations("Aoe4BuildEditor"), currentUser()]);
  const lang = locale === "en" ? "en" : "fr";
  const [own, list] = c ? await Promise.all([id ? myDraft(c.db, c.user.id, id).catch(() => null) : null, myUserBuilds(c.db, c.user.id).catch(() => null)]) : [null, []];
  // A list that could not be read is said so: an empty list read as "my builds are gone" (23/12).
  const mine = list ?? [];
  // ?depuis= starts a new build from an existing one (a copy to change): its lines, and the build it comes from.
  const from = !own && depuis && buildIdFrom(depuis) ? await copyOf(buildIdFrom(depuis)!, t("copySuffix")) : null;
  const initial = own ?? from;
  const labels = Object.fromEntries(LABELS.map((k) => [k, t.raw(k) as string])) as BuildEditorLabels;
  const civs = (Object.keys(CIVS) as CivCode[]).map((code) => ({ code, label: civCodeLabel(code, lang) })).sort((a, b) => a.label.localeCompare(b.label, lang));
  // The editor's styles carry the names the builds page shows for them.
  const strategies = Object.fromEntries(STRATEGIES.map((x) => [x, styleLabel(buildStyle({ strategy: x }), lang)]));
  const editing = own && id ? id : null;
  return (
    <>
      <BuildEditor
        key={editing ?? (from ? `from-${from.remixOf?.id}` : "new")}
        id={editing}
        initial={initial}
        civs={civs}
        ages={[1, 2, 3, 4].reduce<string[]>((a, n) => ((a[n] = ageName(n, lang)), a), [""])}
        strategies={strategies}
        labels={labels}
        signedIn={!!c}
        lang={lang}
      />
      {c ? (
        <section className="space-y-2" aria-labelledby="my-builds">
          <div className="flex items-center justify-between gap-2">
            <h2 id="my-builds" className="text-lg font-semibold">{t("mine")}</h2>
            {editing ? <Link href="/aoe4/builds/editeur" className="text-sm font-semibold text-info-text underline underline-offset-4">{t("newBuild")}</Link> : null}
          </div>
          {mine.length ? (
            <ul className="divide-y divide-border rounded-xl border border-border bg-card text-sm">
              {mine.map((b) => (
                <li key={b.id} className="flex items-center gap-3 px-4 py-2.5">
                  <CivFlag code={b.civ} />
                  <Link href={`/aoe4/builds/${b.id}`} className="min-w-0 flex-1 truncate font-medium hover:underline">{b.title}</Link>
                  <Link href={`/aoe4/builds/editeur?id=${b.id}`} className="shrink-0 font-semibold text-info-text underline underline-offset-4">{t("edit")}</Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">{list ? t("noneFor", { name: c.user.name }) : t("listError")}</p>
          )}
        </section>
      ) : null}
    </>
  );
}

/** AoE IV build editor (benchmark 22/12, Martin). */
export default function BuildEditorPage({ searchParams }: { searchParams: Promise<{ id?: string; depuis?: string }> }) {
  const t = useTranslations("Aoe4BuildEditor");
  return (
    <section className="mx-auto max-w-3xl space-y-5">
      <PageBand tone="aoe4" title={t("title")} />
      <p className="text-muted-foreground">{t("lead")}</p>
      <Suspense fallback={<div className="h-[40rem] animate-pulse rounded-xl bg-muted/30" aria-hidden />}>
        <Editor searchParams={searchParams} />
      </Suspense>
    </section>
  );
}
