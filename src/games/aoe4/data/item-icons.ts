import { cacheLife } from "next/cache";
import type { Step } from "../analysis/game";
import { AOE4WORLD_HEADERS } from "../aoe4world/user-agent";
import { getIndex, type Kind } from "./catalog";
import { entryOf, resolve, type NameKind, type ResolveOptions } from "./names";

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

/** One data.aoe4world item, found by the game id (pbgid) that aoe4world build orders carry. */
export type PbgidItem = { icon: string; ref: string };
type RawItem = { id: string; icon?: string; variations?: { pbgid: number; icon?: string }[] };
const FILES = { units: "unit", buildings: "building", technologies: "technology", upgrades: "upgrade" } as const satisfies Record<string, NameKind>;
type Files = Record<keyof typeof FILES, RawItem[]>;

/** pbgid → picture and dictionary entry, each variation with its own (age) picture. */
export function pbgidItems(files: Files): Record<number, PbgidItem> {
  const out: Record<number, PbgidItem> = {};
  for (const [file, kind] of Object.entries(FILES) as [keyof Files, NameKind][])
    for (const r of files[file] ?? [])
      for (const v of r.variations ?? []) {
        const icon = v.icon ?? r.icon;
        if (icon) out[v.pbgid] = { icon, ref: `${kind}:${r.id.replace(/-/g, "_")}` };
      }
  return out;
}

/**
 * Every pbgid of data.aoe4world, cached for days. Build-order icon names change with each
 * new civilization (Templar commanderies, Lancaster "hobelar_age4", Jin "elite_horse_archer"),
 * the pbgid does not: it covers what the names dictionary has not learnt yet.
 */
export async function pbgidIndex(): Promise<Record<number, PbgidItem>> {
  "use cache: remote";
  cacheLife("days");
  const entries = await Promise.all(
    Object.keys(FILES).map(async (file) => {
      const res = await fetch(`https://data.aoe4world.com/${file}/all-optimized.json`, { cache: "no-store", headers: AOE4WORLD_HEADERS });
      if (!res.ok) throw new Error(`data.aoe4world ${res.status}`);
      return [file, ((await res.json()) as { data: RawItem[] }).data] as const;
    }),
  );
  return pbgidItems(Object.fromEntries(entries) as Files);
}

/** Picture and name of a build-order step: the dictionary first, then the game id. */
export function stepPicture(index: Record<number, PbgidItem>, icons: Map<string, string>, step: Step, civ: string): { img?: string; label: string } {
  const byId = step.pbgid ? index[step.pbgid] : undefined;
  const img = (step.key ? itemIcon(icons, step.key, { civ, type: step.type, icon: step.icon }) : undefined) ?? byId?.icon;
  const named = step.named !== false ? undefined : byId && entryOf(byId.ref);
  // Some French names hold a line break ("industrie\n(Aile économique, …)").
  return { img, label: named ? named.fr.replace(/\s+/g, " ") : step.label };
}
