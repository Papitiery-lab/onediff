import { pick } from "@/i18n/format";
import { getLocale, getTranslations } from "next-intl/server";
import { seoMetadata } from "@/core/site/seo";
import { SubjectBackdrop } from "@/components/common/subject-backdrop";
import { PageSources } from "@/components/common/page-sources";
import { Link } from "@/i18n/navigation";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ageName, getEntry, isKind, KINDS, type Costs, type Stage, frenchName } from "@/games/aoe4/data/catalog";
import { DATA_CIVS } from "@/games/aoe4/data/civs";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import { getFandomPage } from "@/games/aoe4/fandom/client";
import { UnitSheet, unitFights } from "@/games/aoe4/components/unit-sheet";
import { entrySeo } from "@/games/aoe4/data/entry-seo";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useTranslations } from "next-intl";
import type { Lang } from "@/i18n/format";
import { intlLocale } from "@/i18n/format";

const RES: [keyof Costs, string, string][] = [
  ["food", "nourriture", "food"],
  ["wood", "bois", "wood"],
  ["gold", "or", "gold"],
  ["stone", "pierre", "stone"],
  ["oliveoil", "huile", "olive oil"],
];

function cost(c: Costs | undefined, lang: string) {
  if (!c) return "—";
  const parts = RES.filter(([k]) => (c[k] ?? 0) > 0).map(([k, fr, en]) => `${c[k]} ${pick(lang, fr, en)}`);
  return parts.length ? parts.join(", ") : pick(lang, "gratuit", "free");
}

const num = (n: number, lang: string) => n.toLocaleString(lang === "en" ? "en-GB" : "fr-FR", { maximumFractionDigits: 3 });

const ARMOR = (lang: string): Record<string, string> => ({ melee: pick(lang, "mêlée", "melee"), ranged: pick(lang, "distance", "ranged"), fire: pick(lang, "feu", "fire") });
const WEAPON = (lang: string): Record<string, string> => ({ melee: pick(lang, "mêlée", "melee"), ranged: pick(lang, "distance", "ranged"), siege: pick(lang, "siège", "siege"), fire: pick(lang, "feu", "fire") });

function weapons(s: Stage, lang: string) {
  if (!s.weapons.length) return "—";
  return s.weapons
    .map(
      (w) =>
        `${w.damage} (${WEAPON(lang)[w.type] ?? w.type})${w.speed ? `, ${pick(lang, "toutes les", "every")} ${num(w.speed, lang)} s` : ""}${w.range?.max ? `, ${pick(lang, "portée", "range")} ${num(w.range.max, lang)}` : ""}`,
    )
    .join(" ; ");
}


async function Sources({ wiki }: { wiki: Awaited<ReturnType<typeof getFandomPage>> }) {
  const lang = (await getLocale()) as Lang;
  const t = await getTranslations("Aoe4EncEntry");
  return (
    <>
      {wiki && (wiki.intro.length > 0 || wiki.tactics.length > 0 || wiki.changelog.length > 0) && (
        <details className="group max-w-3xl rounded-lg border border-foreground/20 p-4">
          <summary className="cursor-pointer font-medium">
            {t("fandomWikiArticle")}{" "}<span className="font-normal text-muted-foreground">{t("inEnglish")}</span>
          </summary>
          <div lang="en" className="mt-3 space-y-3 text-sm leading-relaxed text-muted-foreground">
            {wiki.intro.map((p, i) => (
              <p key={`i${i}`}>{p}</p>
            ))}
            {wiki.tactics.length > 0 && <h2 className="pt-2 text-base font-semibold text-foreground" lang="fr">{t("howToUseIt")}</h2>}
            {wiki.tactics.map((p, i) => (
              <p key={`t${i}`}>{p}</p>
            ))}
            {wiki.changelog.length > 0 && <h2 className="pt-2 text-base font-semibold text-foreground" lang="fr">{t("changeHistory")}</h2>}
            {wiki.changelog.length > 0 && (
              <ul className="space-y-2">
                {wiki.changelog.map((c, i) => (
                  <li key={i}>{c}</li>
                ))}
              </ul>
            )}
          </div>
        </details>
      )}

      <PageSources
        summary={
          wiki ? (
            <>
              {t("fandom")}{" "}
              <a href="https://creativecommons.org/licenses/by-sa/3.0/deed.fr" className="underline underline-offset-2">
                CC BY-SA
              </a>
            </>
          ) : undefined
        }
      >
        {t("figures")}{" "}
        <a href="https://data.aoe4world.com" className="underline underline-offset-2">
          data.aoe4world.com
        </a>{" "}
        {t("extractedFromTheGameFiles")}</PageSources>
      {wiki && (
        <PageSources>
          {t("articleInEnglish")}{" "}
          <a href={wiki.url} className="underline underline-offset-2">
            {wiki.title}
          </a>{" "}
          {t("fromTheAgeOfEmpires")}{wiki.updatedAt ? t("modifiedOn", { date: new Date(wiki.updatedAt).toLocaleDateString(intlLocale(lang), { dateStyle: "long" }) }) : ""}{t("underLicence")}{" "}
          <a href="https://creativecommons.org/licenses/by-sa/3.0/deed.fr" className="underline underline-offset-2">
            CC BY-SA 3.0
          </a>
          .
        </PageSources>
      )}
    </>
  );
}


