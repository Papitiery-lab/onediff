import { CardGrid } from "@/components/common/card-grid";
import { seoPage } from "@/core/site/seo";
import { BookOpen, BrainCircuit, Compass, Crown, Dices, Factory, GitBranch, Keyboard, Map, Network, Swords, Trophy, Users, type LucideIcon } from "lucide-react";
import type { Messages } from "next-intl";
import { getTranslations } from "next-intl/server";

type Key = Exclude<keyof Messages["Aoe4Tools"], "title">;

/** The encyclopedia lives with the tools (feedback from a tester, 05/12). */
// Each tool has its icon and one of the brand colours (mockup « Gabarit commun »: tiles, not a list of links).
const TOOLS: { href: string; key: Key; icon: LucideIcon; tone: string }[] = [
  { href: "/aoe4/encyclopedie", key: "encyclopedia", icon: BookOpen, tone: "text-brand bg-brand/12" },
  { href: "/aoe4/outils/arbre", key: "arbre", icon: GitBranch, tone: "text-mustard-text bg-mustard/12" },
  { href: "/aoe4/outils/compositions", key: "compositions", icon: Users, tone: "text-teal-text bg-teal/12" },
  { href: "/aoe4/outils/matchups", key: "matchups", icon: Crown, tone: "text-pink bg-pink/12" },
  { href: "/aoe4/outils/simulateur", key: "simulateur", icon: Swords, tone: "text-danger bg-danger/12" },
  { href: "/aoe4/outils/production", key: "production", icon: Factory, tone: "text-teal-text bg-teal/12" },
  { href: "/aoe4/outils/cartes", key: "cartes", icon: Map, tone: "text-info-text bg-info/12" },
  { href: "/aoe4/outils/meilleures-parties", key: "meilleuresParties", icon: Trophy, tone: "text-mustard-text bg-mustard/12" },
  { href: "/aoe4/outils/raccourcis", key: "raccourcis", icon: Keyboard, tone: "text-pink bg-pink/12" },
  { href: "/aoe4/outils/quelle-civ", key: "civMatch", icon: Compass, tone: "text-teal-text bg-teal/12" },
  { href: "/aoe4/outils/quiz", key: "quiz", icon: BrainCircuit, tone: "text-mustard-text bg-mustard/12" },
  { href: "/aoe4/outils/draft", key: "draft", icon: Dices, tone: "text-brand bg-brand/12" },
  { href: "/aoe4/outils/tournoi", key: "tournament", icon: Network, tone: "text-mustard-text bg-mustard/12" },
];

export const generateMetadata = () => seoPage("tools", "/aoe4/outils");

export default async function ToolsPage() {
  const t = await getTranslations("Aoe4Tools");
  return (
    <section className="space-y-6">
      <h1 className="text-4xl font-semibold tracking-tight">{t("title")}</h1>
      <CardGrid items={TOOLS.map(({ href, key, icon, tone }) => ({ href, icon, tone, title: t(`${key}.title`), text: t(`${key}.text`) }))} />
    </section>
  );
}
