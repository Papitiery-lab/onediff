import { useTranslations } from "next-intl";
import { DOFUS_ANKAMA_ART } from "@/core/site/features";

/** Whose pictures these are, in the panels of the screens that take the whole page and so have no footer: never over the game itself. */
export function AnkamaCredit() {
  const t = useTranslations("Dofus");
  return DOFUS_ANKAMA_ART ? <p className="text-xs text-muted-foreground">{t("ankamaCredit")}</p> : null;
}
