import type { ToolUnit } from "./units";

/** A unit's name in the page language: the game's own (English) one, or the official French one. */
export const toolName = (u: Pick<ToolUnit, "name" | "nameEn">, lang: string) => (lang === "en" ? (u.nameEn ?? u.name) : u.name);
