import { ArrowRight } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { Lang } from "@/i18n/format";
import { rateGame } from "../analysis/rating";
import { loadProfile } from "../players/load";
import { riotAccounts, riotHref } from "../players/mine";
import { GameCard, type T } from "./game-card";
import { makeDd } from "./game-parts";

/** The 4 last games of the signed-in player's first Riot ID (nothing when signed out or without a Riot ID). */
export async function MyGames() {
  const accounts = (await riotAccounts("lol")).filter((a) => a.kind === "mine");
  const a = accounts[0];
  if (!a) return null;
  const [t, tg, lang] = await Promise.all([getTranslations("LolHome"), getTranslations("LolGame"), getLocale() as Promise<Lang>]);
  const p = await loadProfile(a.platform, a.gameName, a.tagLine, "all", 4);
  if (!("matches" in p) || !p.account || p.matches.length === 0) return null;
  const dd = makeDd(p.version, p.champions, p.runes);
  const base = riotHref("lol", a);
  const rows = p.matches.flatMap((m) => {
    const rated = rateGame(m);
    const me = rated.find((r) => r.p.puuid === p.account.puuid);
    return me ? [{ m, rated, me }] : [];
  });
  return (
    <section className="space-y-2">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-lg font-semibold">{t("myGames")}</h2>
        <Link href={base} className="inline-flex items-center gap-1 text-sm text-brand-text hover:underline">
          {t("allGames")} <ArrowRight className="size-3.5" aria-hidden />
        </Link>
      </div>
      <div className="space-y-2">
        {rows.map(({ m, rated, me }) => (
          <GameCard key={m.metadata.matchId} m={m} rated={rated} me={me} puuid={p.account.puuid} platform={a.platform} dd={dd} t={tg as T} lang={lang} hrefBase={base} />
        ))}
      </div>
    </section>
  );
}
