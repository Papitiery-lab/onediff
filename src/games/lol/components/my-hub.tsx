import { ArrowRight } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { currentUser } from "@/core/account/current";
import { addRiotId } from "@/app/[locale]/compte/actions";
import { MyTftGames } from "@/games/tft/components/my-games";
import { getTftRanks } from "@/games/tft/riot/client";
import { riotAccounts, riotHref } from "../players/mine";
import { getAccount, getRanks, hasRiotKey } from "../riot/client";
import { MyGames } from "./my-games";
import { RankEmblem } from "./rank-emblem";

const APEX = ["MASTER", "GRANDMASTER", "CHALLENGER"];

/** "Mon profil" of LoL and TFT: my Riot IDs with their rank, my latest games, and a field to add a Riot ID when there is none. */
export async function MyHub({ game }: { game: "lol" | "tft" }) {
  const [t, tp] = await Promise.all([getTranslations("Lol"), getTranslations("LolProfile")]);
  const signed = await currentUser().catch(() => null);
  if (!signed) {
    return (
      <p className="text-muted-foreground">
        {t("hubSignIn")}{" "}
        <Link href="/compte" className="text-brand-text hover:underline">
          {t("hubSignInLink")}
        </Link>
      </p>
    );
  }
  const accounts = await riotAccounts(game).catch(() => []);
  const own = accounts.filter((a) => a.kind === "mine");
  if (own.length === 0) {
    return (
      <section className="max-w-xl space-y-3 rounded-xl border border-border bg-card p-5">
        <h2 className="text-lg font-semibold">{t("hubAddTitle")}</h2>
        <p className="text-sm text-muted-foreground">{t("hubAddText")}</p>
        <form action={addRiotId} className="flex flex-wrap gap-2">
          <input type="hidden" name="next" value={`/${game}/joueurs`} />
          <input name="riot" required maxLength={22} autoComplete="off" aria-label="Riot ID" placeholder={t("riotIdPlaceholder")} className="h-10 min-w-0 flex-1 rounded-xl border border-border bg-background px-3 text-base sm:text-sm" />
          <button className="h-10 rounded-lg bg-brand px-4 text-sm font-semibold text-on-brand btn-press">{t("addRiotId")}</button>
        </form>
      </section>
    );
  }
  const cards = hasRiotKey()
    ? await Promise.all(
        own.map(async (a) => {
          const acc = await getAccount(a.platform, a.gameName, a.tagLine).catch(() => null);
          const ranks = acc ? await (game === "tft" ? getTftRanks(a.platform, acc.puuid) : getRanks(a.platform, acc.puuid)).catch(() => []) : [];
          const e = ranks.find((r) => r.queueType === (game === "tft" ? "RANKED_TFT" : "RANKED_SOLO_5x5"));
          return { a, e };
        }),
      )
    : own.map((a) => ({ a, e: undefined }));
  return (
    <div className="space-y-8">
      <section className="space-y-2">
        <h2 className="text-lg font-semibold">{t("myAccounts")}</h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {cards.map(({ a, e }) => (
            <li key={`${a.gameName}#${a.tagLine}`}>
              <Link href={riotHref(game, a)} className="flex items-center gap-3 rounded-xl border border-border bg-card p-4 transition-colors hover:border-brand">
                {e ? <RankEmblem tier={e.tier} size={48} /> : <span className="size-12 shrink-0 rounded-full bg-muted/50" aria-hidden />}
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">
                    {a.gameName}
                    <span className="text-muted-foreground">#{a.tagLine}</span>
                  </span>
                  <span className="block text-sm text-muted-foreground">
                    {e ? `${tp(`tier${e.tier}` as "tierGOLD")}${APEX.includes(e.tier) ? "" : ` ${e.rank}`} · ${tp("lp", { n: e.leaguePoints })}` : tp("unranked")}
                  </span>
                </span>
                <ArrowRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
        {game === "lol" && own.length > 1 && (
          <Link href="/lol/comptes" className="inline-block text-sm text-brand-text hover:underline">
            {t("cumulLink")} →
          </Link>
        )}
      </section>
      {hasRiotKey() && (game === "lol" ? <MyGames /> : <MyTftGames />)}
    </div>
  );
}
