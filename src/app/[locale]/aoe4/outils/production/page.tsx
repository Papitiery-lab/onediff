import { Suspense } from "react";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import { AGE_NAMES } from "@/games/aoe4/data/catalog";
import { DATA_CIVS } from "@/games/aoe4/data/civs";
import { DEFAULT_RATES, plan, RESOURCE_LABEL, RESOURCES, type Resource } from "@/games/aoe4/tools/production";
import { getToolUnits, unitsFor } from "@/games/aoe4/tools/units";
import { cn } from "@/lib/utils";

export const metadata = { title: "Calculateur de production AoE IV" };

const PATH = "/aoe4/outils/production";
const LINES = 4;
type Search = Record<string, string | undefined>;

const CIVS = Object.keys(DATA_CIVS).sort((a, b) => civLabel(DATA_CIVS[a]).localeCompare(civLabel(DATA_CIVS[b]), "fr"));
const RATE_PARAM: Record<Resource, string> = { food: "rn", wood: "rb", gold: "ro", stone: "rp", oliveoil: "rh" };
const RES_COLOR: Record<Resource, string> = {
  food: "text-res-food",
  wood: "text-res-wood",
  gold: "text-res-gold",
  stone: "text-res-stone",
  oliveoil: "text-foreground",
};
const DEFAULT_LINES = [
  { unit: "villager", buildings: 1 },
  { unit: "spearman", buildings: 2 },
  { unit: "archer", buildings: 2 },
  { unit: "", buildings: 0 },
];

const int = (v: string | undefined, min: number, max: number, dflt: number) => {
  const n = Number.parseInt(v ?? "", 10);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : dflt;
};
const field = "h-10 w-full rounded-md border border-border bg-card px-3 text-base sm:text-sm";
const fmt = (n: number) => Math.round(n).toLocaleString("fr-FR");

