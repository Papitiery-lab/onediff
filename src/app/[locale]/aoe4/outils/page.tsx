import { cn } from "@/lib/utils";
import { seoPage } from "@/core/site/seo";
import { Link } from "@/i18n/navigation";
import { ArrowRight, BookOpen, BrainCircuit, Compass, Crown, Dices, Factory, GitBranch, Keyboard, Map, Swords, Trophy, Users, type LucideIcon } from "lucide-react";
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
];

export const generateMetadata = () => seoPage("tools", "/aoe4/outils");

export default async function ToolsPage() {
  const t = await getTranslations("Aoe4Tools");
  return (
    <section className="space-y-6">
      <h1 className="text-4xl font-semibold tracking-tight">{t("title")}</h1>
      <ul className="grid gap-4 sm:grid-cols-2">
        {TOOLS.map(({ href, key, icon: Icon, tone }, i) => (
          <li key={href}>
            <Link
              href={href}
              className={cn(
                "group block h-full rounded-xl border border-border bg-gradient-to-b from-muted/50 to-card p-5 transition-[border-color,transform] duration-150 hover:-translate-y-0.5 hover:border-info motion-reduce:hover:translate-y-0",
                i === 0 && "shadow-stack mr-2.5 mb-2.5",
              )}
            >
              <div className="flex items-center gap-3">
                <span className={cn("grid size-11 shrink-0 place-items-center rounded-xl", tone)}>
                  <Icon className="size-5" aria-hidden />
                </span>
                <h2 className="flex-1 text-lg font-semibold">{t(`${key}.title`)}</h2>
                <ArrowRight className="size-4 shrink-0 text-muted-foreground group-hover:text-info-text" />
              </div>
              <p className="mt-2 text-sm text-muted-foreground">{t(`${key}.text`)}</p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
