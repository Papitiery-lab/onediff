import { Autocomplete } from "@/components/common/autocomplete";
import { cn } from "@/lib/utils";

/** Search field of the encyclopedia: civilizations, units, buildings and technologies at once. */
export function EncyclopediaSearch({ defaultValue, compact = false, className }: { defaultValue?: string; compact?: boolean; className?: string }) {
  return (
    <form action="/aoe4/encyclopedie/recherche" role="search" className={cn("flex items-center gap-2", className)}>
      <Autocomplete
        source="encyclopedie"
        defaultValue={defaultValue}
        label="Chercher dans l'encyclopédie"
        placeholder={compact ? "Unité, civ, techno…" : "Chercher une civ, une unité, un bâtiment ou une techno"}
        className={cn("min-w-0 flex-1", compact ? "w-44 flex-none" : "sm:max-w-md")}
        inputClassName={cn("rounded-xl border border-border bg-card px-3", compact ? "h-8 text-sm" : "h-10 text-base sm:text-sm")}
      />
      {!compact && <button className="rounded-lg h-10 border border-border px-4 text-sm hover:bg-muted">Chercher</button>}
    </form>
  );
}
