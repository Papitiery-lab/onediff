import { useTranslations } from "next-intl";
import { Autocomplete } from "@/components/common/autocomplete";
import { Button } from "@/components/ui/button";
import { DEFAULT_PLATFORM, PLATFORMS, type Platform } from "@/games/lol/riot/regions";

/**
 * Riot ID search with suggestions: the player's own and favorite accounts first, then the players 1DIFF players looked
 * up before (with their tags), and a full "Name#TAG" opens its profile. The server is picked next to the field.
 */
export function PlayerSearch({
  defaultId,
  defaultPlatform = DEFAULT_PLATFORM,
  game = "lol",
  action = `/${game}/joueurs`,
}: {
  game?: "lol" | "tft";
  defaultId?: string;
  defaultPlatform?: Platform;
  action?: string;
}) {
  const t = useTranslations("Lol");
  return (
    <form action={action} className="flex flex-wrap gap-2" role="search">
      <select
        name="serveur"
        aria-label={t("server")}
        defaultValue={defaultPlatform}
        className="h-10 rounded-md border border-border bg-card px-3 text-base sm:text-sm"
      >
        {(Object.keys(PLATFORMS) as Platform[]).map((p) => (
          <option key={p} value={p}>
            {PLATFORMS[p].label}
          </option>
        ))}
      </select>
      <Autocomplete
        source={game === "tft" ? "joueurs-tft" : "joueurs-lol"}
        name="id"
        type="text"
        defaultValue={defaultId}
        label="Riot ID"
        placeholder={t("riotIdPlaceholder")}
        className="min-w-56 flex-1"
        inputClassName="h-10 rounded-md border border-border bg-card px-3 text-base sm:text-sm"
      />
      <Button type="submit" size="lg" className="h-10 rounded-lg bg-brand text-on-brand btn-press max-sm:w-full">
        {t("search")}
      </Button>
    </form>
  );
}
