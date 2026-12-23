import { Coins, Search } from "lucide-react";
import { PageBand } from "@/components/common/page-band";
import { getTranslations } from "next-intl/server";
import { CardGrid } from "@/components/common/card-grid";
import { autoSeo } from "@/core/site/seo";
import { WOW_FOREVER_NAV } from "@/games/wow/nav";

export async function generateMetadata() {
  return autoSeo("/wow/forever/outils", (await getTranslations("Nav"))("tools"));
}

const LOOK = {
  wowArmory: { icon: Search, tone: "text-info-text bg-info/12" },
  wowAh: { icon: Coins, tone: "text-mustard-text bg-mustard/12" },
} as const;

/** Landing page of the Tools tab (same template as the other games): a card per entry of the menu. */
export default async function Page() {
  const t = await getTranslations("Nav");
  const links = (WOW_FOREVER_NAV.tabs.find((x) => x.label === "tools")?.links ?? []).filter((l) => l.label in LOOK);
  const items = links.map((l) => ({
    href: l.href,
    since: l.since,
    ...LOOK[l.label as keyof typeof LOOK],
    title: t(l.label as "wowArmory"),
    text: t(l.desc as "wowArmoryDesc"),
  }));
  return (
    <section className="space-y-6">
      <PageBand tone="forever" title={t("tools")} />
      <CardGrid items={items} />
    </section>
  );
}
