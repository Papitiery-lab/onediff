import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getUnits, edge, type DataVariation } from "@/games/aoe4/data/counters";
import { getPatchList, getPatchNotes } from "@/games/aoe4/patches/client";
import { civId, unitPatchLines, type PatchNotes } from "@/games/aoe4/patches/parse";
import { tipsForUnit, tipView } from "@/games/aoe4/tips";
import { tipLabels } from "@/games/aoe4/tips/labels";
import { TipList } from "@/games/aoe4/components/tips-browser";
import { DATA_CIVS } from "@/games/aoe4/data/civs";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import { cn } from "@/lib/utils";
import { num, type Lang } from "@/i18n/format";

/**
 * The parts of a unit sheet that point elsewhere (Martin, 17/12, "sans alourdir la navigation":
 * no new page or menu): the creators' tips about the unit, what the last patches changed on it,
 * and a side-by-side against another unit that leads to the fight simulator.
 */

const PATCHES_READ = 5;

/** Tips of the video base about this unit (its family, the ones naming it first). */
export async function UnitTips({ names, lang }: { names: string[]; lang: Lang }) {
  const tips = tipsForUnit(names, 8);
  if (!tips.length) return null;
  const [t, labels] = await Promise.all([getTranslations("Aoe4UnitSheet"), tipLabels(lang)]);
  return (
    <section className="space-y-3">
      <h2 className="text-lg">{t("unitTips")}</h2>
      <TipList tips={tips.map((x) => tipView(x, lang))} labels={labels} shown={3} />
      <p className="text-sm">
        <Link href="/aoe4/encyclopedie/conseils" className="text-brand-text hover:underline">
          {t("allTips")}
        </Link>
      </p>
    </section>
  );
}

async function PatchList({ names, others, lang }: { names: string[]; others: string[]; lang: Lang }) {
  const t = await getTranslations("Aoe4UnitSheet");
  const list = (await getPatchList()).slice(0, PATCHES_READ);
  const notes = (await Promise.all(list.map((p) => getPatchNotes(p)))).filter((n): n is PatchNotes => n !== null);
  const lines = unitPatchLines(names, notes, 6, others);
  if (!lines.length) return <p className="text-sm text-muted-foreground">{t("patchNone", { n: notes.length })}</p>;
  const TONE = { buff: "text-success", nerf: "text-danger", fix: "text-muted-foreground", change: "text-info" } as const;
  return (
    <ul className="space-y-2 text-sm">
      {lines.map((l, i) => (
        <li key={i} className="flex flex-wrap items-baseline gap-x-2">
          <span className={cn("shrink-0 text-xs font-medium uppercase", TONE[l.effect])}>{t(`effect.${l.effect}`)}</span>
          <span className="min-w-0 flex-1">
            {l.civs.length > 0 && <span className="text-muted-foreground">{l.civs.map((c) => civLabel(civId(c), lang)).join(", ")} · </span>}
            <span lang="en">{l.text}</span>{" "}
            <Link href={`/aoe4/patchs?patch=${encodeURIComponent(l.patch)}`} className="text-xs text-muted-foreground hover:text-foreground">
              {l.patch.replace(/^(Patch|Update|Hotfix) /, "")}
            </Link>
          </span>
        </li>
      ))}
    </ul>
  );
}

/** What the last patches changed on the unit (official English text, from the wiki like the Patches page). */
export async function UnitPatches({ names, others, lang }: { names: string[]; others: string[]; lang: Lang }) {
  const t = await getTranslations("Aoe4UnitSheet");
  return (
    <section className="space-y-3">
      <h2 className="text-lg">{t("patchChanges")}</h2>
      <Suspense fallback={<p className="text-sm text-muted-foreground">{t("patchLoading")}</p>}>
        <PatchList names={names} others={others} lang={lang} />
      </Suspense>
    </section>
  );
}

type Option = { id: string; name: string };

const pickFor = (vs: DataVariation[], age: number, civ?: string) => {
  let best: DataVariation | undefined;
  for (const v of vs) if (v.age <= age && (!civ || v.civs.includes(civ)) && (!best || v.age > best.age)) best = v;
  return best ?? vs.filter((v) => !civ || v.civs.includes(civ)).sort((a, b) => a.age - b.age)[0];
};
const armorOf = (v: DataVariation, type: string) => v.armor?.find((a) => a.type === type)?.value ?? 0;
const mainWeapon = (v: DataVariation) => v.weapons?.[0];

