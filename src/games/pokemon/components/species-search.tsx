"use client";

import { useLocale } from "next-intl";
import { useMemo } from "react";
import { LocalCombobox, type ComboOption } from "@/components/common/local-combobox";
import type { Lang } from "@/i18n/format";
import { SPECIES, speciesName, typeName } from "../dex";

/**
 * A Pokémon field inside a form: type a few letters (French or English, typos forgiven) and pick from the list; the
 * form is sent with the Pokémon's name in the field `name`. Replaces a plain datalist of 365 names, unusable on a phone.
 */
export function SpeciesSearch({ name, label, placeholder, ids }: { name: string; label: string; placeholder?: string; ids?: string[] }) {
  const lang = useLocale() as Lang;
  const options = useMemo<ComboOption[]>(
    () => (ids ? SPECIES.filter((s) => ids.includes(s.id)) : SPECIES).map((s) => ({ value: s.id, label: speciesName(s, lang), detail: s.types.map((x) => typeName(x, lang)).join(" / "), aliases: [s.name, s.fr] })),
    [lang, ids],
  );
  return <LocalCombobox name={name} submitOnPick options={options} label={label} placeholder={placeholder} className="min-w-48 flex-1" inputClassName="h-10 rounded-lg border border-border bg-background px-3 text-sm" />;
}
