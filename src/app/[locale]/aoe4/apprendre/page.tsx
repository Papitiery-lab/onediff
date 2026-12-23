import { BookOpen, FileText, GitBranch, Hammer, Map, PlayCircle, Route, Tv, Trophy, type LucideIcon } from "lucide-react";
import type { Messages } from "next-intl";
import { getTranslations } from "next-intl/server";
import { CardGrid } from "@/components/common/card-grid";
import { AOE4_NAV } from "@/games/aoe4/nav";
import { pageTitle } from "@/i18n/page-title";

type NavKey = Exclude<keyof Messages["Nav"], never>;

// One icon and brand colour per page of the Learn menu (label and description come from nav.ts, no new text).
const LOOK: Record<string, { icon: LucideIcon; tone: string }> = {
  patches: { icon: FileText, tone: "text-info-text bg-info/12" },
  paths: { icon: Route, tone: "text-brand bg-brand/12" },
  videos: { icon: PlayCircle, tone: "text-pink bg-pink/12" },
  techTree: { icon: GitBranch, tone: "text-mustard-text bg-mustard/12" },
  builds: { icon: Map, tone: "text-teal-text bg-teal/12" },
  buildEditor: { icon: Hammer, tone: "text-danger bg-danger/12" },
  encyclopedia: { icon: BookOpen, tone: "text-brand bg-brand/12" },
  bestGames: { icon: Trophy, tone: "text-mustard-text bg-mustard/12" },
  watch: { icon: Tv, tone: "text-teal-text bg-teal/12" },
};

export const generateMetadata = pageTitle("learn", { path: "/aoe4/apprendre" });

/** Landing page of the Learn tab, same template as Tools: a card per page of the menu, one featured (the paths by level). */
export default async function LearnPage() {
  const t = await getTranslations("Nav");
  const links = (AOE4_NAV.tabs.find((x) => x.label === "learn")?.links ?? []).filter((l) => LOOK[l.label]);
  const items = links.map((l) => ({
    href: l.href,
    icon: LOOK[l.label].icon,
    tone: LOOK[l.label].tone,
    title: t(l.label as NavKey),
    text: t(l.desc as NavKey),
  }));
  const featured = Math.max(0, links.findIndex((l) => l.label === "paths"));
  return (
    <section className="space-y-6">
      <h1 className="text-4xl font-semibold tracking-tight">{t("learn")}</h1>
      <CardGrid items={items} featured={featured} />
    </section>
  );
}
