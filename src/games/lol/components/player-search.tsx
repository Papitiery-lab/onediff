import { Search } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DEFAULT_PLATFORM, PLATFORMS, type Platform } from "@/games/lol/riot/regions";

export function PlayerSearch({
  defaultId,
  defaultPlatform = DEFAULT_PLATFORM,
}: {
  defaultId?: string;
  defaultPlatform?: Platform;
}) {
  const t = useTranslations("Lol");
  return (
    <form action="/lol/joueurs" className="flex flex-wrap gap-2" role="search">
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
      <div className="relative min-w-56 flex-1">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          name="id"
          defaultValue={defaultId}
          placeholder="Riot ID"
          aria-label="Riot ID"
          className="h-10 pl-9"
          required
          minLength={5}
        />
      </div>
      <Button type="submit" size="lg" className="h-10 rounded-lg bg-brand text-on-brand btn-press max-sm:w-full">
        {t("search")}
      </Button>
    </form>
  );
}
