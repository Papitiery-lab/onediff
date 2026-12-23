import { pick } from "@/i18n/format";
import { PageBand } from "@/components/common/page-band";
import { toolName } from "@/games/aoe4/tools/unit-name";
import { pageTitle } from "@/i18n/page-title";
import { Suspense } from "react";
import { cacheLife } from "next/cache";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import { ageName } from "@/games/aoe4/data/catalog";
import { DATA_CIVS } from "@/games/aoe4/data/civs";
import {
  DISTANCES,
  ecoTechsFor,
  FOOD_SOURCES,
  gatherRates,
  getEcoTechs,
  income,
  type DistanceId,
  type FoodSource,
} from "@/games/aoe4/tools/eco";
import { plan, RESOURCE_LABEL, RESOURCES, type Resource } from "@/games/aoe4/tools/production";
import { getToolUnits, unitsFor } from "@/games/aoe4/tools/units";
import { AutoSubmitSelect } from "@/components/common/auto-submit-select";
import { cn } from "@/lib/utils";
import { CivPicker } from "@/games/aoe4/components/civ-picker";
import { getTranslations, getLocale } from "next-intl/server";
import { useTranslations } from "next-intl";
import type { Lang } from "@/i18n/format";

export const generateMetadata = pageTitle("production", { path: "/aoe4/outils/production" });

/**
 * Units and economy upgrades of one civilization at one age. The full data.aoe4world lists are large:
 * caching the small slice per civ and age keeps each change of the form quick (Martin, 06/12: "très long à charger").
 */
async function slice(civ: string, age: number) {
  "use cache: remote";
  cacheLife("days");
  const [allUnits, allTechs] = await Promise.all([getToolUnits(), getEcoTechs()]);
  return { units: unitsFor(allUnits, civ, age, { combatOnly: false }), available: ecoTechsFor(allTechs, civ, age) };
}

/** Civilizations with a resource of their own: olive oil for the Byzantines, silver for the Macedonian Dynasty. */
const OLIVE_OIL_CIVS = new Set(["by"]);
const SILVER_CIVS = new Set(["mac"]);

const COST_RES: { key: Resource; short: string }[] = [
  { key: "food", short: "nourr." },
  { key: "wood", short: "bois" },
  { key: "gold", short: "or" },
  { key: "stone", short: "pierre" },
  { key: "oliveoil", short: "huile" },
  { key: "silver", short: "argent" },
];

const PATH = "/aoe4/outils/production";
const LINES = 4;
type Search = Record<string, string | string[] | undefined>;

const CIVS = Object.keys(DATA_CIVS).sort((a, b) => civLabel(DATA_CIVS[a]).localeCompare(civLabel(DATA_CIVS[b]), "fr"));
const RES_COLOR: Record<Resource, string> = {
  food: "text-res-food",
  wood: "text-res-wood",
  gold: "text-res-gold",
  stone: "text-res-stone",
  oliveoil: "text-foreground",
  silver: "text-muted-foreground",
};
const RES_BAR: Record<Resource, string> = {
  food: "bg-res-food",
  wood: "bg-res-wood",
  gold: "bg-res-gold",
  stone: "bg-res-stone",
  oliveoil: "bg-foreground",
  silver: "bg-muted-foreground",
};
const VILLAGER_PARAM: Record<Resource, string> = { food: "vn", wood: "vb", gold: "vo", stone: "vp", oliveoil: "vh", silver: "va" };

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const int = (v: string | string[] | undefined, min: number, max: number, dflt: number) => {
  const n = Number.parseInt(one(v) ?? "", 10);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : dflt;
};
const field = "h-10 w-full rounded-md border border-border bg-card px-3 text-base sm:text-sm";
const fmtIn = (lang: string) => (n: number) => Math.round(n).toLocaleString(lang === "en" ? "en-GB" : "fr-FR");
const dec = (n: number) => (Math.round(n * 10) / 10).toString().replace(".", ",");

function Label({ children }: { children: React.ReactNode }) {
  return <span className="text-sm font-medium text-muted-foreground">{children}</span>;
}

