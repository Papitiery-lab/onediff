import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { seoMetadata } from "@/core/site/seo";
import type { Lang } from "@/i18n/format";
import { proOfProfile } from "@/esport/pros";
import { isPublicProfile } from "@/core/account/store";
import { getDb } from "@/core/db";
import { getGame, getPlayer } from "@/games/aoe4/aoe4world/client";
import type { GamePlayer } from "@/games/aoe4/aoe4world/types";
import { civLabel, formatTime, modeLabel } from "@/games/aoe4/aoe4world/labels";

/**
 * Titles and descriptions of player and game pages, named after the player and the game
 * so that each page can be found on its own. Both reads are cached and shared with the page.
 */
export async function playerPageMetadata(key: "player" | "playerStats" | "playerCompare", rawId: string, suffix = ""): Promise<Metadata> {
  const [locale, t] = await Promise.all([getLocale(), getTranslations("Seo")]);
  const id = Number(rawId);
  const path = `/aoe4/joueurs/${rawId}${suffix}`;
  const name = Number.isInteger(id) ? await getPlayer(id).then((p) => p.name).catch(() => null) : null;
  if (!name) return seoMetadata({ path, locale, title: t("aoe4.title"), description: t("aoe4.description"), noindex: true });
  // A comparison page depends on who is compared. Indexed: the pros with an e-sport sheet (Martin, 14/12) and the
  // players who ticked "public profile" on a verified account of theirs (Martin, 15/12). Others stay out of search engines.
  const open = key !== "playerCompare" && ((await proOfProfile(id).catch(() => null)) !== null || (await publicProfile(id)));
  return seoMetadata({ path, locale, title: t(`${key}.title`, { name }), description: t(`${key}.description`, { name }), noindex: !open });
}

async function publicProfile(id: number): Promise<boolean> {
  const db = await getDb().catch(() => null);
  return db ? isPublicProfile(db, "aoe4", id).catch(() => false) : false;
}

export async function gamePageMetadata(rawId: string, rawGame: string): Promise<Metadata> {
  const [locale, t] = await Promise.all([getLocale(), getTranslations("Seo")]);
  const lang = locale as Lang;
  const id = Number(rawId);
  const gameId = Number(rawGame);
  const path = `/aoe4/joueurs/${rawId}/parties/${rawGame}`;
  const fallback = seoMetadata({ path, locale, title: t("gameFallback.title"), description: t("gameFallback.description") });
  if (!Number.isInteger(id) || !Number.isInteger(gameId)) return fallback;
  const game = await getGame(id, gameId).catch(() => null);
  // The single-game route lists players directly in teams, the games list wraps them in { player }.
  const players = (game?.teams ?? []).flat().map((s) => ((s as { player?: GamePlayer }).player ?? (s as unknown as GamePlayer)));
  const me = players.find((p) => p?.profile_id === id);
  if (!game || !me) return fallback;
  // aoe4world also says "noresult" (game cut short): only win and loss have their own word.
  const result = t(`game.${me.result === "win" || me.result === "loss" ? me.result : "none"}`);
  const values = {
    name: me.name,
    civ: civLabel(me.civilization, lang),
    result,
    outcome: result.toLowerCase(),
    mode: modeLabel(game.kind, lang),
    map: game.map,
    duration: formatTime(game.duration, lang),
  };
  return seoMetadata({ path, locale, title: t("game.title", values), description: t("game.description", values) });
}
