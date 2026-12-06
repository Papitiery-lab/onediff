import { getTranslations } from "next-intl/server";
import { Autocomplete } from "@/components/common/autocomplete";
import { cn } from "@/lib/utils";

/** The StarCraft II player search: suggestions from SC2 Pulse as you type, Enter lists every match. */
export async function Sc2PlayerSearch({ defaultValue, big = false }: { defaultValue?: string; big?: boolean }) {
  const t = await getTranslations("Sc2");
  return (
    <form
      action="/sc2/joueurs"
      role="search"
      className={cn("flex flex-col items-stretch gap-2.5 sm:flex-row sm:items-center", big && "mx-auto max-w-[1040px]")}
    >
      <Autocomplete
        source="joueurs-sc2"
        quick={false}
        defaultValue={defaultValue}
        label={t("searchLabel")}
        placeholder={t("searchLabel")}
        className="flex-1"
        inputClassName={cn(
          "w-full border border-info bg-info-surface placeholder:text-muted-foreground focus:outline-none",
          big
            ? "h-14 rounded-[14px] px-5 text-lg sm:h-[72px] sm:px-6 sm:text-xl shadow-[0_0_0_6px_color-mix(in_srgb,var(--info)_12%,transparent),0_20px_60px_rgb(0_0_0/0.3)] focus:shadow-[0_0_0_6px_color-mix(in_srgb,var(--info)_28%,transparent),0_20px_60px_rgb(0_0_0/0.3)]"
            : "h-11 rounded-lg px-4",
        )}
      />
      <button className={cn("btn-press shrink-0 bg-brand px-6 font-bold text-on-brand", big ? "h-12 sm:h-[52px]" : "h-11")}>{t("search")}</button>
    </form>
  );
}
