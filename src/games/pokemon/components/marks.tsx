import { getLocale } from "next-intl/server";
import { type Lang } from "@/i18n/format";
import { cn } from "@/lib/utils";
import { typeName, typePillStyle } from "../dex";
import { ItemIcon } from "./item-icon";
import { MonSprite } from "./mon-sprite";

/** A type as a rounded badge in its colour (its name in the visitor's language). */
export function TypeBadgeView({ type, lang, className }: { type: string; lang: Lang; className?: string }) {
  return (
    <span
      className={cn("inline-flex items-center rounded-full px-2 py-0.5 text-xs leading-4 font-bold", className)}
      style={typePillStyle(type)}
    >
      {typeName(type, lang)}
    </span>
  );
}
export async function TypeBadge({ type, className }: { type: string; className?: string }) {
  return <TypeBadgeView type={type} lang={(await getLocale()) as Lang} className={className} />;
}

export { ItemIcon, MonSprite };

