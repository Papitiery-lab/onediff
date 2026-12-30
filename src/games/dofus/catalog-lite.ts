import { classIcon } from "./ankama-art";
import { BOUND_TO, type ClassInfo, type Item, type ItemSet } from "./model";

export type Meta = { version: string; at: string; statNames: Record<string, [string, string]>; typeNames: Record<string, [string, string]> };
export type Catalog = {
  items: Item[];
  sets: ItemSet[];
  classes: ClassInfo[];
  meta: Meta;
  itemById: Map<number, Item>;
  setById: Map<number, ItemSet>;
  classBySlug: Map<string, ClassInfo>;
  /** Items of each set. */
  piecesOf: Map<number, Item[]>;
};
type Lang = "fr" | "en";

export function makeCatalog(every: Item[], sets: ItemSet[], own: ClassInfo[], meta: Meta): Catalog {
  const classes = own.map((c) => ({ ...c, img: classIcon(c.s, c.img) }));
  const items = every.filter((i) => !BOUND_TO[i.i]);
  const itemById = new Map(items.map((i) => [i.i, i]));
  for (const [bound, real] of Object.entries(BOUND_TO)) { const it = itemById.get(real); if (it) itemById.set(Number(bound), it); }
  const piecesOf = new Map<number, Item[]>();
  for (const it of items) if (it.s) piecesOf.set(it.s, [...(piecesOf.get(it.s) ?? []), it]);
  return {
    items, sets, classes, meta, piecesOf,
    itemById,
    setById: new Map(sets.map((s) => [s.i, s])),
    classBySlug: new Map(classes.map((c) => [c.s, c])),
  };
}

export const itemName = (it: Pick<Item, "n" | "e">, lang: Lang) => (lang === "en" ? it.e : it.n);
export const className = (c: Pick<ClassInfo, "n" | "e">, lang: Lang) => (lang === "en" ? c.e : c.n);
export const statLabel = (meta: Meta, id: number, lang: Lang) => meta.statNames[String(id)]?.[lang === "en" ? 1 : 0] ?? String(id);
export const typeLabel = (meta: Meta, id: number, lang: Lang) => meta.typeNames[String(id)]?.[lang === "en" ? 1 : 0] ?? "";

/** A line that says something of the item: not a note of the game such as "Échangeable :", nor the emote it teaches. */
export const tells = (e: readonly [number, number, number]) => e[0] !== 98 && (e[1] !== 0 || e[2] !== 0);

/** "5 to 8 Strength", "-2 Range", "300 Vitality": one effect line, as the game writes it. */
export function effectLine(meta: Meta, e: [number, number, number], lang: Lang): string {
  const [id, min, max] = e;
  const range = min === max ? String(min) : `${min} ${lang === "en" ? "to" : "à"} ${max}`;
  return `${range} ${statLabel(meta, id, lang)}`;
}
