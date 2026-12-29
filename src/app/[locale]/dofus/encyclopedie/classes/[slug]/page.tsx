import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { CATALOG } from "@/games/dofus/catalog";
import { className } from "@/games/dofus/catalog-lite";
import { DofusSources } from "@/games/dofus/components/sources";
import { SectionTitle } from "@/components/common/section-title";
import { NewData } from "@/games/dofus/components/new-data";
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
      <NewData what="spells" />
      <Link href={`/dofus/la-forge?classe=${c.s}`} className="btn-press inline-flex h-11 items-center bg-brand px-5 font-bold text-on-brand">
        {t("buildThisClass")}
      </Link>
      <DofusSources />
    </div>
  );
}
