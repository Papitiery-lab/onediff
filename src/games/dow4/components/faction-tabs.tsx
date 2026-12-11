import { getTranslations } from "next-intl/server";
import { FilterLinks } from "@/components/common/filter-links";
import { FACTIONS } from "@/games/dow4/data";
import { Emblem } from "./emblem";

/** The four factions as filter links on a page of the game (the current one is chosen with ?faction=). */
export async function FactionTabs({ path, current }: { path: string; current: string }) {
  const t = await getTranslations("Dow4");
  return (
    <FilterLinks
      label={t("factionLabel")}
      current={current}
      wrap
      items={FACTIONS.map((f) => ({
        value: f.id,
        label: f.name,
        href: `${path}?faction=${f.id}`,
        icon: <Emblem faction={f.id} className="size-5" />,
      }))}
    />
  );
}
