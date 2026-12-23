import { Link } from "@/i18n/navigation";
import { PageBand } from "@/components/common/page-band";
import { AOE4_NAV } from "@/games/aoe4/nav";
import { CardGrid } from "@/components/common/card-grid";
import { seoPage } from "@/core/site/seo";
import { BrainCircuit, Compass, Dices, Factory, Keyboard, Network, Swords, type LucideIcon } from "lucide-react";
import type { Messages } from "next-intl";
import { getTranslations } from "next-intl/server";

type Key = Exclude<keyof Messages["Aoe4Tools"], "title" | "alsoUseful">;

const NAV_TOOLS = AOE4_NAV.tabs.find((x) => x.label === "tools")?.links ?? [];

// Each tool has its icon and one of the brand colours (mockup « Gabarit commun »: tiles, not a list of links).
const TOOLS: { href: string; key: Key; icon: LucideIcon; tone: string }[] = [
  { href: "/aoe4/outils/simulateur", key: "simulateur", icon: Swords, tone: "text-danger bg-danger/12" },
  { href: "/aoe4/outils/production", key: "production", icon: Factory, tone: "text-teal-text bg-teal/12" },
  { href: "/aoe4/outils/quelle-civ", key: "civMatch", icon: Compass, tone: "text-teal-text bg-teal/12" },
  { href: "/aoe4/outils/quiz", key: "quiz", icon: BrainCircuit, tone: "text-mustard-text bg-mustard/12" },
  { href: "/aoe4/outils/raccourcis", key: "raccourcis", icon: Keyboard, tone: "text-pink bg-pink/12" },
  { href: "/aoe4/outils/draft", key: "draft", icon: Dices, tone: "text-brand bg-brand/12" },
  { href: "/aoe4/outils/tournoi", key: "tournament", icon: Network, tone: "text-mustard-text bg-mustard/12" },
];

/** Tools that live in other tabs (Meta, Learn): one line here, so the page lists exactly the Tools menu (audit 23/12). */
const ELSEWHERE: { href: string; key: Key }[] = [
  { href: "/aoe4/outils/cartes", key: "cartes" },
  { href: "/aoe4/outils/matchups", key: "matchups" },
  { href: "/aoe4/outils/compositions", key: "compositions" },
  { href: "/aoe4/outils/arbre", key: "arbre" },
  { href: "/aoe4/encyclopedie", key: "encyclopedia" },
  { href: "/aoe4/outils/meilleures-parties", key: "meilleuresParties" },
];

export const generateMetadata = () => seoPage("tools", "/aoe4/outils");

export default async function ToolsPage() {
  const t = await getTranslations("Aoe4Tools");
  return (
    <section className="space-y-6">
      <PageBand tone="aoe4" title={t("title")} />
      <CardGrid items={TOOLS.map(({ href, key, icon, tone }) => ({ href, icon, tone, since: NAV_TOOLS.find((l) => l.href === href)?.since, title: t(`${key}.title`), text: t(`${key}.text`) }))} />
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-muted-foreground">
        <span className="font-medium text-foreground">{t("alsoUseful")}</span>
        {ELSEWHERE.map(({ href, key }) => (
          <Link key={href} href={href} className="inline-flex min-h-8 items-center text-info-text hover:underline">
            {t(`${key}.title`)}
          </Link>
        ))}
      </p>
    </section>
  );
}