export async function generateMetadata({ params, searchParams }: PageProps<"/[locale]/aoe4/encyclopedie/[kind]/[id]">) {
  const { kind, id } = await params;
  // "?civ=ot" and "?age=3" show the same sheet for one civilization or age: search engines listed each as its own page
  // (Search Console 16/12: 15 to 34 impressions each, split from the main sheet). Only the plain address is indexed.
  const { civ, age, vs } = (await searchParams) as { civ?: string; age?: string; vs?: string };
  const [locale, t] = await Promise.all([getLocale(), getTranslations("Seo")]);
  const path = `/aoe4/encyclopedie/${kind}/${id}`;
  const e = isKind(kind) ? await getEntry(kind, id, locale === "en" ? "en" : "fr").catch(() => null) : null;
  if (!isKind(kind) || !e) return seoMetadata({ path, locale, title: t("encyclopedia.title"), description: t("encyclopedia.description"), noindex: true });
  const en = locale === "en";
  const name = en ? (e.englishName ?? e.name) : e.name;
  const fights = kind === "unites" ? await unitFights(id, en ? "en" : "fr").catch(() => null) : null;
  const { title, description } = entrySeo(kind, e, name, en ? "en" : "fr", fights);
  return seoMetadata({ path, locale, title, description, noindex: Boolean(civ || age || vs) });
}

