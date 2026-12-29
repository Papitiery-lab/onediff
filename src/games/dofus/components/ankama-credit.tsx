import { useTranslations } from "next-intl";
import { DOFUS_ANKAMA_ART } from "@/core/site/features";
import { cn } from "@/lib/utils";

/** Whose pictures these are, on the screens that take the whole page and so have no footer. */
export function AnkamaCredit({ className, style }: { className?: string; style?: React.CSSProperties }) {
  const t = useTranslations("Dofus");
  return DOFUS_ANKAMA_ART ? <p style={style} className={cn("text-xs text-foreground/70", className)}>{t("ankamaCredit")}</p> : null;
}
