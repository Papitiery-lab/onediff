import { Search } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Autocomplete } from "@/components/common/autocomplete";

export function SearchForm({ defaultValue }: { defaultValue?: string }) {
  const t = useTranslations("PlayerSearch");
  return (
    <form action="/aoe4/recherche" className="flex gap-2">
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute top-1/2 left-3 z-10 size-4 -translate-y-1/2 text-muted-foreground" />
        <Autocomplete
          source="joueurs-aoe4"
          defaultValue={defaultValue}
          label={t("placeholder")}
          placeholder={t("placeholder")}
          inputClassName="h-10 rounded-lg border border-input bg-transparent pr-2.5 pl-9 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm dark:bg-input/30"
        />
      </div>
      <Button type="submit" size="lg" className="h-10 rounded-lg bg-brand text-on-brand btn-press">
        {t("submit")}
      </Button>
    </form>
  );
}
