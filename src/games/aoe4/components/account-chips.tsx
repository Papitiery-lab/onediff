/* eslint-disable @next/next/no-img-element -- avatars from Steam via aoe4world */
import { getTranslations } from "next-intl/server";
import { getPlayer } from "@/games/aoe4/aoe4world/client";
import { FilterLinks } from "@/components/common/filter-links";

/**
 * Compact account filter above a game list (Martin, 06/12): "All", then one chip per account
 * with a 20 px avatar and the name. Hidden when fewer than two accounts have games.
 */
export async function AccountChips({
  accounts,
  current,
  href,
}: {
  accounts: number[];
  current: number | "all";
  href: (id: number | null) => string;
}) {
  if (accounts.length < 2) return null;
  const t = await getTranslations("Aoe4MyAccounts");
  const players = await Promise.all(accounts.map((id) => getPlayer(id).catch(() => null)));
  const items = [
    { value: "all", label: t("filterAll"), href: href(null) },
    ...accounts.map((id, i) => {
      const p = players[i];
      const name = p?.name ?? String(id);
      return {
        value: String(id),
        label: name,
        href: href(id),
        icon: p?.avatars?.small ? (
          <img src={p.avatars.small} alt="" width={20} height={20} className="size-5 rounded-full" />
        ) : (
          <span aria-hidden className="grid size-5 place-items-center rounded-full bg-brand text-[10px] font-extrabold text-on-brand">
            {name.slice(0, 1).toUpperCase()}
          </span>
        ),
      };
    }),
  ];
  return <FilterLinks label={t("filterLabel")} items={items} current={String(current)} wrap />;
}
