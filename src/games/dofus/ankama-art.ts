import { DOFUS_ANKAMA_ART } from "@/core/site/features";
import ids from "./data/creature-art.json";

/**
 * Pictures of the game that belong to Ankama Games: icons of the spells and of the states, summons, the training dummies and the heads of the classes. They come from the
 * files dofusdude publishes, are served from public/games/dofus/ankama, and are credited at the bottom of every Dofus page.
 * DOFUS_ANKAMA_ART = false takes all of them off at once: the drawings of 1DIFF take their place.
 */
const ROOT = "/games/dofus/ankama";
const COLORS = ["#6d4591", "#2f6f9f", "#8a5a33", "#3f7d4e", "#a8462f", "#47607a"];

/** The icon of a spell; without Ankama's, a plain tile with its first letters. */
export function spellIcon(src: string, name: string): string {
  if (DOFUS_ANKAMA_ART) return src;
  const letters = name.split(/[\s'’-]+/).filter((w) => w.length > 2 || /^[A-ZÀ-Ý]/.test(w)).slice(0, 2).map((w) => w[0].toUpperCase()).join("");
  const color = COLORS[[...name].reduce((n, c) => n + c.charCodeAt(0), 0) % COLORS.length];
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" fill="${color}"/><text x="24" y="31" text-anchor="middle" font-family="sans-serif" font-size="20" font-weight="700" fill="#fff">${letters}</text></svg>`)}`;
}
/** A summon as it stands in the game, or null: then a token of 1DIFF. */
export function creatureArt(id: number): string | null {
  const gfx = (ids as Record<string, number>)[id];
  return DOFUS_ANKAMA_ART && gfx ? `${ROOT}/creatures/${gfx}.webp` : null;
}
/** The Poutch of the game (monster 494), or null: then the dummy of 1DIFF. */
export const dummyArt = (): string | null => creatureArt(494);
/** The icon of a state, as the game shows it over the heads, or null: then ours. */
export const stateArt = (icon: string): string | null => (DOFUS_ANKAMA_ART ? `${ROOT}/states/${icon}.webp` : null);
/** The head of a class, or the portrait 1DIFF drew. */
export const classIcon = (slug: string, own: string): string => (DOFUS_ANKAMA_ART ? `${ROOT}/classes/${slug}.webp` : own);
