import { Suspense } from "react";
import { PageBand } from "@/components/common/page-band";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { seoPage } from "@/core/site/seo";
import type { Lang } from "@/i18n/format";
import { FilterLinks } from "@/components/common/filter-links";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import { flagSrc } from "@/games/aoe4/components/civ-flag";
import { isCivSlug } from "@/games/aoe4/data/civ-guide";
import { fandomUrl, getPatchList, getPatchNotes } from "@/games/aoe4/patches/client";
import { civId, type CivChanges, type Effect, type PatchLine } from "@/games/aoe4/patches/parse";
import { translateLine } from "@/games/aoe4/patches/translate-fr";
import { cn } from "@/lib/utils";

const PATH = "/aoe4/patchs";
export const generateMetadata = () => seoPage("patches", PATH);

const MARK: Record<Effect, string> = { buff: "text-success", nerf: "text-danger", fix: "text-muted-foreground", change: "text-info" };
const SYMBOL: Record<Effect, string> = { buff: "▲", nerf: "▼", fix: "✓", change: "●" };
const VERDICT: Record<CivChanges["verdict"], string> = {
  buff: "bg-success text-background",
  nerf: "bg-danger text-background",
  mixed: "border border-border",
  change: "border border-border text-muted-foreground",
  fix: "border border-border text-muted-foreground",
};
const ORDER: CivChanges["verdict"][] = ["buff", "nerf", "mixed", "change", "fix"];

async function Line({ l }: { l: PatchLine }) {
  const [t, lang] = await Promise.all([getTranslations("Aoe4Patches"), getLocale() as Promise<Lang>]);
  const tr = translateLine(l.text, lang);
  if (l.header) return <li className="pt-2 text-sm font-semibold">{tr.text}</li>;
  return (
    <li className={cn("flex gap-2 py-1 text-sm", l.sub && "pl-5")}>
      <span aria-hidden className={cn("w-3 shrink-0 text-center text-xs leading-5", MARK[l.effect])}>
        {SYMBOL[l.effect]}
      </span>
      <span className="sr-only">{t(`effect.${l.effect}`)} :</span>
      <span lang={tr.translated ? lang : "en"} className="min-w-0">
        {tr.text}
        {l.before && l.after && (
          <span lang="fr" className="ml-2 inline-block rounded bg-muted px-1.5 font-mono text-xs tabular-nums">
            {l.before} → <span className={cn("font-bold", MARK[l.effect])}>{l.after}</span>
          </span>
        )}
      </span>
    </li>
  );
}

async function Lines({ lines }: { lines: PatchLine[] }) {
  const t = await getTranslations("Aoe4Patches");
  // Balance first; bug fixes folded away, they rarely change how a civ plays.
  const main = lines.filter((l) => l.effect !== "fix");
  const fixes = lines.filter((l) => l.effect === "fix");
  return (
    <>
      <ul>
        {main.map((l, i) => (
          <Line key={i} l={l} />
        ))}
      </ul>
      {fixes.length > 0 && (
        <details className="mt-2 text-sm">
          <summary className="cursor-pointer text-muted-foreground">{t("fixes", { count: fixes.length })}</summary>
          <ul>
            {fixes.map((l, i) => (
              <Line key={i} l={{ ...l, sub: false }} />
            ))}
          </ul>
        </details>
      )}
    </>
  );
}

async function Notes({ searchParams }: { searchParams: Promise<{ patch?: string }> }) {
  const [{ patch }, list, t, lang] = await Promise.all([searchParams, getPatchList(), getTranslations("Aoe4Patches"), getLocale() as Promise<Lang>]);
  const recent = list.slice(0, 8);
  const current = recent.find((p) => p === patch) ?? recent[0];
  const notes = current ? await getPatchNotes(current) : null;
  if (!current || !notes) return <p className="text-muted-foreground">{t("down")}</p>;

  const civs = [...notes.civs].sort((a, b) => ORDER.indexOf(a.verdict) - ORDER.indexOf(b.verdict));
  const count = (v: CivChanges["verdict"]) => civs.filter((c) => c.verdict === v).length;
  return (
    <>
      <FilterLinks
        label={t("patch")}
        current={current}
        items={recent.map((p, i) => ({ value: p, label: p.replace(/^(Patch|Update|Hotfix) /, ""), href: i === 0 ? PATH : `${PATH}?patch=${encodeURIComponent(p)}` }))}
      />
      <p className="text-sm text-muted-foreground">
        {t("summary", { patch: notes.title, buff: count("buff"), nerf: count("nerf"), mixed: count("mixed") })}
        {notes.date && <> · {new Date(notes.date).toLocaleDateString(lang === "en" ? "en-GB" : "fr-FR", { day: "numeric", month: "long", year: "numeric" })}</>}
      </p>
      <p className="text-xs text-muted-foreground">
        {t("legend")}{" "}
        {notes.officialUrl && (
          <a href={notes.officialUrl} className="underline hover:text-foreground">
            {t("official")}
          </a>
        )}
        {" · "}
        <a href={fandomUrl(notes.title)} className="underline hover:text-foreground">
          {t("source")}
        </a>
      </p>

      {notes.general.length > 0 && (
        <section className="rounded-xl border border-border bg-card p-4">
          <h2 className="text-lg font-semibold">{t("allCivs")}</h2>
          <Lines lines={notes.general} />
        </section>
      )}

      <ul className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {civs.map((c) => {
          const id = civId(c.civs[0]);
          const name = c.civs.map((n) => civLabel(civId(n), lang)).join(" / ");
          return (
            <li key={c.civs.join("/")} id={id} className="min-w-0 scroll-mt-32 break-words rounded-xl border border-border bg-card p-4">
              <div className="flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={flagSrc(id)} alt="" width={52} height={28} className="h-6 w-auto" />
                {isCivSlug(id) ? (
                  <Link href={`/aoe4/encyclopedie/civilisations/${id}`} className="font-medium hover:underline">
                    {name}
                  </Link>
                ) : (
                  <span className="font-medium">{name}</span>
                )}
                <span className={cn("ml-auto rounded px-2 py-0.5 text-xs", VERDICT[c.verdict])}>{t(`verdict.${c.verdict}`)}</span>
              </div>
              <div className="mt-2 border-t border-border pt-1">
                <Lines lines={c.lines} />
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}

export default async function PatchesPage({ searchParams }: PageProps<"/[locale]/aoe4/patchs">) {
  const t = await getTranslations("Aoe4Patches");
  return (
    <section className="space-y-5">
      <PageBand tone="aoe4" title={t("title")} />
      <p className="max-w-2xl text-muted-foreground">{t("intro")}</p>
      <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("loading")}</p>}>
        <Notes searchParams={searchParams as Promise<{ patch?: string }>} />
      </Suspense>
    </section>
  );
}
