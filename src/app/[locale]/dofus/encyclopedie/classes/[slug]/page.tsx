import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { spellIcon } from "@/games/dofus/ankama-art";
import { CATALOG } from "@/games/dofus/catalog";
import { className } from "@/games/dofus/catalog-lite";
import { DofusSources } from "@/games/dofus/components/sources";
import { FoldRow } from "@/components/common/fold-row";
import { SectionTitle } from "@/components/common/section-title";
import { damageOf, range } from "@/games/dofus/spell-damage";
import spellsData from "@/games/dofus/data/spells.json";
import { dofusSeo } from "@/games/dofus/seo";
import { TIP_KINDS, adviceAgainst, adviceFor, sourceUrl, type Tip } from "@/games/dofus/advice";
import { ClassTips, type ShownTip } from "@/games/dofus/components/class-tips";
import { intlLocale, type Lang } from "@/i18n/format";
import picks from "@/games/dofus/data/video-picks.json";

export const generateStaticParams = () => CATALOG.classes.map((c) => ({ slug: c.s }));

export async function generateMetadata({ params }: PageProps<"/[locale]/dofus/encyclopedie/classes/[slug]">) {
  const { slug } = await params;
  const c = CATALOG.classBySlug.get(slug);
  const [t, locale] = await Promise.all([getTranslations("Dofus"), getLocale()]);
  if (!c) return {};
  const name = className(c, locale === "en" ? "en" : "fr");
  return dofusSeo(`/dofus/encyclopedie/classes/${slug}`, name, t("classSeo", { name }));
}