async function Fiche({ params, searchParams }: { params: Promise<{ kind: string; id: string }>; searchParams: Promise<{ civ?: string; age?: string }> }) {
  const lang = (await getLocale()) as Lang;
  const t = await getTranslations("Aoe4EncEntry");
  const { kind, id } = await params;
  const { civ } = await searchParams;
  if (!isKind(kind)) notFound();
  if (kind === "unites") {
    const sp = (await searchParams) as { civ?: string; age?: string; vs?: string };
    const [sheet, e] = await Promise.all([UnitSheet({ id, civ: sp.civ, age: sp.age, vs: sp.vs }), getEntry(kind, id, lang)]);
    if (!sheet || !e) notFound();
    return (
      <div className="space-y-6">
        {sheet}
        <Sources wiki={await getFandomPage(e.englishName ?? e.name)} />
        <SubjectBackdrop src={e.icon} />
      </div>
    );
  }
  const e = await getEntry(kind, id, lang);
  if (!e) notFound();
  const english = e.englishName ?? e.name;
  const wiki = await getFandomPage(english);
  const french = frenchName(kind, e.id, e.name);
  const title = lang === "en" ? english : french;
  const other = lang === "en" ? french : english;
  const showStats = e.stages.some((s) => s.hitpoints || s.weapons.length);

  return (
    <article className="space-y-6">
      <header className="space-y-3">
        <Link href={`/aoe4/encyclopedie/${kind}${civ ? `?civ=${civ}` : ""}`} className="text-sm text-muted-foreground hover:text-foreground">
          ← {KINDS[kind].label}
        </Link>
        <div className="flex items-center gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={e.icon} alt="" width={64} height={64} className="size-16 rounded-lg" />
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
            {title !== other && <p className="text-sm text-muted-foreground">{t(lang === "en" ? "inFrench" : "inEnglish")}{" "}{other}</p>}
            <p className="text-sm text-muted-foreground">
              {[e.category, e.unique ? (lang === "en" ? "unique" : "unique") : null, (lang === "en" ? `from the ${ageName(e.minAge, "en")}` : `à partir de l'${ageName(e.minAge)?.replace(/^Âge /, "âge ") || "âge " + e.minAge}`)]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>
        </div>
      </header>

      {e.description && (
        <section className="max-w-3xl leading-relaxed">
          <p className="whitespace-pre-line">{e.description}</p>
        </section>
      )}

      <section className="grid gap-3 sm:grid-cols-3">
        {e.stages[0]?.costs && (
          <Card size="sm">
            <CardHeader>
              <p className="text-xs text-muted-foreground">{t("cost")}</p>
              <CardTitle className="text-base">{cost(e.stages[0].costs, lang)}</CardTitle>
              {e.stages[0].costs.time > 0 && <p className="text-xs text-muted-foreground">{e.stages[0].costs.time} {t("sToProduce")}</p>}
            </CardHeader>
          </Card>
        )}
        {e.speed !== undefined && (
          <Card size="sm">
            <CardHeader>
              <p className="text-xs text-muted-foreground">{t("speed")}</p>
              <CardTitle className="text-base tabular-nums">{num(e.speed, lang)}</CardTitle>
            </CardHeader>
          </Card>
        )}
        {e.producedBy.length > 0 && (
          <Card size="sm">
            <CardHeader>
              <p className="text-xs text-muted-foreground">{kind === "technologies" ? pick(lang, "Recherchée dans", "Researched at") : pick(lang, "Produit par", "Produced at")}</p>
              <CardTitle className="text-base">{e.producedBy.join(", ")}</CardTitle>
            </CardHeader>
          </Card>
        )}
      </section>

      {showStats && (
        <Card>
          <CardHeader>
            <CardTitle>{t("statsByAge")}</CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("version")}</TableHead>
                  <TableHead className="text-right">{t("hp")}</TableHead>
                  <TableHead>{t("attack")}</TableHead>
                  <TableHead>{t("armor")}</TableHead>
                  <TableHead>{t("cost")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {e.stages.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell>
                      <span className="font-medium">{s.name}</span>
                      <span className="block text-xs text-muted-foreground">{ageName(s.age, lang)}</span>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{s.hitpoints ?? "—"}</TableCell>
                    <TableCell className="text-sm">{weapons(s, lang)}</TableCell>
                    <TableCell className="text-sm">
                      {s.armor.length ? s.armor.map((a) => `${a.value} ${ARMOR(lang)[a.type] ?? a.type}`).join(", ") : "—"}
                    </TableCell>
                    <TableCell className="text-sm">{cost(s.costs, lang)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">{t("civilizations")}</h2>
        <p className="text-sm text-muted-foreground">
          {e.civs
            .map((c) => civLabel(DATA_CIVS[c] ?? c, lang))
            .sort((a, b) => a.localeCompare(b, "fr"))
            .join(", ")}
          {t("valuesCanVaryByCivilization")}</p>
      </section>

      <Sources wiki={wiki} />
      <SubjectBackdrop src={e.icon} />
    </article>
  );
}

export default function FichePage({ params, searchParams }: PageProps<"/[locale]/aoe4/encyclopedie/[kind]/[id]">) {
  const t = useTranslations("Aoe4EncEntry");
  return (
    <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("loading")}</p>}>
      <Fiche params={params} searchParams={searchParams as Promise<{ civ?: string; age?: string }>} />
    </Suspense>
  );
}
