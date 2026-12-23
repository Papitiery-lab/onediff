import { Link } from "@/i18n/navigation";
import { seoPage } from "@/core/site/seo";
import { localRedirect } from "@/i18n/local-redirect";
import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import type { Lang } from "@/i18n/format";
import { groupLabel } from "@/games/aoe4/data/role-labels";
import { getCatalog, getTechnologies, UNIT_ROLES } from "@/games/aoe4/data/encyclopedia";
import { isKind } from "@/games/aoe4/data/catalog";
import { orderedCivs } from "@/games/aoe4/data/civ-guide";
import { CivPicker } from "@/games/aoe4/components/civ-picker";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import { EncyclopediaSearch } from "@/games/aoe4/components/encyclopedia-search";
import { generalTips } from "@/games/aoe4/tips";

export const generateMetadata = () => seoPage("encyclopedia", "/aoe4/encyclopedie");

const PATH = "/aoe4/encyclopedie";

const TOOLS: { key: "tier" | "builds" | "patches" | "matchups" | "sim" | "prod" | "compare" | "maps" | "tree"; href?: string }[] = [
  { key: "tree", href: "/aoe4/outils/arbre" },
  { key: "tier", href: "/aoe4/civilisations" },
  { key: "builds", href: "/aoe4/builds" },
  { key: "patches", href: "/aoe4/patchs" },
  { key: "matchups", href: "/aoe4/outils/matchups" },
  { key: "sim", href: "/aoe4/outils/simulateur" },
  { key: "prod", href: "/aoe4/outils/production" },
  { key: "compare" },
  { key: "maps", href: "/aoe4/outils/cartes" },
];

async function Overview() {
  const t = await getTranslations("Aoe4Enc");
  const lang = (await getLocale()) as Lang;
  const [units, buildings, techs] = await Promise.all([getCatalog("unites"), getCatalog("batiments"), getTechnologies()]);
  const tiles = [
    { kind: "unites", label: t("unitsLabel"), n: units.length, text: t("unitsText") },
    { kind: "batiments", label: t("buildingsLabel"), n: buildings.length, text: t("buildingsText") },
    { kind: "technologies", label: t("techLabel"), n: techs.items.length, text: t("techText") },
    { kind: "conseils", label: t("basicsLabel"), n: generalTips().length, text: t("basicsText") },
  ];
  const roles = UNIT_ROLES.map((r) => ({ ...r, n: units.filter((u) => u.group === r.id).length })).filter((r) => r.n > 0);

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_1fr]">
        {tiles.map((tile, i) => (
          <Link
            key={tile.kind}
            href={`${PATH}/${tile.kind}`}
            className={
              i === 0
                ? "featured-gold group flex flex-col justify-between gap-6 p-5"
                : "group flex flex-col justify-between gap-6 rounded-xl border border-border bg-card p-5 hover:border-brand/60"
            }
          >
            <span className="score text-4xl tabular-nums">{tile.n}</span>
            <span>
              <span className="block text-lg font-semibold group-hover:underline">{tile.label}</span>
              <span className={i === 0 ? "block text-sm opacity-80" : "block text-sm text-muted-foreground"}>{tile.text}</span>
            </span>
          </Link>
        ))}
      </div>

      <section className="space-y-3">
        <h2 className="text-lg">{t("rolesTitle")}</h2>
        <ul className="grid grid-cols-2 border-t border-l border-border sm:grid-cols-3 lg:grid-cols-5">
          {roles.map((r) => (
            <li key={r.id} className="border-r border-b border-border">
              <Link href={`${PATH}/unites#${r.id}`} className="flex items-baseline justify-between gap-2 px-3 py-3 text-sm hover:bg-muted">
                <span>{groupLabel(r, lang)}</span>
                <span className="score text-muted-foreground tabular-nums">{r.n}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

async function Civs() {
  const [t, lang] = await Promise.all([getTranslations("Aoe4Enc"), getLocale() as Promise<Lang>]);
  return (
    <section id="civilisations" className="scroll-mt-24 space-y-3">
      <h2 className="text-lg">{t("civsTitle")}</h2>
      <CivPicker
        label={t("civsTitle")}
        wrap
        choices={orderedCivs().map(({ slug, guide }) => ({
          key: slug,
          slug,
          label: civLabel(slug, lang),
          href: `${PATH}/civilisations/${slug}`,
          note: guide.variantOf ? t("variant") : undefined,
        }))}
      />
    </section>
  );
}

async function Tools() {
  const t = await getTranslations("Aoe4Enc");
  return (
    <section className="space-y-3">
      <h2 className="text-lg">{t("toolsTitle")}</h2>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {TOOLS.map((tool) => (
          <li key={tool.key}>
            {tool.href ? (
              <Link href={tool.href} className="block h-full rounded-xl border border-border bg-card p-3 hover:border-brand/60">
                <span className="block font-medium">{t(`tool.${tool.key}.label`)}</span>
                <span className="block text-sm text-muted-foreground">{t(`tool.${tool.key}.text`)}</span>
              </Link>
            ) : (
              <div className="rounded-xl h-full border border-dashed border-border p-3 text-muted-foreground">
                <span className="flex items-baseline justify-between gap-2">
                  <span className="font-medium">{t(`tool.${tool.key}.label`)}</span>
                  <span className="font-pixel text-xs uppercase">{t("soon")}</span>
                </span>
                <span className="block text-sm">{t(`tool.${tool.key}.text`)}</span>
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

async function LegacyRedirect({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  // Old links: /aoe4/encyclopedie?type=batiments&civ=fr&q=…
  const sp = await searchParams;
  if (isKind(sp.type) || sp.civ || sp.q) {
    const q = new URLSearchParams();
    if (sp.civ) q.set("civ", sp.civ);
    if (sp.q) q.set("q", sp.q);
    const s = q.toString();
    await localRedirect(`${PATH}/${isKind(sp.type) ? sp.type : "unites"}${s ? `?${s}` : ""}`);
  }
  return null;
}

export default async function EncyclopediaPage({ searchParams }: PageProps<"/[locale]/aoe4/encyclopedie">) {
  const t = await getTranslations("Aoe4Enc");
  return (
    <section className="space-y-8">
      <Suspense>
        <LegacyRedirect searchParams={searchParams as Promise<Record<string, string | undefined>>} />
      </Suspense>
      <header className="space-y-3">
        <h1>{t("title")}</h1>
        <EncyclopediaSearch />
      </header>
      <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("loading")}</p>}>
        <Overview />
      </Suspense>
      <Civs />
      <Tools />
      <p className="border-t border-border pt-4 text-xs text-muted-foreground">
        {t.rich("source", { link: (chunks) => <a href="https://data.aoe4world.com" className="text-brand-text hover:underline">{chunks}</a> })}
      </p>
    </section>
  );
}
