import { redirect } from "@/i18n/navigation";
import { getLocale } from "next-intl/server";

/** The old "My profile" of WoW Forever: favourites now show at the top of the armory (Tools). Saved favourites are untouched. */
export default async function Page() {
  redirect({ href: "/wow/forever/personnage", locale: await getLocale() });
}
