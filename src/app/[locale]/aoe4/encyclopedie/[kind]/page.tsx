import { Link } from "@/i18n/navigation";
import { autoSeo } from "@/core/site/seo";
import { Autocomplete } from "@/components/common/autocomplete";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import type { Lang } from "@/i18n/format";
import { groupHint, groupLabel } from "@/games/aoe4/data/role-labels";
import { isKind, KINDS, type Kind } from "@/games/aoe4/data/catalog";
import { fold, getList } from "@/games/aoe4/data/encyclopedia";
import { DATA_CIVS } from "@/games/aoe4/data/civs";
import { orderedCivs } from "@/games/aoe4/data/civ-guide";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import { CivPicker } from "@/games/aoe4/components/civ-picker";
import { CivMarks } from "@/games/aoe4/components/civ-marks";
import { withParams } from "@/components/common/filter-links";

type Search = { civ?: string; q?: string };
const ROOT = "/aoe4/encyclopedie";

export function generateStaticParams() {
  return Object.keys(KINDS).map((kind) => ({ kind }));
}

export async function generateMetadata({ params }: PageProps<"/[locale]/aoe4/encyclopedie/[kind]">) {
  const { kind } = await params;
  const t = await getTranslations("Aoe4Enc");
  return autoSeo(`/aoe4/encyclopedie/${isKind(kind) ? kind : ""}`.replace(/\/$/, ""), isKind(kind) ? t("metaTitle", { kind: t(`kind${kind}`) }) : t("metaTitleHub"));
}

async function List({ kind, searchParams }: { kind: Kind; searchParams: Promise<Search> }) {
  const [sp, t, lang] = await Promise.all([searchParams, getTranslations("Aoe4Enc"), getLocale() as Promise<Lang>]);
  const civ = sp.civ && sp.civ in DATA_CIVS ? sp.civ : undefined;
  const q = sp.q?.trim() || undefined;
  const fq = q ? fold(q) : undefined;
  const path = `${ROOT}/${kind}`;
  const { items, groups } = await getList(kind);
  const shown = items.filter((i) => (!civ || i.civs.includes(civ)) && (!fq || fold(`${i.fr} ${i.en}`).includes(fq)));

  return (
    <>
      <CivPicker
        label={t("civ")}
        all={{ label: t("all"), href: withParams(path, { q }, { civ: undefined }), active: !civ }}
        choices={orderedCivs().map(({ guide, slug }) => ({
          key: slug,
          slug,
          label: civLabel(slug, lang),
          href: withParams(path, { q }, { civ: guide.code }),
          active: civ === guide.code,
        }))}
      />
      <form action={path} className="flex flex-wrap items-center gap-2" role="search">
        {civ && <input type="hidden" name="civ" value={civ} />}
        <Autocomplete
          source={kind}
          defaultValue={q}
          label={t("filterByName")}
          placeholder={t("filterPlaceholder")}
          className="min-w-0 flex-1 sm:max-w-xs"
          inputClassName="h-10 rounded-xl border border-border bg-card px-3 text-base sm:text-sm"
        />
        <button className="rounded-lg h-10 border border-border px-4 text-sm hover:bg-muted">{t("filter")}</button>
        <span className="text-sm text-muted-foreground">
          {shown.length} {t(`kindOne_${kind}`)}
          {civ ? t("forCiv", { civ: civLabel(DATA_CIVS[civ], lang) }) : ""}
        </span>
      </form>

      {groups.length > 3 && (
        <nav aria-label={t("groups")} className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {groups.map((g) => {
            const n = shown.filter((i) => i.group === g.id).length;
            return n ? (
              <a key={g.id} href={`#${g.id}`} className="text-muted-foreground hover:text-foreground">
                {groupLabel(g, lang)} <span className="tabular-nums">{n}</span>
              </a>
            ) : null;
          })}
        </nav>
      )}

      {groups.map((g) => {
        // Shared elements first (most civilizations), then the unique ones.
        const list = shown
          .filter((i) => i.group === g.id)
          .sort((a, b) => Number(a.civs.length < 4) - Number(b.civs.length < 4) || (lang === "en" ? a.en.localeCompare(b.en, "en") : a.fr.localeCompare(b.fr, "fr")));
        if (!list.length) return null;
        return (
          <section key={g.id} id={g.id} className="scroll-mt-24 space-y-3">
            <div className="flex flex-wrap items-baseline gap-x-3">
              <h2 className="text-lg">{groupLabel(g, lang)}</h2>
              <span className="score text-muted-foreground tabular-nums">{list.length}</span>
              {g.hint && <span className="text-sm text-muted-foreground">{groupHint(g, lang)}</span>}
            </div>
            <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((i) => (
                <li key={i.id}>
                  <Link
                    href={`${path}/${i.id}${civ ? `?civ=${civ}` : ""}`}
                    className="flex h-full items-center gap-3 rounded-xl border border-border bg-card p-2.5 hover:border-brand/60"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={i.icon} alt="" width={40} height={40} loading="lazy" className="size-10 shrink-0" />
                    <span className="min-w-0 flex-1 space-y-1">
                      <span className="block truncate font-medium">{lang === "en" ? i.en : i.fr}</span>
                      <CivMarks civs={i.civs} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      {!shown.length && <p className="text-muted-foreground">{t("noMatch")}</p>}
    </>
  );
}

export default async function KindPage({ params, searchParams }: PageProps<"/[locale]/aoe4/encyclopedie/[kind]">) {
  const { kind } = await params;
  if (!isKind(kind)) notFound();
  const t = await getTranslations("Aoe4Enc");
  return (
    <section className="space-y-5">
      <header className="space-y-2">
        <Link href={ROOT} className="text-sm text-muted-foreground hover:text-foreground">
          {t("back")}
        </Link>
        <h1>{t(`kind${kind}`)}</h1>
        <p className="text-muted-foreground">{t(`intro${kind}`)}</p>
      </header>
      <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("loading")}</p>}>
        <List kind={kind} searchParams={searchParams as Promise<Search>} />
      </Suspense>
    </section>
  );
}
