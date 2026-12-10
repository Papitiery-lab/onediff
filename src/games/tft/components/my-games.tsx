import { ArrowRight } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { Lang } from "@/i18n/format";
import { riotAccounts, riotHref } from "@/games/lol/players/mine";
import { getTft } from "../data/ddragon";
import { loadTftProfile } from "../players/load";
import { TftGameCard, type TT } from "./game-card";
import { makeLookup } from "./match-parts";

/** The 4 last TFT games of the signed-in player's first Riot ID (nothing when signed out or without a Riot ID). */
export async function MyTftGames() {
  const a = (await riotAccounts("tft")).find((x) => x.kind === "mine");
  if (!a) return null;
  const [t, tp, lang] = await Promise.all([getTranslations("Tft"), getTranslations("TftProfile"), getLocale() as Promise<Lang>]);
  const [p, tft] = await Promise.all([loadTftProfile(a.platform, a.gameName, a.tagLine, 4), getTft(lang)]);
  if (!("matches" in p) || !p.account || p.matches.length === 0) return null;
  const lk = makeLookup(tft);
  const base = riotHref("tft", a);
  return (
    <section className="space-y-2">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-lg font-semibold">{t("myGames")}</h2>
        <Link href={base} className="inline-flex items-center gap-1 text-sm text-brand-text hover:underline">
          {t("allGames")} <ArrowRight className="size-3.5" aria-hidden />
        </Link>
      </div>
      <div className="space-y-2">
        {p.matches.flatMap((m) => {
          const me = m.info.participants.find((x) => x.puuid === p.account!.puuid);
          return me ? [<TftGameCard key={m.metadata.match_id} m={m} me={me} platform={a.platform} lk={lk} t={tp as TT} lang={lang} />] : [];
        })}
      </div>
    </section>
  );
}
