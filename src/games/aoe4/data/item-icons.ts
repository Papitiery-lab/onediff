import { getIndex, type Kind } from "./catalog";
import { resolve, type ResolveOptions } from "./names";

const KIND_OF: Record<string, Kind> = { unit: "unites", building: "batiments", technology: "technologies", upgrade: "technologies" };

/** Icons of every unit, building and technology of data.aoe4world, by "kind:id" (the index is cached for days). */
export async function itemIconMap(): Promise<Map<string, string>> {
  const kinds: Kind[] = ["unites", "batiments", "technologies"];
  const lists = await Promise.all(kinds.map((k) => getIndex(k).catch(() => [])));
  const out = new Map<string, string>();
  kinds.forEach((k, i) => lists[i].forEach((x) => x.icon && out.set(`${k}:${x.id}`, x.icon)));
  return out;
}

/**
 * Icon of a build-order item. A unit upgrade ("spearman_3", veteran spearman) has no
 * icon of its own: it takes the unit's.
 */
export function itemIcon(icons: Map<string, string>, key: string, opts: ResolveOptions = {}): string | undefined {
  const e = resolve(key, opts) ?? (opts.type === "Upgrade" ? resolve(key, { civ: opts.civ, type: "Unit" }) : undefined);
  if (!e) return undefined;
  return icons.get(`${KIND_OF[e.kind]}:${e.id}`);
}