async function Calculator({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const civ = sp.civ && sp.civ in DATA_CIVS ? sp.civ : "fr";
  const age = int(sp.age, 1, 4, 3);
  const units = unitsFor(await getToolUnits(), civ, age, { combatOnly: false });
  const touched = Object.keys(sp).some((k) => /^u\d$/.test(k));
  const lines = Array.from({ length: LINES }, (_, i) => {
    const d = DEFAULT_LINES[i];
    const id = touched ? (sp[`u${i + 1}`] ?? "") : d.unit;
    return { unit: units.find((u) => u.baseId === id), buildings: int(sp[`b${i + 1}`], 0, 30, touched ? 1 : d.buildings) };
  });
  const rates = Object.fromEntries(RESOURCES.map((r) => [r, int(sp[RATE_PARAM[r]], 5, 120, DEFAULT_RATES[r])])) as Record<Resource, number>;
  const p = plan(
    lines.filter((l) => l.unit).map((l) => ({ unit: l.unit!, buildings: l.buildings })),
    rates,
  );
  const used = RESOURCES.filter((r) => r !== "oliveoil" || p.perMinute.oliveoil > 0 || civ === "mac");

  return (
    <form action={PATH} className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block space-y-1 text-sm">
          <span className="text-muted-foreground">Civilisation</span>
          <select name="civ" defaultValue={civ} className={field}>
            {CIVS.map((c) => (
              <option key={c} value={c}>
                {civLabel(DATA_CIVS[c])}
              </option>
            ))}
          </select>
        </label>
        <label className="block space-y-1 text-sm">
          <span className="text-muted-foreground">Âge</span>
          <select name="age" defaultValue={age} className={field}>
            {[1, 2, 3, 4].map((a) => (
              <option key={a} value={a}>
                {AGE_NAMES[a]}
              </option>
            ))}
          </select>
        </label>
      </div>

      <fieldset className="space-y-2">
        <legend className="mb-2 font-pixel text-sm uppercase">Production continue</legend>
        {lines.map((l, i) => (
          <div key={i} className="grid grid-cols-[1fr_6rem] gap-3">
            <select name={`u${i + 1}`} defaultValue={l.unit?.baseId ?? ""} aria-label={`Unité ${i + 1}`} className={field}>
              <option value="">Aucune unité</option>
              {units.map((u) => (
                <option key={u.baseId} value={u.baseId}>
                  {u.name}
                </option>
              ))}
            </select>
            <input
              name={`b${i + 1}`}
              type="number"
              min={0}
              max={30}
              defaultValue={l.buildings}
              aria-label={`Nombre de bâtiments pour l'unité ${i + 1}`}
              className={field}
            />
          </div>
        ))}
        <p className="text-xs text-muted-foreground">À droite : le nombre de bâtiments qui produisent cette unité sans s&apos;arrêter.</p>
      </fieldset>

      <details className="text-sm">
        <summary className="cursor-pointer text-brand-text">Vitesse de récolte des villageois</summary>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {used.map((r) => (
            <label key={r} className="block space-y-1">
              <span className="text-muted-foreground">{RESOURCE_LABEL[r]} par minute</span>
              <input name={RATE_PARAM[r]} type="number" min={5} max={120} defaultValue={rates[r]} className={field} />
            </label>
          ))}
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          Par défaut, 40 par minute et par villageois, une moyenne avant améliorations. Elle varie selon la ressource, la distance au
          dépôt et les technologies.
        </p>
      </details>

      <button className="inline-flex h-10 items-center bg-brand px-4 text-sm font-medium text-on-brand btn-press">Calculer</button>

      <section className="space-y-4 border border-foreground/20 p-5 shadow-stack">
        <h2 className="text-lg font-semibold">Ce qu&apos;il faut récolter</h2>
        {p.rows.length === 0 ? (
          <p className="text-muted-foreground">Choisis au moins une unité et un bâtiment.</p>
        ) : (
          <>
            <p className="text-2xl font-semibold">
              <span className="score">{p.totalVillagers}</span> villageois pour tout payer
            </p>
            <dl className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
              {used
                .filter((r) => p.perMinute[r] > 0)
                .map((r) => (
                  <div key={r}>
                    <dt className={cn("font-medium", RES_COLOR[r])}>{RESOURCE_LABEL[r]}</dt>
                    <dd>
                      <span className="score text-xl">{fmt(p.perMinute[r])}</span> <span className="text-muted-foreground">par min</span>
                    </dd>
                    <dd className="text-muted-foreground">{p.villagers[r]} villageois</dd>
                  </div>
                ))}
            </dl>
            <div className="overflow-x-auto">
              <table className="w-full text-sm tabular-nums">
                <thead>
                  <tr className="border-b border-border text-left">
                    <th className="py-2 pr-4 font-medium">Unité</th>
                    <th className="py-2 pr-4 font-medium">Bâtiments</th>
                    <th className="py-2 pr-4 font-medium">Par minute</th>
                    <th className="py-2 font-medium">Coût par minute</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {p.rows.map((row) => (
                    <tr key={row.unit.baseId}>
                      <td className="py-2 pr-4">{row.unit.name}</td>
                      <td className="py-2 pr-4">{row.buildings}</td>
                      <td className="py-2 pr-4">{row.perMinute.toFixed(1).replace(".", ",")}</td>
                      <td className="py-2">
                        {used
                          .filter((r) => row.cost[r] > 0)
                          .map((r) => (
                            <span key={r} className={cn("mr-3", RES_COLOR[r])}>
                              {fmt(row.cost[r])} {RESOURCE_LABEL[r].toLowerCase()}
                            </span>
                          ))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-sm text-muted-foreground">
              Population ajoutée : {p.popPerMinute.toFixed(1).replace(".", ",")} par minute. Les bonus de vitesse de production des
              civilisations et des technologies ne sont pas comptés.
            </p>
          </>
        )}
      </section>
    </form>
  );
}

export default function ProductionPage({ searchParams }: PageProps<"/[locale]/aoe4/outils/production">) {
  return (
    <section className="space-y-5">
      <h1 className="text-4xl font-semibold tracking-tight">Calculateur de production</h1>
      <Suspense fallback={<p className="text-muted-foreground">Chargement des unités…</p>}>
        <Calculator searchParams={searchParams as Promise<Search>} />
      </Suspense>
    </section>
  );
}
