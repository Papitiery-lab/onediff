import { getLocale, getTranslations } from "next-intl/server";
import { ExternalLink } from "lucide-react";
import { SectionTitle } from "@/components/common/section-title";
import { cn } from "@/lib/utils";
import { CATALOG } from "../catalog";
import { className } from "../catalog-lite";
import { classMeta, KTA, KTA_URL, topTrios, type KtaTournament } from "../kta";

const langOf = (l: string) => (l === "en" ? "en" : "fr") as "fr" | "en";

/** Classes as icons, each with its name for screen readers and on hover. */
export function ClassIcons({ classes, lang, className: cls }: { classes: string[]; lang: "fr" | "en"; className?: string }) {
  return (
    <span className={cn("inline-flex gap-1", cls)}>
      {classes.map((s) => {
        const c = CATALOG.classBySlug.get(s);
        if (!c) return null;
        // eslint-disable-next-line @next/next/no-img-element
        return <img key={s} src={c.img} alt={className(c, lang)} title={className(c, lang)} width={32} height={32} loading="lazy" className="size-7 object-contain sm:size-8" />;
      })}
    </span>
  );
}

/** Whose data this is, on every page of the section: their name and a link, as agreed with them. */
export async function KtaCredit({ href = KTA_URL }: { href?: string }) {
  const [t, lang] = await Promise.all([getTranslations("Dofus"), getLocale()]);
  const date = new Date(KTA.at).toLocaleDateString(langOf(lang) === "en" ? "en-GB" : "fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  return (
    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-border bg-card px-4 py-3 text-sm text-muted-foreground">
      <span>{t("ktaCredit", { date })}</span>
      <a href={href} target="_blank" rel="noopener" className="inline-flex min-h-8 items-center gap-1 font-semibold text-info-text hover:underline">
        ktarena.com <ExternalLink className="size-3.5" aria-hidden />
      </a>
    </p>
  );
}

/** Which classes are played in tournament, and how often their team wins. */
export async function KtaMeta({ list, hint }: { list: KtaTournament[]; hint: string }) {
  const [t, l] = await Promise.all([getTranslations("Dofus"), getLocale()]);
  const lang = langOf(l);
  const { teams, classes } = classMeta(list);
  if (teams < 40) return null;
  const top = Math.max(...classes.map((c) => c.share));
  const trios = topTrios(list, 8).slice(0, 8);
  return (
    <section className="space-y-3" id="classes">
      <SectionTitle hint={hint}>{t("ktaClasses")}</SectionTitle>
      <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-xs text-muted-foreground">
              <th className="pb-2 font-medium">{t("ktaClass")}</th>
              <th className="pb-2 font-medium">{t("ktaPlayed")}</th>
              <th className="pb-2 text-right font-medium">{t("ktaWins")}</th>
            </tr>
          </thead>
          <tbody>
            {classes.map((c) => (
              <tr key={c.slug} className="border-b border-border/60">
                <th scope="row" className="py-1.5 pr-2 text-left font-semibold">
                  <span className="flex items-center gap-2">
                    <ClassIcons classes={[c.slug]} lang={lang} />
                    <span>{className(CATALOG.classBySlug.get(c.slug)!, lang)}</span>
                  </span>
                </th>
                <td className="w-2/5 py-1.5">
                  <span className="flex items-center gap-2">
                    <span className="h-2 flex-1 overflow-hidden rounded-full bg-muted" aria-hidden><span className="block h-full rounded-full bg-info" style={{ width: `${(c.share / top) * 100}%` }} /></span>
                    <span className="w-10 text-right tabular-nums">{c.share} %</span>
                  </span>
                </td>
                <td className={cn("py-1.5 pl-2 text-right font-bold tabular-nums", c.rate >= 55 ? "text-info-text" : c.rate <= 42 && "text-danger")}>{c.rate} %</td>
              </tr>
            ))}
          </tbody>
        </table>
        {trios.length > 0 && (
          <div className="space-y-2">
            <h3 className="font-bold">{t("ktaTrios")}</h3>
            <ul className="space-y-2">
              {trios.map((x) => (
                <li key={x.classes.join()} className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-3 py-2 text-sm">
                  <span className="min-w-0">
                    <ClassIcons classes={x.classes} lang={lang} />
                    <span className="block text-xs text-muted-foreground">{x.classes.map((s) => className(CATALOG.classBySlug.get(s)!, lang)).join(", ")}</span>
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="font-bold tabular-nums">{t("ktaWinRate", { n: x.rate })}</span>
                    <span className="block text-xs text-muted-foreground">{t("ktaSeen", { n: x.picks })}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      <p className="text-xs text-muted-foreground">{t("ktaMetaNote", { n: teams })}</p>
    </section>
  );
}