async function Calculator({ searchParams }: { searchParams: Promise<Search> }) {
  const lang = (await getLocale()) as Lang;
  const fmt = fmtIn(lang);
  const tr = await getTranslations("Aoe4ProdTool");
  const sp = await searchParams;
  const civ = one(sp.civ) && one(sp.civ)! in DATA_CIVS ? one(sp.civ)! : "fr";
  const age = int(sp.age, 1, 4, 3);
  const food = (FOOD_SOURCES.some((f) => f.id === one(sp.nourriture)) ? one(sp.nourriture) : "farm") as FoodSource;
  const distance = (DISTANCES.some((d) => d.id === one(sp.depot)) ? one(sp.depot) : "pres") as DistanceId;

  const { units, available } = await slice(civ, age);
  // Before the form is sent, upgrades of earlier ages count as researched.
  const touched = one(sp.ok) === "1";
  const picked = new Set(touched ? [sp.eco ?? []].flat() : available.filter((t) => t.age < age || t.age === 1).map((t) => `${t.id}-${t.age}`));
  const researched = available.filter((t) => picked.has(`${t.id}-${t.age}`));
  const rates = gatherRates(civ, researched, { food, distance });

  const lines = Array.from({ length: LINES }, (_, i) => ({
    unit: units.find((u) => u.baseId === one(sp[`u${i + 1}`])),
    buildings: int(sp[`b${i + 1}`], 0, 30, 1),
  }));
  const chosen = lines.filter((l) => l.unit).map((l) => ({ unit: l.unit!, buildings: l.buildings }));
  const perVillager = Object.fromEntries(RESOURCES.map((r) => [r, rates[r].perMinute])) as Record<Resource, number>;
  const p = plan(chosen, perVillager);
  const shown = RESOURCES.filter(
    (r) => (r !== "oliveoil" || OLIVE_OIL_CIVS.has(civ) || p.perMinute.oliveoil > 0) && (r !== "silver" || SILVER_CIVS.has(civ) || p.perMinute.silver > 0),
  );

  const villagers = Object.fromEntries(RESOURCES.map((r) => [r, int(sp[VILLAGER_PARAM[r]], 0, 200, 0)])) as Record<Resource, number>;
  const hasVillagers = RESOURCES.some((r) => villagers[r] > 0);
  const earn = income(villagers, rates);

  return (
    <form action={PATH} className="space-y-8">
      <input type="hidden" name="ok" value="1" />
      <input type="hidden" name="civ" value={civ} />
      {/* The civilization changes the units and upgrades: a click reloads the calculator for it. */}
      <CivPicker
        label={tr("civilization")}
        choices={CIVS.map((c) => ({
          key: c,
          slug: DATA_CIVS[c],
          label: civLabel(DATA_CIVS[c], lang),
          href: `${PATH}?${new URLSearchParams({ civ: c, age: String(age), nourriture: food, depot: distance })}`,
          active: c === civ,
        }))}
      />
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="block space-y-1">
          <Label>{tr("age")}</Label>
          {/* The units and upgrades depend on the age: a change reloads them. */}
          <AutoSubmitSelect name="age" defaultValue={age} className={field}>
            {[1, 2, 3, 4].map((a) => (
              <option key={a} value={a}>
                {ageName(a, lang)}
              </option>
            ))}
          </AutoSubmitSelect>
        </label>
        <label className="block space-y-1">
          <Label>{tr("food")}</Label>
          <select name="nourriture" defaultValue={food} className={field}>
            {FOOD_SOURCES.map((f) => (
              <option key={f.id} value={f.id}>
                {lang === "en" ? f.labelEn : f.label}
              </option>
            ))}
          </select>
        </label>
        <label className="block space-y-1">
          <Label>{tr("dropOff")}</Label>
          <select name="depot" defaultValue={distance} className={field}>
            {DISTANCES.map((d) => (
              <option key={d.id} value={d.id}>
                {lang === "en" ? d.labelEn : d.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <fieldset className="space-y-2">
        <legend className="mb-2">
          <Label>{tr("ecoUpgrades")}</Label>
        </legend>
        <div className="flex flex-wrap gap-2">
          {available.map((t) => {
            const key = `${t.id}-${t.age}`;
            return (
              <label
                key={key}
                className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-border px-3 py-2 text-sm has-checked:border-info has-checked:bg-info/15"
              >
                <input type="checkbox" name="eco" value={key} defaultChecked={picked.has(key)} className="accent-brand" />
                {t.name}
                <span className="text-xs text-muted-foreground">{ageName(t.age, lang).replace(/^Âge | Age$/g, "")}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {shown.map((r) => (
          <div key={r} className="rounded-xl border border-border p-3">
            <p className={cn("text-sm font-medium", RES_COLOR[r])}>{RESOURCE_LABEL[r]}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">
              {dec(rates[r].perMinute)}
              <span className="ml-1 text-xs font-normal text-muted-foreground">{tr("minVillager")}</span>
            </p>
          </div>
        ))}
      </div>

      {(shown.includes("oliveoil") || shown.includes("silver")) && (
        <p className="-mt-4 text-sm text-muted-foreground">
          {shown.includes("oliveoil") && pick(lang, "Huile d'olive : un villageois d'une Olive Grove récolte de l'huile égale à 15 % de la nourriture qu'il ramasse, en plus de cette nourriture. ", "Olive oil: a villager at an Olive Grove gathers oil equal to 15% of the food they collect, on top of that food. ")}
          {shown.includes("silver") && pick(lang, "Argent : un villageois sur l'or ou la pierre extrait en plus de l'argent égal à 40 % de ce qu'il récolte. ", "Silver: a villager on gold or stone also mines silver equal to 40% of what they gather. ")}
          {tr("theseResourcesAreNotGathered")}</p>
      )}

      <div className="grid gap-8 lg:grid-cols-2">
        <section className="space-y-4">
          <h2 className="text-lg font-semibold">{tr("whatIProduce")}</h2>
          <div className="space-y-2">
            <div className="grid grid-cols-[1fr_6rem] gap-3">
              <Label>{tr("unit")}</Label>
              <Label>{tr("buildings")}</Label>
            </div>
            {lines.map((l, i) => (
              <div key={i} className="grid grid-cols-[1fr_6rem] gap-x-3 gap-y-1">
                <select name={`u${i + 1}`} defaultValue={l.unit?.baseId ?? ""} aria-label={`${pick(lang, "Unité", "Unit")} ${i + 1}`} className={field}>
                  <option value="">–</option>
                  {units.map((u) => (
                    <option key={u.baseId} value={u.baseId}>
                      {toolName(u, lang)}
                    </option>
                  ))}
                </select>
                <input
                  name={`b${i + 1}`}
                  type="number"
                  min={0}
                  max={30}
                  defaultValue={l.unit ? l.buildings : ""}
                  placeholder="1"
                  aria-label={`${pick(lang, "Bâtiments qui produisent l'unité", "Buildings producing unit")} ${i + 1}`}
                  className={field}
                />
                {l.unit && l.unit.costs.time > 0 && (
                  <p className="col-span-2 text-xs text-muted-foreground tabular-nums">
                    {/* What one unit costs, so the villager count can be checked by hand. */}
                    1 {toolName(l.unit, lang)} ={" "}
                    {COST_RES.filter((c) => (l.unit!.costs[c.key] ?? 0) > 0)
                      .map((c) => `${l.unit!.costs[c.key]} ${c.short}`)
                      .join(" + ")}{" "}
                    {tr("in")}{" "}{dec(l.unit.costs.time)} {tr("sThatIs")}{" "}{dec((60 / l.unit.costs.time) * l.buildings)} {tr("perMinuteFrom")}{" "}{l.buildings} {tr("building")}{l.buildings > 1 ? "s" : ""}
                  </p>
                )}
              </div>
            ))}
          </div>
          {p.rows.length > 0 && (
            <div className="space-y-3 rounded-xl border border-border bg-card/60 p-4 shadow-stack">
              <p className="text-sm text-muted-foreground">{tr("villagersNeeded")}</p>
              <p className="text-4xl font-semibold tabular-nums">{p.totalVillagers}</p>
              <ul className="space-y-2">
                {shown
                  .filter((r) => p.villagers[r] > 0)
                  .map((r) => (
                    <li key={r} className="grid grid-cols-[6rem_1fr_auto] items-center gap-3 text-sm">
                      <span className={RES_COLOR[r]}>{RESOURCE_LABEL[r]}</span>
                      <span className="h-2 bg-muted">
                        <span className={cn("block h-full", RES_BAR[r])} style={{ width: `${(p.villagers[r] / p.totalVillagers) * 100}%` }} />
                      </span>
                      <span className="tabular-nums">
                        <span className="font-semibold">{p.villagers[r]}</span>
                        <span className="ml-2 text-xs text-muted-foreground">{fmt(p.perMinute[r])} {tr("min")}</span>
                      </span>
                    </li>
                  ))}
              </ul>
              <p className="text-xs text-muted-foreground">+{dec(p.popPerMinute)} {tr("populationPerMinute")}</p>
              <p className="text-xs text-muted-foreground">
                {tr("howWeCountWhatYour")}</p>
            </div>
          )}
        </section>

        <section className="space-y-4">
          <h2 className="text-lg font-semibold">{tr("withMyVillagers")}</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {shown.map((r) => (
              <label key={r} className="block space-y-1">
                <span className={cn("text-sm font-medium", RES_COLOR[r])}>{RESOURCE_LABEL[r]}</span>
                <input name={VILLAGER_PARAM[r]} type="number" min={0} max={200} defaultValue={villagers[r] || ""} placeholder="0" className={field} />
              </label>
            ))}
          </div>
          {hasVillagers && (
            <div className="rounded-xl space-y-3 border border-border p-4">
              <p className="text-sm text-muted-foreground">{tr("incomePerMinute")}</p>
              <p className="flex flex-wrap gap-x-5 gap-y-1 tabular-nums">
                {shown
                  .filter((r) => earn[r] > 0)
                  .map((r) => (
                    <span key={r}>
                      <span className="text-xl font-semibold">{fmt(earn[r])}</span>{" "}
                      <span className={cn("text-sm", RES_COLOR[r])}>{RESOURCE_LABEL[r].toLowerCase()}</span>
                    </span>
                  ))}
              </p>
              {p.rows.length > 0 && (
                <ul className="divide-y divide-border text-sm">
                  {p.rows.map((row) => {
                    const perBuilding = RESOURCES.map((r) => row.cost[r] / row.buildings);
                    const max = Math.min(
                      ...RESOURCES.map((r, i) => (perBuilding[i] > 0 ? earn[r] / perBuilding[i] : Infinity)),
                    );
                    const n = Number.isFinite(max) ? Math.floor(max) : 0;
                    return (
                      <li key={row.unit.baseId} className="flex justify-between gap-3 py-2">
                        <span>{toolName(row.unit, lang)}</span>
                        <span className="tabular-nums">
                          <span className="font-semibold">{n}</span> {tr("building")}{n > 1 ? "s" : ""} {tr("nonstop")}</span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}
        </section>
      </div>

      <button className="inline-flex h-10 items-center bg-brand px-4 text-sm font-medium text-on-brand btn-press">{tr("calculate")}</button>
    </form>
  );
}

export default function ProductionPage({ searchParams }: PageProps<"/[locale]/aoe4/outils/production">) {
  const t = useTranslations("Aoe4ProdTool");
  return (
    <section className="space-y-5">
      <PageBand tone="aoe4" title={t("productionCalculator")} />
      <p className="text-muted-foreground">{t("pickWhatYouProduceNonstop")}</p>
      <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("loading")}</p>}>
        <Calculator searchParams={searchParams as Promise<Search>} />
      </Suspense>
    </section>
  );
}
