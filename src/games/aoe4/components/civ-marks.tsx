import { civLabel } from "@/games/aoe4/aoe4world/labels";
import { DATA_CIVS } from "@/games/aoe4/data/civs";
import { cn } from "@/lib/utils";
import { useTranslations, useLocale } from "next-intl";
import type { Lang } from "@/i18n/format";

export const ALL_CIVS = Object.keys(DATA_CIVS).length;

/** Short code of a civilization in a small pixel square ("FR", "GOL"), its name on hover. */
export function CivMark({ code, className }: { code: string; className?: string }) {
  const lang = useLocale() as Lang;
  const name = civLabel(DATA_CIVS[code] ?? code, lang);
  return (
    <abbr
      title={name}
      className={cn(
        "inline-flex h-4 min-w-6 items-center justify-center border border-border bg-muted px-0.5 font-pixel text-[9px] leading-none text-muted-foreground no-underline",
        className,
      )}
    >
      {code.toUpperCase()}
    </abbr>
  );
}

/** The civilizations that have an element: "Toutes" when every one does, else a few marks and "+N". */
export function CivMarks({ civs, max = 4 }: { civs: string[]; max?: number }) {
  const lang = useLocale() as Lang;
  const t = useTranslations("Aoe4CivMarks");
  if (civs.length >= ALL_CIVS) return <span className="text-xs text-muted-foreground">{t("allCivs")}</span>;
  if (civs.length > max + 1)
    return (
      <span className="inline-flex flex-wrap items-center gap-0.5">
        {civs.slice(0, max).map((c) => (
          <CivMark key={c} code={c} />
        ))}
        <span className="text-xs text-muted-foreground tabular-nums" title={civs.map((c) => civLabel(DATA_CIVS[c] ?? c, lang)).join(", ")}>
          +{civs.length - max}
        </span>
      </span>
    );
  return (
    <span className="inline-flex flex-wrap items-center gap-0.5">
      {civs.map((c) => (
        <CivMark key={c} code={c} />
      ))}
    </span>
  );
}
