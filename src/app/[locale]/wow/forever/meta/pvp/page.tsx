import { getLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";

/** The creators' PvP tips moved to the single "PvE and PvP guides" page of Learn (26/12): the old address goes there. */
export default async function Page() {
  redirect({ href: "/wow/forever/guides/pvp", locale: await getLocale() });
}
