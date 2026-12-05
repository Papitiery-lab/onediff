import { cn } from "@/lib/utils";

/** Search field of the encyclopedia: civilizations, units, buildings and technologies at once. */
export function EncyclopediaSearch({ defaultValue, compact = false, className }: { defaultValue?: string; compact?: boolean; className?: string }) {
  return (
    <form action="/aoe4/encyclopedie/recherche" role="search" className={cn("flex items-center gap-2", className)}>
      <input
        type="search"
        name="q"
        defaultValue={defaultValue}
        aria-label="Chercher dans l'encyclopédie"
        placeholder={compact ? "Unité, civ, techno…" : "Chercher une civ, une unité, un bâtiment ou une techno"}
        className={cn(
          "h-10 min-w-0 flex-1 rounded-xl border border-border bg-card px-3 text-base sm:text-sm",
          compact ? "h-8 w-44 flex-none text-sm" : "sm:max-w-md",
        )}
      />
      {!compact && <button className="h-10 border border-border px-4 text-sm hover:bg-muted">Chercher</button>}
    </form>
  );
}
