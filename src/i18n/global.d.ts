import type messages from "../../messages/fr.json";
import type { routing } from "./routing";

// Typed keys: t("…") only accepts keys that exist in messages/fr.json.
declare module "next-intl" {
  interface AppConfig {
    Locale: (typeof routing.locales)[number];
    Messages: typeof messages;
  }
}
