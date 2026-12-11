"use client";

import { useLocale } from "next-intl";
import { useMemo, useState } from "react";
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

/**
 * The Pokédex search: suggestions while typing (a pick opens the Pokémon's page), and the typed text still goes to the
 * form (`q`) to filter the list when the visitor presses "Chercher" or Enter on a text that matches nothing.
 */
export function PokedexSearch({ defaultValue, label, placeholder }: { defaultValue?: string; label: string; placeholder?: string }) {
  const lang = useLocale() as Lang;
  const [query, setQuery] = useState(defaultValue ?? "");
  const options = useMemo<ComboOption[]>(
    () => SPECIES.map((s) => ({ value: s.id, label: speciesName(s, lang), detail: s.types.map((x) => typeName(x, lang)).join(" / "), aliases: [s.name, s.fr], href: `/pokemon-champions/pokemon/${s.id}` })),
    [lang],
  );
  return (
    <>
      <input type="hidden" name="q" value={query} />
      <LocalCombobox options={options} label={label} placeholder={placeholder} query={query} onQuery={setQuery} onPick={(o) => setQuery(o.label)} className="min-w-0 flex-1 sm:max-w-sm" inputClassName="h-10 rounded-lg border border-border bg-card px-3 text-sm" />
    </>
  );
}
