import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { RatingHistoryView, type HistorySearch } from "@/games/aoe4/components/rating-history-view";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Aoe4History");
  return { title: t("title") };
}

export default function HistoryPage({ searchParams }: { searchParams: Promise<HistorySearch> }) {
  return <RatingHistoryView searchParams={searchParams} path="/aoe4/historique" />;
}
