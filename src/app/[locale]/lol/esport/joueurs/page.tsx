import { Suspense } from "react";
import { autoSeo } from "@/core/site/seo";
import { getLocale, getTranslations } from "next-intl/server";
import type { Metadata } from "next";
import { Card, CardContent } from "@/components/ui/card";
import { PageSources } from "@/components/common/page-sources";
import { pct, type Lang } from "@/i18n/format";
import { getProPlayers, PRO_DAYS } from "@/games/lol/tierlist/leaguepedia";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("LolProPlayers");
  return autoSeo("/lol/esport/joueurs", t("title"));
}

async function Table() {
  const [t, lang, tr, players] = await Promise.all([
    getTranslations("LolProPlayers"),
    getLocale() as Promise<Lang>,
    getTranslations("LolTierList"),
    getProPlayers(),
  ]);
  if (!players) return <p className="text-muted-foreground">{t("unavailable")}</p>;
  return (
    <Card size="sm">
      <CardContent className="relative overflow-x-auto">
        <table className="w-full min-w-[32rem] text-sm">
          <thead className="text-left text-xs text-muted-foreground">
            <tr>
              <th className="py-2 font-normal">{t("player")}</th>
              <th className="py-2 font-normal">{t("team")}</th>
              <th className="py-2 font-normal">{t("role")}</th>
              <th className="py-2 text-right font-normal">{t("games")}</th>
              <th className="py-2 text-right font-normal">{t("winRate")}</th>
            </tr>
          </thead>
          <tbody className="font-mono tabular-nums">
            {players.map((p) => (
              <tr key={`${p.name}${p.team}${p.role}`} className="border-t border-border/60">
                <td className="py-2 font-sans font-medium">{p.name}</td>
                <td className="py-2 font-sans text-muted-foreground">{p.team}</td>
                <td className="py-2 font-sans text-muted-foreground">{p.role ? tr(`roles.${p.role}`) : ""}</td>
                <td className="py-2 text-right">{p.games}</td>
                <td className="py-2 text-right">{pct((p.wins / p.games) * 100, lang)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </CardContent>
    </Card>
  );
}

export default async function LolProPlayers() {
  const t = await getTranslations("LolProPlayers");
  return (
    <section className="space-y-5">
      <header className="space-y-1">
        <h1 className="text-4xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="text-muted-foreground">{t("intro", { days: PRO_DAYS })}</p>
        <PageSources>{t("source")}</PageSources>
      </header>
      <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("loading")}</p>}>
        <Table />
      </Suspense>
    </section>
  );
}
