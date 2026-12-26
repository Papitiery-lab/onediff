import items from "./data/items.json";
import sets from "./data/sets.json";
import classes from "./data/classes.json";
import meta from "./data/meta.json";
import { makeCatalog } from "./catalog-lite";
import type { ClassInfo, Item, ItemSet } from "./model";
import type { Meta } from "./catalog-lite";

/** The whole Dofus snapshot for server pages (built once per process). */
export const CATALOG = makeCatalog(items as unknown as Item[], sets as unknown as ItemSet[], classes as unknown as ClassInfo[], meta as unknown as Meta);
