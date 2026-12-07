import { pick } from "@/i18n/format";
import { toolName } from "@/games/aoe4/tools/unit-name";
import { pageTitle } from "@/i18n/page-title";
import { Link } from "@/i18n/navigation";
import { Suspense } from "react";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import { ageName } from "@/games/aoe4/data/catalog";
import { DATA_CIVS } from "@/games/aoe4/data/civs";
import { equalCost, simulate, type FightResult, type Hit } from "@/games/aoe4/tools/combat";
import { closestUnit, getToolUnits, unitsFor, type ToolUnit } from "@/games/aoe4/tools/units";
import { AutoSubmitSelect } from "@/components/common/auto-submit-select";
import { withParams } from "@/components/common/filter-links";
import { FightReplay } from "@/games/aoe4/components/fight-replay";
import { cn } from "@/lib/utils";
import { getTranslations, getLocale } from "next-intl/server";
import { useTranslations, useLocale } from "next-intl";
import type { Lang } from "@/i18n/format";
import { intlLocale } from "@/i18n/format";

export const generateMetadata = pageTitle("simulator");

const PATH = "/aoe4/outils/simulateur";
type Search = Partial<Record<"ca" | "aa" | "ua" | "na" | "fa" | "cb" | "ab" | "ub" | "nb" | "fb" | "go", string>>;

const CIVS = Object.keys(DATA_CIVS).sort((a, b) => civLabel(DATA_CIVS[a]).localeCompare(civLabel(DATA_CIVS[b]), "fr"));
const FORGE = (lang: string) => [pick(lang, "Aucune", "None"), pick(lang, "Niveau 1", "Level 1"), pick(lang, "Niveau 2", "Level 2"), pick(lang, "Niveau 3", "Level 3")];
const clampInt = (v: string | undefined, min: number, max: number, dflt: number) => {
  const n = Number.parseInt(v ?? "", 10);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : dflt;
};

type SideIn = { civ: string; age: number; units: ToolUnit[]; unit: ToolUnit; count: number; forge: number };

function readSide(all: ToolUnit[], sp: Search, s: "a" | "b", dflt: { civ: string; unit: string[]; count: number }): SideIn | null {
  const civ = sp[`c${s}`] && sp[`c${s}`]! in DATA_CIVS ? sp[`c${s}`]! : dflt.civ;
  const age = clampInt(sp[`a${s}`], 1, 4, 3);
  const units = unitsFor(all, civ, age);
  // A unit this civ does not have at this age (the civ or age just changed): its closest equivalent.
  const asked = sp[`u${s}`] ? all.find((u) => u.baseId === sp[`u${s}`]) : undefined;
  const unit = closestUnit(units, asked) ?? dflt.unit.map((id) => units.find((u) => u.baseId === id)).find(Boolean) ?? units[0];
  if (!unit) return null;
  return { civ, age, units, unit, count: clampInt(sp[`n${s}`], 1, 200, dflt.count), forge: clampInt(sp[`f${s}`], 0, 3, 0) };
}

const field = "h-10 w-full rounded-md border border-border bg-card px-3 text-base sm:text-sm";

function SideForm({ s, side, title, accent }: { s: "a" | "b"; side: SideIn; title: string; accent: string }) {
  const lang = useLocale() as Lang;
  const t = useTranslations("Aoe4SimTool");
  return (
    <fieldset className={cn("space-y-3 rounded-xl border border-border border-t-4 bg-card/60 p-4", accent)}>
      <legend className="sr-only">{title}</legend>
      <p className="font-pixel text-sm uppercase">{title}</p>
      <label className="block space-y-1 text-sm">
        <span className="text-muted-foreground">{t("civilization")}</span>
        {/* Units depend on the civilization and the age: picking one reloads the list for it. */}
        <AutoSubmitSelect name={`c${s}`} defaultValue={side.civ} aria-label={t("civilization")} className={field}>
          {CIVS.map((c) => (
            <option key={c} value={c}>
              {civLabel(DATA_CIVS[c], lang)}
            </option>
          ))}
        </AutoSubmitSelect>
      </label>
      <label className="block space-y-1 text-sm">
        <span className="text-muted-foreground">{t("age")}</span>
        <AutoSubmitSelect name={`a${s}`} defaultValue={side.age} className={field}>
          {[1, 2, 3, 4].map((a) => (
            <option key={a} value={a}>
              {ageName(a, lang)}
            </option>
          ))}
        </AutoSubmitSelect>
      </label>
      <label className="block space-y-1 text-sm">
        <span className="text-muted-foreground">{t("unit")}</span>
        <select key={`${side.civ}-${side.age}`} name={`u${s}`} defaultValue={side.unit.baseId} aria-label={t("unit")} className={field}>
          {side.units.map((u) => (
            <option key={u.baseId} value={u.baseId}>
              {toolName(u, lang)}
            </option>
          ))}
        </select>
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="block space-y-1 text-sm">
          <span className="text-muted-foreground">{t("count")}</span>
          <input name={`n${s}`} type="number" min={1} max={200} defaultValue={side.count} className={field} />
        </label>
        <label className="block space-y-1 text-sm">
          <span className="text-muted-foreground">{t("blacksmith")}</span>
          <select name={`f${s}`} defaultValue={side.forge} className={field}>
            {FORGE(lang).map((f, i) => (
              <option key={f} value={i}>
                {f}
              </option>
            ))}
          </select>
        </label>
      </div>
    </fieldset>
  );
}

