/* eslint-disable @next/next/no-img-element */
import { getLocale } from "next-intl/server";
import { type Lang } from "@/i18n/format";
import { cn } from "@/lib/utils";
import { spriteUrl, typeName, TYPE_COLOR, type PType, type Species } from "../dex";
import { ItemIcon } from "./item-icon";

/** A type as a rounded badge in its colour (its name in the visitor's language). */
export function TypeBadgeView({ type, lang, className }: { type: string; lang: Lang; className?: string }) {
  return (
    <span
      className={cn("inline-flex items-center rounded-full px-2 py-0.5 text-[11px] leading-4 font-bold tracking-wide text-white uppercase", className)}
      style={{ backgroundColor: TYPE_COLOR[type as PType] ?? "#777", textShadow: "0 1px 1px rgb(0 0 0 / .35)" }}
    >
      {typeName(type, lang)}
    </span>
  );
}
export async function TypeBadge({ type, className }: { type: string; className?: string }) {
  return <TypeBadgeView type={type} lang={(await getLocale()) as Lang} className={className} />;
}

/** The Pokémon's picture (Pokémon Showdown's renders), blank until it loads. */
export function MonSprite({ species, size = 64, className }: { species: Species; size?: number; className?: string }) {
  return (
    <img
      src={spriteUrl(species)}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
      className={cn("shrink-0 object-contain drop-shadow-[0_2px_6px_rgb(0_0_0/.35)]", className)}
      style={{ width: size, height: size }}
    />
  );
}

export { ItemIcon };

