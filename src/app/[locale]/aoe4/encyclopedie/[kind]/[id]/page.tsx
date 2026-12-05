import { getLocale, getTranslations } from "next-intl/server";
import { seoMetadata } from "@/core/site/seo";
import { SubjectBackdrop } from "@/components/common/subject-backdrop";
import { PageSources } from "@/components/common/page-sources";
import { Link } from "@/i18n/navigation";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AGE_NAMES, getEntry, isKind, KINDS, type Costs, type Stage, type Kind, frenchName } from "@/games/aoe4/data/catalog";
import { DATA_CIVS } from "@/games/aoe4/data/civs";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import { getFandomPage } from "@/games/aoe4/fandom/client";
import { UnitSheet } from "@/games/aoe4/components/unit-sheet";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const RES: [keyof Costs, string][] = [
  ["food", "nourriture"],
  ["wood", "bois"],
  ["gold", "or"],
  ["stone", "pierre"],
  ["oliveoil", "huile"],
];

function cost(c?: Costs) {
  if (!c) return "—";
  const parts = RES.filter(([k]) => (c[k] ?? 0) > 0).map(([k, l]) => `${c[k]} ${l}`);
  return parts.length ? parts.join(", ") : "gratuit";
}

const num = (n: number) => n.toLocaleString("fr-FR", { maximumFractionDigits: 3 });

const ARMOR: Record<string, string> = { melee: "mêlée", ranged: "distance", fire: "feu" };
const WEAPON: Record<string, string> = { melee: "mêlée", ranged: "distance", siege: "siège", fire: "feu" };

function weapons(s: Stage) {
  if (!s.weapons.length) return "—";
  return s.weapons
    .map(
      (w) =>
        `${w.damage} (${WEAPON[w.type] ?? w.type})${w.speed ? `, toutes les ${num(w.speed)} s` : ""}${w.range?.max ? `, portée ${num(w.range.max)}` : ""}`,
    )
    .join(" ; ");
}


async function Sources({ wiki }: { wiki: Awaited<ReturnType<typeof getFandomPage>> }) {
  return (
    <>
      {wiki && (wiki.intro.length > 0 || wiki.tactics.length > 0 || wiki.changelog.length > 0) && (
        <details className="group max-w-3xl rounded-lg border border-foreground/20 p-4">
          <summary className="cursor-pointer font-medium">
            Article du wiki Fandom <span className="font-normal text-muted-foreground">(en anglais, pas de version française)</span>
          </summary>
          <div lang="en" className="mt-3 space-y-3 text-sm leading-relaxed text-muted-foreground">
            {wiki.intro.map((p, i) => (
              <p key={`i${i}`}>{p}</p>
            ))}
            {wiki.tactics.length > 0 && <h2 className="pt-2 text-base font-semibold text-foreground" lang="fr">Comment l&apos;utiliser</h2>}
            {wiki.tactics.map((p, i) => (
              <p key={`t${i}`}>{p}</p>
            ))}
            {wiki.changelog.length > 0 && <h2 className="pt-2 text-base font-semibold text-foreground" lang="fr">Historique des changements</h2>}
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
              Fandom,{" "}
              <a href="https://creativecommons.org/licenses/by-sa/3.0/deed.fr" className="underline underline-offset-2">
                CC BY-SA
              </a>
            </>
          ) : undefined
        }
      >
        Chiffres :{" "}
        <a href="https://data.aoe4world.com" className="underline underline-offset-2">
          data.aoe4world.com
        </a>{" "}
        (extraits des fichiers du jeu à chaque patch, licence MIT), avec les noms et descriptions officiels en français du jeu. Ils
        font foi en cas d&apos;écart avec le wiki.
      </PageSources>
      {wiki && (
        <PageSources>
          Article en anglais : «{" "}
          <a href={wiki.url} className="underline underline-offset-2">
            {wiki.title}
          </a>{" "}
          » du wiki Age of Empires sur Fandom
          {wiki.updatedAt ? `, modifié le ${new Date(wiki.updatedAt).toLocaleDateString("fr-FR", { dateStyle: "long" })}` : ""}, sous
          licence{" "}
          <a href="https://creativecommons.org/licenses/by-sa/3.0/deed.fr" className="underline underline-offset-2">
            CC BY-SA 3.0
          </a>
          .
        </PageSources>
      )}
    </>
  );
}

const KIND_EN: Record<Kind, string> = { unites: "unit", batiments: "building", technologies: "technology" };