const numIn = (lang: string) => (n: number) => (Math.round(n * 10) / 10).toLocaleString(lang === "en" ? "en-US" : "fr-FR", { maximumFractionDigits: 1 });
const secIn = (lang: string) => (n: number) => `${numIn(lang)(n)} s`;

function StatsTable({ a, b, r }: { a: SideIn; b: SideIn; r: FightResult }) {
  const t = useTranslations("Aoe4SimTool");
  const lang = useLocale();
  const num = numIn(lang);
  const sec = secIn(lang);
  const hitText = (h: Hit) => `${num(h.damage)}${h.bonus ? ` (${t("ofWhichBonus", { n: h.bonus })})` : ""}`;
  const rows: [string, string, string][] = [
    [t("rowCost"), `${a.unit.costs.total}`, `${b.unit.costs.total}`],
    [t("rowHp"), `${a.unit.hitpoints}`, `${b.unit.hitpoints}`],
    [t("rowArmor"), `${a.unit.armor.melee + a.forge} / ${a.unit.armor.ranged + a.forge}`, `${b.unit.armor.melee + b.forge} / ${b.unit.armor.ranged + b.forge}`],
    [t("rowHit"), hitText(r.hitA), hitText(r.hitB)],
    [t("rowDps"), num(r.hitA.dps), num(r.hitB.dps)],
    [t("rowRange"), r.hitA.type === "ranged" ? num(r.hitA.range) : t("rowMelee"), r.hitB.type === "ranged" ? num(r.hitB.range) : t("rowMelee")],
    [t("rowSpeed"), num(a.unit.speed), num(b.unit.speed)],
    [t("rowTime"), sec(a.unit.costs.time), sec(b.unit.costs.time)],
  ];
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border text-left">
            <th className="py-2 pr-4 font-pixel text-xs font-normal uppercase">{t("comparison")}</th>
            <th className="py-2 pr-4 font-medium">
              <Link href={`/aoe4/encyclopedie/unites/${a.unit.baseId}`} className="hover:text-brand-text">{toolName(a.unit, lang)}</Link>
            </th>
            <th className="py-2 font-medium">
              <Link href={`/aoe4/encyclopedie/unites/${b.unit.baseId}`} className="hover:text-brand-text">{toolName(b.unit, lang)}</Link>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border tabular-nums">
          {rows.map(([k, x, y]) => (
            <tr key={k}>
              <td className="py-2 pr-4 text-muted-foreground">{k}</td>
              <td className="py-2 pr-4">{x}</td>
              <td className="py-2">{y}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

async function Simulator({ searchParams }: { searchParams: Promise<Search> }) {
  const lang = (await getLocale()) as Lang;
  const t = await getTranslations("Aoe4SimTool");
  const sp = await searchParams;
  const all = await getToolUnits();
  const a = readSide(all, sp, "a", { civ: "fr", unit: ["royal-knight", "knight"], count: 10 });
  const b = readSide(all, sp, "b", { civ: "en", unit: ["spearman"], count: 15 });
  if (!a || !b) return <p className="text-muted-foreground">{t("unitDataIsNotAvailable")}</p>;
  const r = simulate({ unit: a.unit, count: a.count, forge: a.forge }, { unit: b.unit, count: b.count, forge: b.forge });
  const params = (o: Partial<Search>): Record<string, string> => ({
    ca: a.civ, aa: String(a.age), ua: a.unit.baseId, na: String(a.count), fa: String(a.forge),
    cb: b.civ, ab: String(b.age), ub: b.unit.baseId, nb: String(b.count), fb: String(b.forge), ...o,
  } as Record<string, string>);
  const fair = equalCost(a.unit, a.count, b.unit);
  const swap = params({ ca: b.civ, aa: String(b.age), ua: b.unit.baseId, na: String(b.count), fa: String(b.forge), cb: a.civ, ab: String(a.age), ub: a.unit.baseId, nb: String(a.count), fb: String(a.forge) });

  const win = r.winner === "a" ? a : r.winner === "b" ? b : null;
  const left = r.winner === "a" ? r.survivors.a : r.survivors.b;

  return (
    <div className="space-y-8">
      <form action={PATH} className="space-y-4">
        <div className="grid gap-4 md:grid-cols-2">
          <SideForm s="a" side={a} title={t("armyA")} accent="border-t-brand" />
          <SideForm s="b" side={b} title={t("armyB")} accent="border-t-teal" />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button name="go" value="1" className="inline-flex h-10 items-center bg-brand px-4 text-sm font-medium text-on-brand btn-press">{t("startTheFight")}</button>
          <Link href={withParams(PATH, {}, params({ nb: String(fair) }))} className="text-sm text-brand-text hover:underline">
            {t("withEqualResources")}{fair} {toolName(b.unit, lang)})
          </Link>
          <Link href={withParams(PATH, {}, swap)} className="text-sm text-brand-text hover:underline">
            {t("swapSides")}</Link>
        </div>
      </form>

      <section className="space-y-6 rounded-xl border border-border bg-card/60 p-5 shadow-stack">
        <FightReplay
          key={JSON.stringify(params({}))}
          autoStart={sp.go === "1"}
          frames={r.frames}
          duration={r.duration}
          approach={r.approach}
          firstStrike={r.firstStrike}
          winner={r.winner}
          a={{ name: toolName(a.unit, lang), civ: civLabel(DATA_CIVS[a.civ], lang), icon: a.unit.icon, count: a.count, hitpoints: a.unit.hitpoints, ranged: r.hitA.type === "ranged" }}
          b={{ name: toolName(b.unit, lang), civ: civLabel(DATA_CIVS[b.civ], lang), icon: b.unit.icon, count: b.count, hitpoints: b.unit.hitpoints, ranged: r.hitB.type === "ranged" }}
        />
        <dl className="grid grid-cols-2 gap-4 border-t border-border pt-4 text-sm sm:grid-cols-4">
          <div>
            <dt className="text-muted-foreground">{t("duration")}</dt>
            <dd className="text-xl font-semibold tabular-nums">{secIn(lang)(r.duration)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">{t("survivors")}</dt>
            <dd className="text-xl font-semibold tabular-nums">{win ? `${left} / ${win.count}` : "0"}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">{t("aSLosses")}</dt>
            <dd className="text-xl font-semibold tabular-nums">
              {r.lost.a.toLocaleString(intlLocale(lang))} <span className="text-xs font-normal text-muted-foreground">/ {(a.unit.costs.total * a.count).toLocaleString(intlLocale(lang))}</span>
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">{t("bSLosses")}</dt>
            <dd className="text-xl font-semibold tabular-nums">
              {r.lost.b.toLocaleString(intlLocale(lang))} <span className="text-xs font-normal text-muted-foreground">/ {(b.unit.costs.total * b.count).toLocaleString(intlLocale(lang))}</span>
            </dd>
          </div>
        </dl>
      </section>

      <StatsTable a={a} b={b} r={r} />

      <p className="text-xs text-muted-foreground">
        {t("openGroundNoMicroOr")}</p>
    </div>
  );
}

export default function SimulatorPage({ searchParams }: PageProps<"/[locale]/aoe4/outils/simulateur">) {
  const t = useTranslations("Aoe4SimTool");
  return (
    <section className="space-y-5">
      <h1 className="text-4xl font-semibold tracking-tight">{t("combatSimulator")}</h1>
      <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("loadingUnits")}</p>}>
        <Simulator searchParams={searchParams as Promise<Search>} />
      </Suspense>
    </section>
  );
}
