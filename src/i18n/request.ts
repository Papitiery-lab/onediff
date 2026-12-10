import * as rootParams from "next/root-params";
import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import { routing } from "./routing";

export default getRequestConfig(async ({ requestLocale }) => {
  // Pages and layouts read the locale from the [locale] segment. Route handlers and server
  // actions have no root params: they pass the locale explicitly, or fall back to French.
  // In a server action, locale() throws at once (not a rejected promise): a try/catch is needed, a .catch is not enough.
  let fromParams: string | undefined;
  try {
    fromParams = await rootParams.locale();
  } catch {
    fromParams = undefined;
  }
  const requested = fromParams ?? (await requestLocale);
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;
  return {
    locale,
    messages: (await import(`../../messages/${locale}.json`)).default,
  };
});
