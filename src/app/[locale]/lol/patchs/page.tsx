import { pageTitle } from "@/i18n/page-title";
import { PageBand } from "@/components/common/page-band";
import { Link } from "@/i18n/navigation";
import { Suspense } from "react";
import { patchLabel } from "@/games/lol/data/ddragon";
import { getPatchChanges, getPatches, type ChampionChanges } from "@/games/lol/data/patch";
import type { ValueChange } from "@/games/lol/data/patch-diff";
import { FilterLinks } from "@/components/common/filter-links";
import { cn } from "@/lib/utils";
import { getLocale, getTranslations } from "next-intl/server";
import { useTranslations } from "next-intl";

export const generateMetadata = pageTitle("lolPatches", { path: "/lol/patchs" });

const EFFECT: Record<ChampionChanges["effect"], { cls: string }> = {
  up: { cls: "bg-success text-background" },
  down: { cls: "bg-danger text-background" },
  mixed: { cls: "border border-border text-muted-foreground" },
  neutral: { cls: "border border-border text-muted-foreground" },
};

function Line({ c }: { c: ValueChange }) {
  return (
    <li className="grid grid-cols-1 gap-x-3 py-1 text-sm sm:grid-cols-[14rem_1fr]">
      <span className="text-muted-foreground">{c.label}</span>
      <span className="tabular-nums">
        {c.before} <span className="text-muted-foreground">→</span>{" "}
        <span className={cn(c.effect === "up" && "text-success", c.effect === "down" && "text-danger", "font-medium")}>{c.after}</span>
      </span>
    </li>
  );
}

async function Changes({ searchParams }: { searchParams: Promise<{ patch?: string }> }) {
  const tx = await getTranslations("LolPatchesPage");
  const lang = (await getLocale()) === "en" ? "en" : "fr";
  const [{ patch }, patches] = await Promise.all([searchParams, getPatches(10)]);
  const current = patches.find((p) => p.name === patch)?.name ?? patches[0]?.name;
  const data = current ? await getPatchChanges(current, lang) : null;

  return (
    <>
      <FilterLinks
        label={tx("patch")}
        current={current ?? ""}
        items={patches.slice(0, 10).map((p, i) => ({
          value: p.name,
          label: patchLabel(p.name),
          href: i === 0 ? "/lol/patchs" : `/lol/patchs?patch=${p.name}`,
        }))}
      />
      {!data ? (
        <p className="text-muted-foreground">{tx("dataNotAvailableForThis")}</p>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            {data.champions.length} {tx("championsAnd")}{" "}{data.items.length} {tx("itemsChangedSince")}{" "}{patchLabel(data.previous)}.
          </p>
          <ul className="space-y-4">
            {data.champions.map((ch) => (
              <li key={ch.id} className="rounded-xl border border-border bg-card p-4">
                <div className="flex items-center gap-3">
                  <Link href={`/lol/champions/${ch.id}`} className="shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={ch.icon} alt="" width={40} height={40} className="size-10" />
                  </Link>
                  <Link href={`/lol/champions/${ch.id}`} className="font-medium hover:underline">
                    {ch.name}
                  </Link>
                  <span className={cn("px-2 py-0.5 text-xs", ch.isNew ? EFFECT.up.cls : EFFECT[ch.effect].cls)}>
                    {ch.isNew ? tx("isNew") : tx(ch.effect)}
                  </span>
                </div>
                {ch.stats.length > 0 && (
                  <ul className="mt-3 border-t border-border pt-2">
                    {ch.stats.map((c) => (
                      <Line key={c.name} c={c} />
                    ))}
                  </ul>
                )}
                {ch.spells.map((s) => (
                  <div key={s.slot + s.name} className="mt-3 border-t border-border pt-2">
                    <p className="flex items-center gap-2 text-sm font-medium">
                      {s.icon && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={s.icon} alt="" width={24} height={24} className="size-6" />
                      )}
                      {s.slot && <span className="font-pixel text-xs text-muted-foreground">{s.slot}</span>}
                      {s.name}
                    </p>
                    <ul>
                      {s.changes.map((c) => (
                        <Line key={c.name} c={c} />
                      ))}
                    </ul>
                  </div>
                ))}
              </li>
            ))}
          </ul>
          {data.items.length > 0 && (
            <section className="space-y-3">
              <h2>{tx("items")}</h2>
              <ul className="space-y-3">
                {data.items.map((it) => (
                  <li key={it.id} className="rounded-xl border border-border bg-card p-4 text-sm">
                    <Link href={`/lol/objets/${it.id}`} className="flex items-center gap-3 font-medium hover:underline">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={it.icon} alt="" width={32} height={32} className="size-8" />
                      {it.name}
                    </Link>
                    {it.price && (
                      <p className="mt-2 tabular-nums">
                        <span className="text-muted-foreground">{tx("price")}</span> {it.price[0]} → {it.price[1]} {tx("g")}</p>
                    )}
                    {it.removed.map((l) => (
                      <p key={`-${l}`} className="mt-1 text-muted-foreground line-through">
                        {l}
                      </p>
                    ))}
                    {it.added.map((l) => (
                      <p key={`+${l}`} className="mt-1">
                        {l}
                      </p>
                    ))}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </>
  );
}

export default function PatchPage({ searchParams }: PageProps<"/[locale]/lol/patchs">) {
  const t = useTranslations("LolPatchesPage");
  return (
    <section className="space-y-5">
      <PageBand tone="lol" title={t("patches")} />
      <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("comparingTheGameFiles")}</p>}>
        <Changes searchParams={searchParams as Promise<{ patch?: string }>} />
      </Suspense>
    </section>
  );
}
