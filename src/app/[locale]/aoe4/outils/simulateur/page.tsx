import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { useTranslations } from "next-intl";
import { pageTitle } from "@/i18n/page-title";
import type { Lang } from "@/i18n/format";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import { ageName } from "@/games/aoe4/data/catalog";
import { DATA_CIVS } from "@/games/aoe4/data/civs";
import { closestUnit, getToolUnits, unitsFor, type ToolUnit } from "@/games/aoe4/tools/units";
import { ArmySimulator, type SimInitial } from "@/games/aoe4/components/army-simulator";

export const generateMetadata = pageTitle("simulator", { path: "/aoe4/outils/simulateur" });

type Search = Partial<Record<"ca" | "aa" | "ua" | "na" | "fa" | "cb" | "ab" | "ub" | "nb" | "fb" | "d", string>>;

const CIVS = Object.keys(DATA_CIVS).sort((a, b) => civLabel(DATA_CIVS[a]).localeCompare(civLabel(DATA_CIVS[b]), "fr"));
const clampInt = (v: string | undefined, min: number, max: number, dflt: number) => {
  const n = Number.parseInt(v ?? "", 10);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : dflt;
};

/** Starting armies: from the old one-unit links (?ca=…&ua=…&na=…) when present, else a classic knights + spears vs longbows. */
function initialArmy(all: ToolUnit[], sp: Search, s: "a" | "b", dflt: { civ: string; units: [string, number][] }) {
  const civ = sp[`c${s}`] && sp[`c${s}`]! in DATA_CIVS ? sp[`c${s}`]! : dflt.civ;
  const age = clampInt(sp[`a${s}`], 1, 4, 4);
  const options = unitsFor(all, civ, age);
  const asked = sp[`u${s}`] ? all.find((u) => u.baseId === sp[`u${s}`]) : undefined;
  const wanted: [string | undefined, number][] = asked
    ? [[closestUnit(options, asked)?.baseId, clampInt(sp[`n${s}`], 1, 150, 10)]]
    : dflt.units.map(([id, n]) => [options.find((u) => u.baseId === id)?.baseId, n]);
  const rows = wanted.filter((w): w is [string, number] => !!w[0]).map(([baseId, count], i) => ({ baseId, count, key: (s === "a" ? 1 : 50) + i }));
  if (!rows.length && options[0]) rows.push({ baseId: options[0].baseId, count: 10, key: s === "a" ? 1 : 50 });
  return { civ, age, stance: "attackMove" as const, forge: clampInt(sp[`f${s}`], 0, 3, 0), rows };
}

async function Simulator({ searchParams }: { searchParams: Promise<Search> }) {
  const lang = (await getLocale()) as Lang;
  const t = await getTranslations("Aoe4ArmySim");
  const sp = await searchParams;
  const all = (await getToolUnits()).filter((u) => u.combat);
  if (!all.length) return <p className="text-muted-foreground">{t("noData")}</p>;
  const initial: SimInitial = {
    a: initialArmy(all, sp, "a", { civ: "en", units: [["longbowman", 20], ["knight", 6]] }),
    b: initialArmy(all, sp, "b", { civ: "fr", units: [["royal-knight", 14], ["spearman", 12]] }),
    distance: clampInt(sp.d, 4, 60, 20),
  };
  return (
    <ArmySimulator
      // Only the two starting civs are sent; another civ is fetched when picked (a 1 MB page before).
      units={all.filter((u) => u.civs.includes(initial.a.civ) || u.civs.includes(initial.b.civ))}
      civs={CIVS.map((c) => ({ code: c, label: civLabel(DATA_CIVS[c], lang) }))}
      ageLabels={[1, 2, 3, 4].map((a) => ageName(a, lang))}
      initial={initial}
    />
  );
}

export default function SimulatorPage({ searchParams }: PageProps<"/[locale]/aoe4/outils/simulateur">) {
  const t = useTranslations("Aoe4ArmySim");
  return (
    <section className="space-y-5">
      <div className="space-y-1">
        <h1 className="text-4xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="text-muted-foreground">{t("subtitle")}</p>
      </div>
      <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("loading")}</p>}>
        <Simulator searchParams={searchParams as Promise<Search>} />
      </Suspense>
    </section>
  );
}