export async function generateMetadata({ params }: PageProps<"/[locale]/aoe4/encyclopedie/[kind]/[id]">) {
  const { kind, id } = await params;
  const [locale, t] = await Promise.all([getLocale(), getTranslations("Seo")]);
  const path = `/aoe4/encyclopedie/${kind}/${id}`;
  const e = isKind(kind) ? await getEntry(kind, id).catch(() => null) : null;
  if (!isKind(kind) || !e) return seoMetadata({ path, locale, title: t("encyclopedia.title"), description: t("encyclopedia.description"), noindex: true });
  const en = locale === "en";
  const name = en ? (e.englishName ?? e.name) : e.name;
  const kindLabel = en ? KIND_EN[kind] : KINDS[kind].one.charAt(0).toUpperCase() + KINDS[kind].one.slice(1);
  return seoMetadata({ path, locale, title: t("entry.title", { name, kind: kindLabel }), description: t("entry.description", { name }) });
}

async function Fiche({ params, searchParams }: { params: Promise<{ kind: string; id: string }>; searchParams: Promise<{ civ?: string; age?: string }> }) {
  const { kind, id } = await params;
  const { civ } = await searchParams;
  if (!isKind(kind)) notFound();
  if (kind === "unites") {
    const sp = (await searchParams) as { civ?: string; age?: string };
    const [sheet, e] = await Promise.all([UnitSheet({ id, civ: sp.civ, age: sp.age }), getEntry(kind, id)]);
    if (!sheet || !e) notFound();
    return (
      <div className="space-y-6">
        {sheet}
        <Sources wiki={await getFandomPage(e.englishName ?? e.name)} />
        <SubjectBackdrop src={e.icon} />
      </div>
    );
  }
  const e = await getEntry(kind, id);
  if (!e) notFound();
  const english = e.englishName ?? e.name;
  const wiki = await getFandomPage(english);
  const title = frenchName(kind, e.id, e.name);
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
            {title !== english && <p className="text-sm text-muted-foreground">En anglais : {english}</p>}
            <p className="text-sm text-muted-foreground">
              {[e.category, e.unique ? "unique" : null, `à partir de l'${AGE_NAMES[e.minAge]?.replace(/^Âge /, "âge ") ?? "âge " + e.minAge}`]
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
              <p className="text-xs text-muted-foreground">Coût</p>
              <CardTitle className="text-base">{cost(e.stages[0].costs)}</CardTitle>
              {e.stages[0].costs.time > 0 && <p className="text-xs text-muted-foreground">{e.stages[0].costs.time} s de production</p>}
            </CardHeader>
          </Card>
        )}
        {e.speed !== undefined && (
          <Card size="sm">
            <CardHeader>
              <p className="text-xs text-muted-foreground">Vitesse</p>
              <CardTitle className="text-base tabular-nums">{num(e.speed)}</CardTitle>
            </CardHeader>
          </Card>
        )}
        {e.producedBy.length > 0 && (
          <Card size="sm">
            <CardHeader>
              <p className="text-xs text-muted-foreground">{kind === "technologies" ? "Recherchée dans" : "Produit par"}</p>
              <CardTitle className="text-base">{e.producedBy.join(", ")}</CardTitle>
            </CardHeader>
          </Card>
        )}
      </section>

      {showStats && (
        <Card>
          <CardHeader>
            <CardTitle>Statistiques par âge</CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Version</TableHead>
                  <TableHead className="text-right">PV</TableHead>
                  <TableHead>Attaque</TableHead>
                  <TableHead>Armure</TableHead>
                  <TableHead>Coût</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {e.stages.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell>
                      <span className="font-medium">{s.name}</span>
                      <span className="block text-xs text-muted-foreground">{AGE_NAMES[s.age]}</span>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{s.hitpoints ?? "—"}</TableCell>
                    <TableCell className="text-sm">{weapons(s)}</TableCell>
                    <TableCell className="text-sm">
                      {s.armor.length ? s.armor.map((a) => `${a.value} ${ARMOR[a.type] ?? a.type}`).join(", ") : "—"}
                    </TableCell>
                    <TableCell className="text-sm">{cost(s.costs)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Civilisations</h2>
        <p className="text-sm text-muted-foreground">
          {e.civs
            .map((c) => civLabel(DATA_CIVS[c] ?? c))
            .sort((a, b) => a.localeCompare(b, "fr"))
            .join(", ")}
          . Les valeurs peuvent varier selon la civilisation ; celles affichées sont les valeurs de base.
        </p>
      </section>

      <Sources wiki={wiki} />
      <SubjectBackdrop src={e.icon} />
    </article>
  );
}

export default function FichePage({ params, searchParams }: PageProps<"/[locale]/aoe4/encyclopedie/[kind]/[id]">) {
  return (
    <Suspense fallback={<p className="animate-pulse text-muted-foreground">Chargement…</p>}>
      <Fiche params={params} searchParams={searchParams as Promise<{ civ?: string; age?: string }>} />
    </Suspense>
  );
}
