import { getTranslations } from "next-intl/server";
import { getPlayer } from "@/games/aoe4/aoe4world/client";
import { FilterLinks } from "@/components/common/filter-links";

/**
 * Switch between all the signed-in player's own accounts added up and each account on its own.
 * Shown only when they have linked more than one account.
 */
export async function AccountSwitch({
  accounts,
  current,
  allHref,
  accountHref,
}: {
  accounts: number[];
  current: number | "all";
  allHref: string;
  accountHref: (id: number) => string;
}) {
  if (accounts.length < 2) return null;
  const t = await getTranslations("Aoe4MyAccounts");
  const names = await Promise.all(accounts.map((id) => getPlayer(id).then((p) => p.name).catch(() => String(id))));
  return (
    <FilterLinks
      label={t("label")}
      current={String(current)}
      items={[
        { value: "all", label: t("all"), href: allHref },
        ...accounts.map((id, i) => ({ value: String(id), label: names[i], href: accountHref(id) })),
      ]}
    />
  );
}
