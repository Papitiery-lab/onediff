import { getLocale } from "next-intl/server";
import { redirect } from "./navigation";

/** Redirect that stays in the visitor's language (`/en/...` keeps its `/en`): next/navigation's redirect would drop it. */
export async function localRedirect(href: string): Promise<never> {
  return redirect({ href, locale: await getLocale() });
}