/**
 * Side by side with another fighting unit (?vs=), at the sheet's age: the figures, who wins the
 * trade at equal resources (the same reading as "Gagne l'échange contre"), and the simulator.
 * A plain GET form: no script, and the address can be shared.
 */
export async function UnitCompare({ id, name, age, civ, vs, options, lang }: { id: string; name: string; age: number; civ?: string; vs?: string; options: Option[]; lang: Lang }) {
  const t = await getTranslations("Aoe4UnitSheet");
  const other = options.find((o) => o.id === vs);
  const units = other ? await getUnits().catch(() => []) : [];
  const a = units.find((u) => u.id === id);
  const b = other && units.find((u) => u.id === other.id);
  const va = a && pickFor(a.variations, age, civ);
  const vb = b && pickFor(b.variations, age);
  const fight = va && vb ? edge(va, vb).edge : null;
  const civA = civ ?? va?.civs[0];
  const civB = vb?.civs[0];
  const sim = va && vb && civA && civB
    ? `/aoe4/outils/simulateur?${new URLSearchParams({ ca: civA, aa: String(va.age), ua: va.baseId, na: "10", cb: civB, ab: String(vb.age), ub: vb.baseId, nb: String(Math.max(1, Math.round((10 * (va.costs?.total ?? 1)) / (vb.costs?.total || 1)))) })}`
    : null;
  const rows: [string, (v: DataVariation) => string][] = [
    [t("cost"), (v) => String(v.costs?.total ?? "—")],
    [t("hp"), (v) => String(v.hitpoints ?? "—")],
    [t("meleeArmor"), (v) => String(armorOf(v, "melee"))],
    [t("rangedArmor"), (v) => String(armorOf(v, "ranged"))],
    [t("damage"), (v) => String(mainWeapon(v)?.damage ?? "—")],
    [t("attackInterval"), (v) => (mainWeapon(v)?.speed ? `${num(mainWeapon(v)!.speed, lang, 2)} s` : "—")],
  ];
  return (
    <section id="comparer" className="space-y-3 scroll-mt-24">
      <h2 className="text-lg">{t("compareTitle")}</h2>
      <form method="get" action="#comparer" className="flex flex-wrap items-center gap-2">
        {civ && <input type="hidden" name="civ" value={civ} />}
        <input type="hidden" name="age" value={age} />
        <label className="sr-only" htmlFor="vs">{t("compareWith")}</label>
        <select id="vs" name="vs" defaultValue={other?.id ?? ""} className="min-h-11 min-w-0 flex-1 rounded-md border border-border bg-card px-3 text-sm sm:max-w-72">
          <option value="" disabled>{t("compareWith")}</option>
          {options.filter((o) => o.id !== id).map((o) => (
            <option key={o.id} value={o.id}>{o.name}</option>
          ))}
        </select>
        <button type="submit" className="min-h-11 rounded-md border border-border px-4 text-sm font-medium hover:border-info/60">
          {t("compareButton")}
        </button>
      </form>
      {va && vb && other && (
        <div className="space-y-3 rounded-xl border border-border bg-card p-4">
          <table className="w-full text-sm tabular-nums">
            <thead>
              <tr className="text-left text-xs text-muted-foreground">
                <th className="py-1 font-normal" />
                <th className="py-1 text-right font-medium text-foreground">{name}</th>
                <th className="py-1 text-right font-medium text-foreground">{other.name}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(([label, f]) => (
                <tr key={label} className="border-t border-border">
                  <td className="py-1.5 text-muted-foreground">{label}</td>
                  <td className="py-1.5 text-right">{f(va)}</td>
                  <td className="py-1.5 text-right">{f(vb)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {fight !== null && (
            <p className="text-sm">
              {fight >= 1.1
                ? t("compareWins", { a: name, b: other.name, x: num(fight, lang, 1) })
                : fight <= 1 / 1.1
                  ? t("compareWins", { a: other.name, b: name, x: num(1 / fight, lang, 1) })
                  : t("compareEven")}
            </p>
          )}
          {sim && (
            <Link href={sim} className="inline-flex min-h-11 items-center text-sm font-medium text-brand-text hover:underline">
              {t("compareSimulate")}
            </Link>
          )}
          {!civ && va.civs.length > 1 && <p className="text-xs text-muted-foreground">{t("compareBaseNote", { civ: civLabel(DATA_CIVS[civA ?? ""] ?? civA ?? "", lang) })}</p>}
        </div>
      )}
    </section>
  );
}
