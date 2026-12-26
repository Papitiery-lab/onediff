"use client";

import { useEffect, useState } from "react";
import { makeCatalog, type Catalog, type Meta } from "../catalog-lite";
import type { ClassInfo, Item, ItemSet } from "../model";

let loading: Promise<Catalog> | null = null;
/** The snapshot, loaded on demand (about 700 KB): pages that do not build anything never download it. */
export function loadCatalog(): Promise<Catalog> {
  loading ??= Promise.all([import("../data/items.json"), import("../data/sets.json"), import("../data/classes.json"), import("../data/meta.json")]).then(([i, s, c, m]) =>
    makeCatalog(i.default as unknown as Item[], s.default as unknown as ItemSet[], c.default as unknown as ClassInfo[], m.default as unknown as Meta),
  );
  return loading;
}

export function useCatalog(): Catalog | null {
  const [cat, setCat] = useState<Catalog | null>(null);
  useEffect(() => {
    let live = true;
    loadCatalog().then((c) => live && setCat(c));
    return () => {
      live = false;
    };
  }, []);
  return cat;
}
