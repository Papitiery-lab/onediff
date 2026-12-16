import { Suspense } from "react";
import { autoSeo } from "@/core/site/seo";
import { getLocale, getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/common/empty-state";
import type { Lang } from "@/i18n/format";
import { getArmory, getTalentTree, type TalentTree } from "@/games/wow/blizzard";
import { isRegion } from "@/games/wow/model";
import { Tree, type Tone } from "@/games/wow/components/armory";
import { TalentSim } from "@/games/wow/components/talent-sim";
import { WowSources } from "@/games/wow/components/wow-parts";

export async function generateMetadata() {
  return autoSeo("/wow/talents", (await getTranslations("Wow"))("talentsPageTitle"));
}

type Sp = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim().slice(0, 40) ?? "";
type Who = { region: string; realm: string; name: string };
const who = (sp: Sp, k: "a" | "b"): Who | null => {
  const region = one(sp[`${k}r`]) || "eu";
  const realm = one(sp[`${k}realm`]);
  const name = one(sp[`${k}name`]);
  return realm && name && isRegion(region) ? { region, realm, name } : null;
};

function Field({ k, label, sp, t }: { k: "a" | "b"; label: string; sp: Sp; t: Awaited<ReturnType<typeof getTranslations<"Wow">>> }) {
  const input = "h-11 min-w-0 rounded-lg border border-border bg-background px-3 text-sm";
  return (
    <fieldset className="space-y-2 rounded-xl border border-border bg-card p-3">
      <legend className="px-1 text-sm font-semibold">{label}</legend>
      <div className="grid grid-cols-[5rem_1fr] gap-2">
        <select name={`${k}r`} defaultValue={one(sp[`${k}r`]) || "eu"} aria-label={t("region")} className={input}>
          {["eu", "us", "kr", "tw"].map((r) => (
            <option key={r} value={r}>
              {r.toUpperCase()}
            </option>
          ))}
        </select>
        <input name={`${k}realm`} defaultValue={one(sp[`${k}realm`])} placeholder={t("realm")} aria-label={t("realm")} autoCapitalize="off" className={input} />
      </div>
      <input name={`${k}name`} defaultValue={one(sp[`${k}name`])} placeholder={t("character")} aria-label={t("character")} className={`${input} w-full`} />
    </fieldset>
  );
}

type Loaded = { who: Who; spec: string; specId: number; selected: number[]; talents: { id: number; name: string }[]; tree: TalentTree | null };

async function load(w: Who, loc: string): Promise<Loaded | null> {
  const armory = await getArmory(w.region, w.realm, w.name, loc);
  const s = armory?.specs.find((x) => x.active && x.specId) ?? armory?.specs.find((x) => x.talents.length > 0 && x.specId);
  if (!s?.specId) return null;
  const tree = await getTalentTree(s.specId, loc, w.region);
  return { who: w, spec: s.spec, specId: s.specId, selected: s.talents.map((x) => x.id), talents: s.talents, tree };
}

async function Result({ searchParams }: { searchParams: Promise<Sp> }) {
  const [sp, t, lang] = await Promise.all([searchParams, getTranslations("Wow"), getLocale() as Promise<Lang>]);
  const loc = lang === "fr" ? "fr_FR" : "en_GB";
  const [wa, wb] = [who(sp, "a"), who(sp, "b")];
  if (!wa && !wb) return <EmptyState>{t("talentsHint")}</EmptyState>;
  const [a, b] = await Promise.all([wa ? load(wa, loc) : null, wb ? load(wb, loc) : null]);
  const missing = [wa && !a ? wa.name : null, wb && !b ? wb.name : null].filter(Boolean);
  const same = a && b && a.specId === b.specId && a.tree;
  const base = a?.tree ? a : b?.tree ? b : null;
  const initial = one(sp.n) ? one(sp.n).split(".").map(Number).filter(Number.isInteger) : null;

  let compare: React.ReactNode = null;
  if (same && a.tree) {
    const sa = new Set(a.selected);
    const sb = new Set(b.selected);
    const tone = (n: { talentIds: number[] }): Tone => {
      const ia = n.talentIds.some((i) => sa.has(i));
      const ib = n.talentIds.some((i) => sb.has(i));
      return ia && ib ? "on" : ia ? "a" : ib ? "b" : "off";
    };
    const onlyA = a.talents.filter((x) => !sb.has(x.id));
    const onlyB = b.talents.filter((x) => !sa.has(x.id));
    compare = (
      <section className="space-y-4 rounded-xl border border-border bg-card p-4">
        <h2 className="text-lg font-semibold">{t("talentsCompare", { spec: a.spec })}</h2>
        <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
          <span className="text-brand-text">● {t("talentsCommon", { n: a.talents.length - onlyA.length })}</span>
          <span className="text-info-text">● {a.who.name}</span>
          <span className="text-danger">● {b.who.name}</span>
        </p>
        <div className="grid gap-6 lg:grid-cols-2">
          <Tree title={t("classTree")} nodes={a.tree.classNodes} selected={sa} tone={tone} />
          <Tree title={t("specTree")} nodes={a.tree.specNodes} selected={sa} tone={tone} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {[
            { who: a.who.name, list: onlyA, cls: "text-info-text" },
            { who: b.who.name, list: onlyB, cls: "text-danger" },
          ].map((c) => (
            <div key={c.who} className="rounded-lg border border-border p-3">
              <h3 className={`text-sm font-semibold ${c.cls}`}>{t("talentsOnly", { name: c.who })}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{c.list.length ? c.list.map((x) => x.name).join(", ") : t("talentsNothing")}</p>
            </div>
          ))}
        </div>
      </section>
    );
  } else if (a && b) {
    compare = (
      <>
        <EmptyState>{t("talentsDifferentSpec", { a: a.spec, b: b.spec })}</EmptyState>
        {[a, b].map((x) =>
          x.tree ? (
            <section key={x.who.name} className="space-y-3 rounded-xl border border-border bg-card p-4">
              <h2 className="text-lg font-semibold">{x.who.name} · {x.spec}</h2>
              <div className="grid gap-6 lg:grid-cols-2">
                <Tree title={t("classTree")} nodes={x.tree.classNodes} selected={new Set(x.selected)} />
                <Tree title={t("specTree")} nodes={x.tree.specNodes} selected={new Set(x.selected)} />
              </div>
            </section>
          ) : null,
        )}
      </>
    );
  }

  return (
    <div className="space-y-6">
      {missing.length > 0 && <EmptyState>{t("talentsMissing", { names: missing.join(", ") })}</EmptyState>}
      {compare}
      {base?.tree && (
        <section className="space-y-3 rounded-xl border border-border bg-card p-4">
          <h2 className="text-lg font-semibold">{t("simTitle", { spec: base.spec })}</h2>
          <TalentSim
            classNodes={base.tree.classNodes}
            specNodes={base.tree.specNodes}
            initial={initial ?? (base.tree.classNodes.concat(base.tree.specNodes).filter((n) => n.talentIds.some((i) => base.selected.includes(i))).map((n) => n.id))}
            labels={{ classTree: t("classTree"), specTree: t("specTree"), reset: t("simReset"), points: t("simPoints"), share: t("simShare"), copied: t("simCopied"), hint: t("simHint") }}
          />
        </section>
      )}
    </div>
  );
}

async function Body({ searchParams }: { searchParams: Promise<Sp> }) {
  const [t, sp] = await Promise.all([getTranslations("Wow"), searchParams]);
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-3xl font-semibold tracking-tight">{t("talentsPageTitle")}</h1>
        <p className="max-w-prose text-muted-foreground">{t("talentsPageIntro")}</p>
      </header>
      <form method="get" className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field k="a" label={t("talentsProfileA")} sp={sp} t={t} />
          <Field k="b" label={t("talentsProfileB")} sp={sp} t={t} />
        </div>
        <button type="submit" className="btn-press inline-flex h-11 w-full items-center justify-center rounded-lg bg-brand px-5 font-semibold text-black sm:w-auto">
          {t("talentsGo")}
        </button>
      </form>
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted/60" />}>
        <Result searchParams={searchParams} />
      </Suspense>
      <WowSources />
    </div>
  );
}

export default function Page(props: PageProps<"/[locale]/wow/talents">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted/60" />}>
      <Body searchParams={props.searchParams} />
    </Suspense>
  );
}
