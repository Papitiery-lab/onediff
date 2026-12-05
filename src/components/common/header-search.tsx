"use client";

import { Suspense } from "react";
import { useTranslations } from "next-intl";
import { usePathname } from "@/i18n/navigation";
import { Autocomplete } from "@/components/common/autocomplete";

/** The small search of the header follows the game: the encyclopedia on AoE IV, champions on LoL. */
function Search({ lol }: { lol: boolean }) {
  const t = useTranslations("HeaderSearch");
  return (
    <form action={lol ? "/lol/champions" : "/aoe4/encyclopedie/recherche"} role="search" className="header-search ml-auto hidden lg:block">
      <Autocomplete
        source={lol ? "champions" : "encyclopedie"}
        label={t(lol ? "lolLabel" : "aoe4Label")}
        placeholder={t(lol ? "lolPlaceholder" : "aoe4Placeholder")}
        className="w-52 lg:w-60"
        listClassName="right-auto w-[26rem]"
        inputClassName="h-9 rounded-xl border border-border bg-card px-3 text-sm"
      />
    </form>
  );
}

function ForPath() {
  return <Search lol={usePathname().startsWith("/lol")} />;
}

export function HeaderSearch() {
  return (
    <Suspense fallback={<Search lol={false} />}>
      <ForPath />
    </Suspense>
  );
}
