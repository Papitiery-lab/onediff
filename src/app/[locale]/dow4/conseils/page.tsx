import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { FilterLinks } from "@/components/common/filter-links";
import {
  VideoTipList,
  type VideoTip,
} from "@/components/common/video-tip-card";
import { seoPage } from "@/core/site/seo";
import type { Lang } from "@/i18n/format";
import { FACTIONS } from "@/games/dow4/data";
import { Emblem } from "@/games/dow4/components/emblem";
import {
  KINDS,
  allTips,
  kindOf,
  scopeOf,
  tipCounts,
  tipsFor,
  type DowTip,
  type TipKind,
} from "@/games/dow4/tips";

export const generateMetadata = () => seoPage("dow4Tips", "/dow4/conseils");

type Search = Promise<Record<string, string | string[] | undefined>>;
const first = (v: string | string[] | undefined) =>
  Array.isArray(v) ? v[0] : v;

async function Dow4TipsContent({ searchParams }: { searchParams: Search }) {
  const sp = await searchParams;
  const [t, d, lang] = await Promise.all([
    getTranslations("Dow4Tips"),
    getTranslations("Dow4"),
    getLocale() as Promise<Lang>,
  ]);
  const scope = scopeOf(first(sp.faction));
  const kind = kindOf(first(sp.type));
  const faction = FACTIONS.find((f) => f.id === scope);
  const counts = tipCounts();
  const { play, face } = tipsFor(scope);
  const total = allTips().length;

  const href = (s: string, k?: TipKind) =>
    `/dow4/conseils${s === "general" && !k ? "" : `?faction=${s}${k ? `&type=${k}` : ""}`}`;
  const view = (x: DowTip): VideoTip => {
    // Titles are written in French only: in English the first sentence of the tip serves as title.
    const en = lang === "en";
    const cut = en ? x.en.search(/[.!?](\s|$)/) : -1;
    const head = cut > 0 && cut < 110;
    return {
      id: x.id,
      title: en ? (head ? x.en.slice(0, cut) : x.en) : x.title,
      body: en ? (head ? x.en.slice(cut + 1).trim() : "") : x.fr,
      steps: x.steps.length ? x.steps : undefined,
      stepsLang: lang === "en" && x.steps.length ? "fr" : undefined,
      badges: [
        ...x.phases.map((p) => t(`phase.${p}`)),
        ...x.vs
          .filter((f) => f !== scope)
          .map((f) =>
            t("versus", { faction: FACTIONS.find((o) => o.id === f)!.name }),
          ),
      ],
      link: x.link,
    };
  };

  const block = (title: string | null, tips: DowTip[]) => {
    const kinds = kind ? [kind] : KINDS;
    const groups = kinds
      .map((k) => ({ k, items: tips.filter((x) => x.kind === k) }))
      .filter((g) => g.items.length);
    if (!groups.length) return null;
    return (
      <section className="space-y-5">
        {title && (
          <h2 className="border-l-4 border-(--c,var(--brand)) pl-3 text-2xl font-extrabold tracking-tight uppercase">
            {title}
          </h2>
        )}
        {groups.map((g) => (
          <div key={g.k} className="space-y-2">
            <h3 className="text-lg font-bold">
              {t(`kind.${g.k}`)}{" "}
              <span className="text-sm font-normal text-muted-foreground">
                {g.items.length}
              </span>
            </h3>
            <VideoTipList
              tips={g.items.map(view)}
              accent={faction?.color}
              videoLabel={t("video")}
              more={
                kind
                  ? undefined
                  : { href: href(scope, g.k), label: t.raw("more") as string }
              }
            />
          </div>
        ))}
      </section>
    );
  };

  const playBlock = block(
    faction ? t("play", { faction: faction.name }) : null,
    play,
  );
  const faceBlock = block(
    faction ? t("face", { faction: faction.name }) : null,
    face,
  );
  return (
    <div
      className="space-y-6"
      style={
        faction ? ({ "--c": faction.color } as React.CSSProperties) : undefined
      }
    >
      <header className="space-y-3">
        <h1 className="border-l-[6px] border-brand pl-3 text-4xl font-extrabold tracking-tight uppercase">
          {t("title")}
        </h1>
        <p className="max-w-3xl leading-relaxed">{t("intro", { n: total })}</p>
      </header>
      <div className="space-y-1">
        <FilterLinks
          label={d("factionLabel")}
          current={scope}
          wrap
          items={[
            {
              value: "general",
              label: `${t("general")} · ${counts.general}`,
              href: href("general", kind),
            },
            ...FACTIONS.map((f) => ({
              value: f.id,
              label: `${f.name} · ${counts[f.id]}`,
              href: href(f.id, kind),
              icon: <Emblem faction={f.id} className="size-5" />,
            })),
          ]}
        />
        <FilterLinks
          label={t("typeLabel")}
          current={kind ?? "all"}
          wrap
          items={[
            { value: "all", label: t("all"), href: href(scope) },
            ...KINDS.map((k) => ({
              value: k,
              label: t(`kind.${k}`),
              href: href(scope, k),
            })),
          ]}
        />
      </div>
      {playBlock}
      {faceBlock}
      {!playBlock && !faceBlock && (
        <p className="text-muted-foreground">{t("empty")}</p>
      )}
      <p className="text-xs text-muted-foreground">{t("note")}</p>
    </div>
  );
}

export default function Dow4Tips({
  searchParams,
}: PageProps<"/[locale]/dow4/conseils">) {
  return (
    <Suspense
      fallback={<div className="h-96 animate-pulse rounded-xl bg-muted/60" />}
    >
      <Dow4TipsContent searchParams={searchParams} />
    </Suspense>
  );
}
