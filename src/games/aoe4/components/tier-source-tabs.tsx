import { getTranslations } from "next-intl/server";
import { Segmented } from "@/components/common/segmented";

/** Switch between the ladder tier list (everyone's ranked games) and the pro one (tournaments). */
export async function TierSourceTabs({ current }: { current: "ladder" | "pro" }) {
  const t = await getTranslations("ProTier");
  return (
    <Segmented
      label={t("source")}
      current={current}
      items={[
        { id: "ladder", href: "/aoe4/civilisations", label: t("ladder"), title: t("ladderDesc") },
        { id: "pro", href: "/aoe4/esport/tier-list", label: t("pro"), title: t("proDesc") },
      ]}
    />
  );
}
