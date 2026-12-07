import { redirect } from "@/i18n/navigation";
import { getLocale } from "next-intl/server";

/** Predictions now live at /pronostics for every game. */
export default async function Page() {
  redirect({ href: "/pronostics?jeu=aoe4", locale: await getLocale() });
}
