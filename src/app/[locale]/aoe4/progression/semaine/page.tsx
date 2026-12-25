import { Suspense } from "react";
import { pageTitle } from "@/i18n/page-title";
import { WeekView, type WeekSearch } from "@/games/aoe4/components/week-view";

export const generateMetadata = pageTitle("myWeek", { robots: { index: false } });

export default function MyWeekPage({ searchParams }: PageProps<"/[locale]/aoe4/progression/semaine">) {
  return (
    <Suspense fallback={<div className="h-[70svh] animate-pulse rounded-xl bg-muted/30" aria-hidden />}>
      <WeekView searchParams={searchParams as Promise<WeekSearch>} />
    </Suspense>
  );
}
