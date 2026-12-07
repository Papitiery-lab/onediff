import { useLocale, useTranslations } from "next-intl";
import { Autocomplete } from "@/components/common/autocomplete";
import { cn } from "@/lib/utils";

/** Search field of the encyclopedia: civilizations, units, buildings and technologies at once. */
export function EncyclopediaSearch({ defaultValue, compact = false, className }: { defaultValue?: string; compact?: boolean; className?: string }) {
  const t = useTranslations("Aoe4Enc");
  const action = `${useLocale() === "en" ? "/en" : ""}/aoe4/encyclopedie/recherche`;
  return (
    <form action={action} role="search" className={cn("flex items-center gap-2", className)}>
      <Autocomplete
        source="encyclopedie"
        defaultValue={defaultValue}
        label={t("searchField")}
        placeholder={compact ? t("searchPhShort") : t("searchPh")}
        className={cn("min-w-0 flex-1", compact ? "w-44 flex-none" : "sm:max-w-md")}
        inputClassName={cn("rounded-xl border border-border bg-card px-3", compact ? "h-8 text-sm" : "h-10 text-base sm:text-sm")}
      />
      {!compact && <button className="rounded-lg h-10 border border-border px-4 text-sm hover:bg-muted">{t("searchBtn")}</button>}
    </form>
  );
}
