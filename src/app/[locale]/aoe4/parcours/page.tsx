import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { pageTitle } from "@/i18n/page-title";
import { tipView } from "@/games/aoe4/tips";
import { tipLabels } from "@/games/aoe4/tips/labels";
import { LEVELS, PATHS, pathTips, type Level } from "@/games/aoe4/tips/paths";
import { PathSteps } from "@/games/aoe4/components/path-steps";
import { cn } from "@/lib/utils";

export const generateMetadata = pageTitle("paths", { path: "/aoe4/parcours" });

/** The level tabs and the steps of the chosen level (read from the address). */
async function Path({ searchParams }: { searchParams: Promise<{ niveau?: string }> }) {
  const [{ niveau }, lang, t] = await Promise.all([searchParams, getLocale(), getTranslations("Aoe4Paths")]);
  const level: Level = (LEVELS as readonly string[]).includes(niveau ?? "") ? (niveau as Level) : "debutant";
  const l = lang === "en" ? "en" : "fr";
  const tips = pathTips(level);
  const steps = PATHS[level].map((s) => ({
    key: `${level}/${s.id}`,
    title: t(`${level}_${s.id}_title` as never),
    goal: t(`${level}_${s.id}_goal` as never),
    href: s.href,
    tips: tips[s.id].map((x) => tipView(x, l)),
  }));
  return (
    <>
      <nav aria-label={t("levels")} className="grid grid-cols-3 gap-2">
        {LEVELS.map((lv) => (
          <Link
            key={lv}
            href={lv === "debutant" ? "/aoe4/parcours" : `/aoe4/parcours?niveau=${lv}`}
            aria-current={lv === level ? "page" : undefined}
            className={cn("rounded-xl border px-2 py-2.5 text-center transition-colors", lv === level ? "border-brand bg-brand/12" : "border-border bg-card hover:border-info")}
          >
            <span className="block text-sm font-semibold">{t(`level_${lv}` as never)}</span>
            <span className="block text-[11px] text-muted-foreground sm:text-xs">{t(`level_${lv}_ranks` as never)}</span>
          </Link>
        ))}
      </nav>
      <PathSteps
        key={level}
        steps={steps}
        tipLabels={await tipLabels(l)}
        labels={{ done: t("done"), markDone: t("markDone"), progress: t.raw("progress") as string, train: t("train") }}
      />
    </>
  );
}

/** Paths by level (benchmark 22/12): the tips of the 1DIFF base in an order to learn them, step by step. */
export default function PathsPage({ searchParams }: { searchParams: Promise<{ niveau?: string }> }) {
  const t = useTranslations("Aoe4Paths");
  return (
    <section className="mx-auto max-w-3xl space-y-5">
      <h1 className="text-4xl font-semibold tracking-tight">{t("title")}</h1>
      <p className="text-muted-foreground">{t("lead")}</p>
      <Suspense fallback={<div className="h-[40rem] animate-pulse rounded-xl bg-muted/30" aria-hidden />}>
        <Path searchParams={searchParams} />
      </Suspense>
    </section>
  );
}
