import { Link } from "@/i18n/navigation";
import { Suspense } from "react";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import { AGE_NAMES } from "@/games/aoe4/data/catalog";
import { DATA_CIVS } from "@/games/aoe4/data/civs";
import { equalCost, simulate, type FightResult, type Hit } from "@/games/aoe4/tools/combat";
import { getToolUnits, unitsFor, type ToolUnit } from "@/games/aoe4/tools/units";
import { withParams } from "@/components/common/filter-links";
import { cn } from "@/lib/utils";

export const metadata = { title: "Simulateur de combat AoE IV" };

const PATH = "/aoe4/outils/simulateur";
type Search = Partial<Record<"ca" | "aa" | "ua" | "na" | "fa" | "cb" | "ab" | "ub" | "nb" | "fb", string>>;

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
  const unit = units.find((u) => u.baseId === sp[`u${s}`]) ?? dflt.unit.map((id) => units.find((u) => u.baseId === id)).find(Boolean) ?? units[0];
  if (!unit) return null;
  return { civ, age, units, unit, count: clampInt(sp[`n${s}`], 1, 200, dflt.count), forge: clampInt(sp[`f${s}`], 0, 3, 0) };
}

const field = "h-10 w-full rounded-md border border-border bg-card px-3 text-base sm:text-sm";

function SideForm({ s, side, title, accent }: { s: "a" | "b"; side: SideIn; title: string; accent: string }) {
  return (
    <fieldset className={cn("space-y-3 border border-foreground/20 border-t-4 p-4", accent)}>
      <legend className="sr-only">{title}</legend>
      <p className="font-pixel text-sm uppercase">{title}</p>
      <label className="block space-y-1 text-sm">
        <span className="text-muted-foreground">Civilisation</span>
        <select name={`c${s}`} defaultValue={side.civ} className={field}>
          {CIVS.map((c) => (
            <option key={c} value={c}>
              {civLabel(DATA_CIVS[c])}
            </option>
          ))}
        </select>
      </label>
      <label className="block space-y-1 text-sm">
        <span className="text-muted-foreground">Âge</span>
        <select name={`a${s}`} defaultValue={side.age} className={field}>
          {[1, 2, 3, 4].map((a) => (
            <option key={a} value={a}>
              {AGE_NAMES[a]}
            </option>
          ))}
        </select>
      </label>
      <label className="block space-y-1 text-sm">
        <span className="text-muted-foreground">Unité</span>
        <select name={`u${s}`} defaultValue={side.unit.baseId} className={field}>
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

function Timeline({ r, a, b }: { r: FightResult; a: SideIn; b: SideIn }) {
  const W = 600;
  const H = 140;
  const tMax = Math.max(1, r.timeline[r.timeline.length - 1].t);
  const nMax = Math.max(a.count, b.count);
  const path = (k: "a" | "b") =>
    r.timeline.map((p, i) => `${i ? "L" : "M"}${((p.t / tMax) * W).toFixed(1)},${(H - (p[k] / nMax) * H).toFixed(1)}`).join(" ");
  return (
    <figure className="space-y-2">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-36 w-full overflow-visible" role="img" aria-label="Unités en vie au fil du combat">
        <line x1={0} y1={H} x2={W} y2={H} className="stroke-border" />
        <path d={path("a")} fill="none" strokeWidth={2.5} className="stroke-brand" vectorEffect="non-scaling-stroke" />
        <path d={path("b")} fill="none" strokeWidth={2.5} className="stroke-teal" vectorEffect="non-scaling-stroke" />
      </svg>
      <figcaption className="flex flex-wrap gap-4 text-xs text-muted-foreground">
        <span><span className="mr-1 inline-block size-2 bg-brand" />{a.unit.name} ({civLabel(DATA_CIVS[a.civ])})</span>
        <span><span className="mr-1 inline-block size-2 bg-teal" />{b.unit.name} ({civLabel(DATA_CIVS[b.civ])})</span>
        <span>Unités en vie, de 0 à {sec(r.duration)}</span>
      </figcaption>
    </figure>
  );
}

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
          <button className="inline-flex h-10 items-center bg-brand px-4 text-sm font-medium text-on-brand btn-press">Lancer le combat</button>
          <Link href={withParams(PATH, {}, params({ nb: String(fair) }))} className="text-sm text-brand-text hover:underline">
            À ressources égales ({fair} {b.unit.name})
          </Link>
          <Link href={withParams(PATH, {}, swap)} className="text-sm text-brand-text hover:underline">
            Inverser les camps
          </Link>
        </div>
      </form>

      <section className="space-y-4 border border-foreground/20 p-5 shadow-stack" aria-live="polite">
        <h2 className="text-lg font-semibold">Résultat</h2>
        <p className="text-2xl font-semibold">
          {win
            ? `${win.unit.name} (${civLabel(DATA_CIVS[win.civ])}) gagne en ${sec(r.duration)}`
            : r.duration >= 300
              ? "Personne ne gagne en 5 minutes"
              : "Les deux armées tombent ensemble"}
        </p>
        {win && (
          <p className="text-muted-foreground">
            Survivants : <span className="score text-foreground">{left}</span> sur {win.count}.{" "}
            {left < win.count ? `${Math.round(((win.count - left) / win.count) * 100)} % de l'armée perdue.` : "Aucune perte."}
          </p>
        )}
        <dl className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
          <div>
            <dt className="text-muted-foreground">Ressources perdues par A</dt>
            <dd className="score text-xl">{r.lost.a.toLocaleString("fr-FR")}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Ressources perdues par B</dt>
            <dd className="score text-xl">{r.lost.b.toLocaleString("fr-FR")}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Coût de l&apos;armée A</dt>
            <dd className="score text-xl">{(a.unit.costs.total * a.count).toLocaleString("fr-FR")}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Coût de l&apos;armée B</dt>
            <dd className="score text-xl">{(b.unit.costs.total * b.count).toLocaleString("fr-FR")}</dd>
          </div>
        </dl>
        {r.firstStrike && (
          <p className="text-sm text-muted-foreground">
            {(r.firstStrike === "a" ? a : b).unit.name} tire seul pendant {sec(r.approach)}, le
            temps que l&apos;autre armée arrive au contact.
          </p>
        )}
        <Timeline r={r} a={a} b={b} />
      </section>

      <StatsTable a={a} b={b} r={r} />

      <p className="text-sm text-muted-foreground">
        Modèle simplifié, en terrain ouvert : chaque unité frappe avec sa meilleure arme, dégâts bonus et armures compris, et
        l&apos;armée qui porte le plus loin tire pendant que l&apos;autre approche. La forge ajoute 1 d&apos;attaque et 1
        d&apos;armure par niveau. Ne sont pas pris en compte : le micro, les formations, la charge, les capacités et les soins.
        Données de jeu : data.aoe4world.com.
      </p>
    </div>
  );
}

export default function SimulatorPage({ searchParams }: PageProps<"/[locale]/aoe4/outils/simulateur">) {
  return (
    <section className="space-y-5">
      <h1 className="text-4xl font-semibold tracking-tight">Simulateur de combat</h1>
      <Suspense fallback={<p className="text-muted-foreground">Chargement des unités…</p>}>
        <Simulator searchParams={searchParams as Promise<Search>} />
      </Suspense>
    </section>
  );
}
