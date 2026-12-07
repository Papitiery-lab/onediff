import { Link } from "@/i18n/navigation";
import { Suspense } from "react";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import { AGE_NAMES } from "@/games/aoe4/data/catalog";
import { DATA_CIVS } from "@/games/aoe4/data/civs";
import { equalCost, simulate, type FightResult, type Hit } from "@/games/aoe4/tools/combat";
import { closestUnit, getToolUnits, unitsFor, type ToolUnit } from "@/games/aoe4/tools/units";
import { AutoSubmitSelect } from "@/components/common/auto-submit-select";
import { withParams } from "@/components/common/filter-links";
import { FightReplay } from "@/games/aoe4/components/fight-replay";
import { cn } from "@/lib/utils";

export const metadata = { title: "Simulateur de combat AoE IV" };

const PATH = "/aoe4/outils/simulateur";
type Search = Partial<Record<"ca" | "aa" | "ua" | "na" | "fa" | "cb" | "ab" | "ub" | "nb" | "fb" | "go", string>>;

const CIVS = Object.keys(DATA_CIVS).sort((a, b) => civLabel(DATA_CIVS[a]).localeCompare(civLabel(DATA_CIVS[b]), "fr"));
const FORGE = ["Aucune", "Niveau 1", "Niveau 2", "Niveau 3"];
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
  return (
    <fieldset className={cn("space-y-3 rounded-xl border border-border border-t-4 bg-card/60 p-4", accent)}>
      <legend className="sr-only">{title}</legend>
      <p className="font-pixel text-sm uppercase">{title}</p>
      <label className="block space-y-1 text-sm">
        <span className="text-muted-foreground">Civilisation</span>
        {/* Units depend on the civilization and the age: picking one reloads the list for it. */}
        <AutoSubmitSelect name={`c${s}`} defaultValue={side.civ} aria-label="Civilisation" className={field}>
          {CIVS.map((c) => (
            <option key={c} value={c}>
              {civLabel(DATA_CIVS[c])}
            </option>
          ))}
        </AutoSubmitSelect>
      </label>
      <label className="block space-y-1 text-sm">
        <span className="text-muted-foreground">Âge</span>
        <AutoSubmitSelect name={`a${s}`} defaultValue={side.age} className={field}>
          {[1, 2, 3, 4].map((a) => (
            <option key={a} value={a}>
              {AGE_NAMES[a]}
            </option>
          ))}
        </AutoSubmitSelect>
      </label>
      <label className="block space-y-1 text-sm">
        <span className="text-muted-foreground">Unité</span>
        <select key={`${side.civ}-${side.age}`} name={`u${s}`} defaultValue={side.unit.baseId} aria-label="Unité" className={field}>
          {side.units.map((u) => (
            <option key={u.baseId} value={u.baseId}>
              {u.name}
            </option>
          ))}
        </select>
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="block space-y-1 text-sm">
          <span className="text-muted-foreground">Nombre</span>
          <input name={`n${s}`} type="number" min={1} max={200} defaultValue={side.count} className={field} />
        </label>
        <label className="block space-y-1 text-sm">
          <span className="text-muted-foreground">Forge</span>
          <select name={`f${s}`} defaultValue={side.forge} className={field}>
            {FORGE.map((f, i) => (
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

const sec = (n: number) => `${n.toString().replace(".", ",")} s`;
const num = (n: number) => (Math.round(n * 10) / 10).toString().replace(".", ",");

function StatsTable({ a, b, r }: { a: SideIn; b: SideIn; r: FightResult }) {
  const hitText = (h: Hit) => `${num(h.damage)}${h.bonus ? ` (dont +${h.bonus} bonus)` : ""}`;
  const rows: [string, string, string][] = [
    ["Coût", `${a.unit.costs.total}`, `${b.unit.costs.total}`],
    ["Points de vie", `${a.unit.hitpoints}`, `${b.unit.hitpoints}`],
    ["Armure corps à corps / distance", `${a.unit.armor.melee + a.forge} / ${a.unit.armor.ranged + a.forge}`, `${b.unit.armor.melee + b.forge} / ${b.unit.armor.ranged + b.forge}`],
    ["Dégâts par coup contre l'autre", hitText(r.hitA), hitText(r.hitB)],
    ["Dégâts par seconde contre l'autre", num(r.hitA.dps), num(r.hitB.dps)],
    ["Portée", r.hitA.type === "ranged" ? num(r.hitA.range) : "corps à corps", r.hitB.type === "ranged" ? num(r.hitB.range) : "corps à corps"],
    ["Vitesse", num(a.unit.speed), num(b.unit.speed)],
    ["Temps de production", sec(a.unit.costs.time), sec(b.unit.costs.time)],
  ];
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border text-left">
            <th className="py-2 pr-4 font-pixel text-xs font-normal uppercase">Comparaison</th>
            <th className="py-2 pr-4 font-medium">
              <Link href={`/aoe4/encyclopedie/unites/${a.unit.baseId}`} className="hover:text-brand-text">{a.unit.name}</Link>
            </th>
            <th className="py-2 font-medium">
              <Link href={`/aoe4/encyclopedie/unites/${b.unit.baseId}`} className="hover:text-brand-text">{b.unit.name}</Link>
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
  const sp = await searchParams;
  const all = await getToolUnits();
  const a = readSide(all, sp, "a", { civ: "fr", unit: ["royal-knight", "knight"], count: 10 });
  const b = readSide(all, sp, "b", { civ: "en", unit: ["spearman"], count: 15 });
  if (!a || !b) return <p className="text-muted-foreground">Données des unités indisponibles pour le moment.</p>;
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
          <SideForm s="a" side={a} title="Armée A" accent="border-t-brand" />
          <SideForm s="b" side={b} title="Armée B" accent="border-t-teal" />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button name="go" value="1" className="inline-flex h-10 items-center bg-brand px-4 text-sm font-medium text-on-brand btn-press">Lancer le combat</button>
          <Link href={withParams(PATH, {}, params({ nb: String(fair) }))} className="text-sm text-brand-text hover:underline">
            À ressources égales ({fair} {b.unit.name})
          </Link>
          <Link href={withParams(PATH, {}, swap)} className="text-sm text-brand-text hover:underline">
            Inverser les camps
          </Link>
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
          a={{ name: a.unit.name, civ: civLabel(DATA_CIVS[a.civ]), icon: a.unit.icon, count: a.count, hitpoints: a.unit.hitpoints, ranged: r.hitA.type === "ranged" }}
          b={{ name: b.unit.name, civ: civLabel(DATA_CIVS[b.civ]), icon: b.unit.icon, count: b.count, hitpoints: b.unit.hitpoints, ranged: r.hitB.type === "ranged" }}
        />
        <dl className="grid grid-cols-2 gap-4 border-t border-border pt-4 text-sm sm:grid-cols-4">
          <div>
            <dt className="text-muted-foreground">Durée</dt>
            <dd className="text-xl font-semibold tabular-nums">{sec(r.duration)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Survivants</dt>
            <dd className="text-xl font-semibold tabular-nums">{win ? `${left} / ${win.count}` : "0"}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Pertes de A</dt>
            <dd className="text-xl font-semibold tabular-nums">
              {r.lost.a.toLocaleString("fr-FR")} <span className="text-xs font-normal text-muted-foreground">/ {(a.unit.costs.total * a.count).toLocaleString("fr-FR")}</span>
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Pertes de B</dt>
            <dd className="text-xl font-semibold tabular-nums">
              {r.lost.b.toLocaleString("fr-FR")} <span className="text-xs font-normal text-muted-foreground">/ {(b.unit.costs.total * b.count).toLocaleString("fr-FR")}</span>
            </dd>
          </div>
        </dl>
      </section>

      <StatsTable a={a} b={b} r={r} />

      <p className="text-xs text-muted-foreground">
        Terrain ouvert, sans micro ni capacités. Forge : +1 attaque et +1 armure par niveau. Données : data.aoe4world.com.
      </p>
    </div>
  );
}

export default function SimulatorPage({ searchParams }: PageProps<"/[locale]/aoe4/outils/simulateur">) {
  return (
    <section className="space-y-5">
      <h1 className="text-4xl font-semibold tracking-tight">Simulateur de combat</h1>
      <Suspense fallback={<p className="animate-pulse text-muted-foreground">Chargement des unités…</p>}>
        <Simulator searchParams={searchParams as Promise<Search>} />
      </Suspense>
    </section>
  );
}