export default async function ClassPage({ params }: PageProps<"/[locale]/dofus/encyclopedie/classes/[slug]">) {
  const { slug } = await params;
  const c = CATALOG.classBySlug.get(slug);
  if (!c) notFound();
  const [t, lang] = await Promise.all([getTranslations("Dofus"), getLocale()]);
  const i = lang === "en" ? 1 : 0;
  const spells = (spellsData as unknown as { i: number; c: number; v?: number; g?: 1; n: string; e: string; d: [string, string]; img: string; ap: number; r: [number, number]; cr: number; lvl: number; pt: number; cd: number; line: boolean }[]).filter((x) => x.c === c.i);
  const baseName = new Map(spells.map((x) => [x.i, i ? x.e : x.n]));
  const own = adviceFor(slug);
  const against = adviceAgainst(slug);
  const creator = [...own, ...against][0]?.source.creator ?? "";
  const show = (x: Tip, kind: ShownTip["kind"], other?: string): ShownTip => {
    const o = other ? CATALOG.classBySlug.get(other) : undefined;
    return {
      kind, text: i && x.text.en ? x.text.en : x.text.fr, ...(i ? {} : { title: x.title, steps: x.steps }), level: x.level ?? 1,
      cls: o && { slug: o.s, name: className(o, i ? "en" : "fr"), img: o.img }, player: x.source.player ?? "", url: sourceUrl(x.source),
    };
  };
  const tips = [...TIP_KINDS.flatMap((k) => own.filter((x) => x.kind === k).map((x) => show(x, k, x.vs))), ...against.map((x) => show(x, "against", x.by))];
  const vids = (picks as { id: string; title: string; channel: string; published: string; cls: string }[]).filter((p) => p.cls === slug);
  return (
    <div className="space-y-8">
      <header className="flex items-center gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={c.img} alt="" width={80} height={80} className="size-20 object-contain" />
        <div>
          <p className="text-sm">
            <Link href="/dofus/encyclopedie/classes" className="text-muted-foreground hover:text-foreground">
              {t("encClasses")}
            </Link>
          </p>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{className(c, lang === "en" ? "en" : "fr")}</h1>
        </div>
      </header>
      {c.d[i] && <p className="max-w-3xl leading-relaxed text-muted-foreground">{c.d[i]}</p>}
      {c.g[i] && (
        <section className="space-y-2">
          <h2 className="text-lg font-bold">{t("gameplay")}</h2>
          <p className="max-w-3xl leading-relaxed text-muted-foreground">{c.g[i]}</p>
        </section>
      )}
      {tips.length > 0 && (
        <section className="space-y-3" id="conseils">
          <SectionTitle>{t("tipsTitle")}</SectionTitle>
          <ClassTips tips={tips} creator={creator} name={className(c, i ? "en" : "fr")} />
        </section>
      )}
      {vids.length > 0 && (
        <section className="space-y-3">
          <SectionTitle>{t("classVideos")}</SectionTitle>
          <ul className="space-y-2 text-sm">
            {vids.map((v, n) => (
              <li key={v.id} className={n >= 4 ? "max-md:hidden" : undefined}>
                <a href={`https://www.youtube.com/watch?v=${v.id}`} target="_blank" rel="noopener noreferrer nofollow" className="font-medium underline">
                  {v.title}
                </a>{" "}
                <span className="text-muted-foreground">
                  · {v.channel} · {new Date(v.published).toLocaleDateString(intlLocale(lang as Lang), { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Paris" })}
                </span>
              </li>
            ))}
          </ul>
          <Link href={`/dofus/videos?classe=${slug}`} className="text-sm underline">
            {t("classAllVideos")}
          </Link>
        </section>
      )}
      {spells.length > 0 && (
        <section className="space-y-3">
          <SectionTitle>{t("spells")}</SectionTitle>
          <ul className="grid gap-1.5 sm:grid-cols-2 md:gap-2">
            {spells.map((sp) => (
              <li key={sp.i} className="min-w-0 rounded-xl border border-border bg-card px-3 py-1 md:p-3">
                <FoldRow
                  bodyClassName={`space-y-1 pb-2 md:pb-0 md:pl-15 ${sp.v != null || sp.g ? "md:-mt-1" : "md:-mt-6"}`}
                  head={
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={spellIcon(sp.img, sp.n)} alt="" width={48} height={48} loading="lazy" className="size-9 shrink-0 rounded-lg bg-muted object-contain md:size-12" />
                      <span className="min-w-0 space-y-1">
                        <span className="block leading-tight font-semibold">{i ? sp.e : sp.n}</span>
                        <span className="block text-xs text-muted-foreground md:hidden">{sp.r[1] > 0 ? t("spellStats", { ap: sp.ap, min: sp.r[0], max: sp.r[1] }) : t("spellSelf", { ap: sp.ap })}</span>
                        {sp.v != null && <span className="block text-xs font-medium text-brand max-md:hidden">{t("spellVariant", { name: baseName.get(sp.v) ?? "" })}</span>}
                        {sp.g && <span className="block text-xs font-medium text-brand max-md:hidden">{t("spellLineage")}</span>}
                      </span>
                    </>
                  }
                >
                  {sp.v != null && <p className="text-xs font-medium text-brand md:hidden">{t("spellVariant", { name: baseName.get(sp.v) ?? "" })}</p>}
                  {sp.g && <p className="text-xs font-medium text-brand md:hidden">{t("spellLineage")}</p>}
                  <p className="text-xs text-muted-foreground">
                    {sp.r[1] > 0 ? t("spellStats", { ap: sp.ap, min: sp.r[0], max: sp.r[1] }) : t("spellSelf", { ap: sp.ap })}
                    {sp.cr > 0 ? ` · ${t("spellCrit", { n: sp.cr })}` : ""}
                    {sp.pt > 0 ? ` · ${t("spellPerTurn", { n: sp.pt })}` : ""}
                    {sp.cd > 0 ? ` · ${t("spellCooldown", { n: sp.cd })}` : ""}
                    {sp.line ? ` · ${t("spellLine")}` : ""}
                    {` · ${t("lvl", { n: sp.lvl })}`}
                  </p>
                  {sp.d[i] && <p className="text-sm text-muted-foreground">{sp.d[i]}</p>}
                  <SpellDamageBlock sp={sp.i} t={t} />
                </FoldRow>
              </li>
            ))}
          </ul>
        </section>
      )}
      <Link href={`/dofus/la-forge?classe=${c.s}`} className="btn-press inline-flex h-11 items-center bg-brand px-5 font-bold text-on-brand">
        {t("buildThisClass")}
      </Link>
      <DofusSources />
    </div>
  );
}

type TFn = Awaited<ReturnType<typeof getTranslations>>;

/** Base damage per rank (before characteristics), folded under each spell. Spells we cannot read say so instead of showing a doubtful number. */
function SpellDamageBlock({ sp, t }: { sp: number; t: TFn }) {
  const d = damageOf(sp);
  if (!d || d.status === "none") return null;
  if (d.status === "undecoded") return <p className="text-xs text-muted-foreground">{t("dmgUndecoded")}</p>;
  const rows = d.ranks.filter((r) => r.hits.length > 0);
  return (
    <details className="text-xs">
      <summary className="cursor-pointer font-medium text-brand">{t("dmgByRank")}</summary>
      <table className="mt-1 w-full text-left tabular-nums">
        <thead className="text-muted-foreground">
          <tr><th className="pr-2 font-normal">{t("dmgRank")}</th><th className="pr-2 font-normal">{t("dmgBase")}</th><th className="font-normal">{t("dmgCrit")}</th></tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.rank}>
              <td className="pr-2">{r.rank}</td>
              <td className="pr-2">{r.hits.map((h) => `${t(`dmgEl_${h.el}`)} ${range(h)}${h.kind === "steal" ? ` (${t("dmgSteal")})` : ""}`).join(d.status === "random" ? ` ${t("dmgOr")} ` : " + ")}</td>
              <td>{r.crit.length ? r.crit.map((h) => range(h)).join(d.status === "random" ? ` ${t("dmgOr")} ` : " + ") : "–"}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {d.status === "random" && <p className="mt-1 text-muted-foreground">{t("dmgRandom")}</p>}
      {d.status === "partial" && <p className="mt-1 text-muted-foreground">{t("dmgPartial")}</p>}
    </details>
  );
}
