import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { ChevronLeft, Swords, Timer } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { CLASS_SPECS, CLASSES, buildHref, classFromSlug, classSlug, pvpHref, raidHref, specFromSlug, specSlug } from "@/games/wow/classes";
import { ClassIcon } from "@/games/wow/components/class-icon";

export const generateStaticParams = () => CLASSES.flatMap((c) => CLASS_SPECS[c].map((s) => ({ slug: classSlug(c), spec: specSlug(s) })));

export async function generateMetadata({ params }: PageProps<"/[locale]/wow/classe/[slug]/[spec]">) {
  const p = await params;
  const cls = classFromSlug(p.slug);
  const spec = cls && specFromSlug(cls, p.spec);
  return { title: cls && spec ? `${spec} ${cls} - WoW` : "WoW" };
}

const LADDERS = ["shuffle", "2v2", "3v3", "blitz", "rbg"] as const;

/** Class, then spec, then the choice: Mythic+, raid or PvP. No data is read here, so it costs nothing. */
export default async function SpecHub({ params }: PageProps<"/[locale]/wow/classe/[slug]/[spec]">) {
  const p = await params;
  const cls = classFromSlug(p.slug);
  const spec = cls ? specFromSlug(cls, p.spec) : null;
  if (!cls || !spec) notFound();
  const t = await getTranslations("Wow");
  return (
    <div className="space-y-6">
      <Link href={`/wow/classe/${classSlug(cls)}`} className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-brand-text hover:underline">
        <ChevronLeft className="size-4" aria-hidden /> {cls}
      </Link>
      <header className="flex items-center gap-3">
        <Suspense fallback={<span className="size-14" />}><ClassIcon cls={cls} spec={spec} size={56} /></Suspense>
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">{spec} {cls}</h1>
          <p className="text-muted-foreground">{t("specHubIntro")}</p>
        </div>
      </header>
      <div className="grid gap-4 md:grid-cols-2">
        <section className="rounded-2xl border border-border bg-card p-5">
          <Timer className="size-7 text-info-text" aria-hidden />
          <h2 className="mt-3 text-xl font-semibold">{t("specHubPve")}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{t("specHubPveText")}</p>
          <ul className="mt-4 flex flex-wrap gap-2">
            {([["specHubMplus", buildHref(cls, spec)], ["specHubRaid", raidHref(cls, spec)]] as const).map(([label, href]) => (
              <li key={label}>
                <Link href={href} className="flex min-h-11 items-center rounded-lg border border-border px-3 text-sm transition hover:border-info/60 hover:bg-info/10">
                  {t(label)}
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <section className="rounded-2xl border border-border bg-card p-5">
          <Swords className="size-7 text-info-text" aria-hidden />
          <h2 className="mt-3 text-xl font-semibold">{t("specHubPvp")}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{t("specHubPvpText")}</p>
          <ul className="mt-4 flex flex-wrap gap-2">
            {LADDERS.map((m) => (
              <li key={m}>
                <Link href={pvpHref(cls, spec, m)} className="flex min-h-11 items-center rounded-lg border border-border px-3 text-sm transition hover:border-info/60 hover:bg-info/10">
                  {t(`bracket_${m}` as "bracket_2v2")}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
