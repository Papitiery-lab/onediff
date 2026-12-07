import { ScrollRow } from "@/components/common/scroll-row";
import { GameTile } from "@/components/common/game-tile";
import { HeroBackdrop } from "@/components/common/hero-backdrop";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { getTranslations } from "next-intl/server";
import { BookOpen, ChartColumn, PlayCircle, Trophy, UserRound, type LucideIcon } from "lucide-react";
import { soonGame, type SoonGame, type SoonSection } from "./catalog";

const ICON: Record<SoonSection, LucideIcon> = {
  tierList: ChartColumn,
  guides: BookOpen,
  players: UserRound,
  esport: Trophy,
  videos: PlayCircle,
};

/** The tab each section will open, as on AoE IV and LoL (keys of the "Nav" messages). */
const TAB: Record<SoonSection, "meta" | "learn" | "myProfile" | "competition"> = {
  tierList: "meta",
  guides: "learn",
  players: "myProfile",
  esport: "competition",
  videos: "learn",
};

/** The game's colour as text: the deep shade by day, the bright one by night (contrast on both backgrounds). */
const INK = "text-(--ink-day) dark:text-(--ink-night)";
const ink = (g: SoonGame) => ({ "--ink-day": g.rail, "--ink-night": g.glow }) as React.CSSProperties;

const TAB_ORDER = ["myProfile", "meta", "learn", "competition"] as const;

/** The planned tabs, in the same place as a game's real tabs: only the home is open for now. */
async function PlannedTabs({ game }: { game: SoonGame }) {
  const t = await getTranslations("Nav");
  const s = await getTranslations("SoonGame");
  return (
    <div className="-mt-10 mb-8 mx-[calc(50%-50vw)] border-b border-border/60">
      <ScrollRow aria-label={game.name} className="mx-auto flex max-w-5xl items-center gap-1 overflow-x-auto px-4 text-sm whitespace-nowrap [scrollbar-width:none]">
        <span className={cn("mr-3 flex shrink-0 items-center gap-2 py-2 font-semibold", INK)} style={ink(game)}>
          <GameTile game={game.id} soon className="size-7 rounded-lg" />
          {game.short}
        </span>
        <span aria-current="page" className="-mb-px shrink-0 rounded-t-lg border-b-2 border-info bg-info/15 px-3.5 py-3 font-semibold">
          {t("home")}
        </span>
        {/* The same words and order as a game's real tabs; videos and guides are both under "Apprendre". */}
        {TAB_ORDER.filter((tab) => game.sections.some((sec) => TAB[sec] === tab)).map((tab) => {
          const liveHref = game.sections.map((sec) => (TAB[sec] === tab ? game.live?.[sec] : undefined)).find(Boolean);
          return liveHref ? (
            <Link key={tab} href={liveHref} className="-mb-px shrink-0 border-b-2 border-transparent px-3.5 py-3 text-muted-foreground transition-colors hover:text-foreground">
              {t(tab)}
            </Link>
          ) : (
          <span key={tab} title={s("tabSoon")} className="-mb-px shrink-0 border-b-2 border-transparent px-3.5 py-3 text-muted-foreground/75">
            {t(tab)}
          </span>
          );
        })}
      </ScrollRow>
    </div>
  );
}

/** Home page of a game still to come: what 1DIFF will hold for it, marked "Bientôt". */
export async function SoonHome({ id }: { id: SoonGame["id"] }) {
  const game = soonGame(id)!;
  const t = await getTranslations("SoonGame");
  return (
    <>
      <PlannedTabs game={game} />
      <div className="space-y-10">
        <section className="relative isolate pt-6 text-center sm:pt-10">
          <HeroBackdrop game={`/${game.id}`} />
          <span className="mb-4 inline-block rounded-full bg-[#0a080e]/70 px-3 py-1 text-xs font-extrabold text-[#c9b498]">{t("badge")}</span>
          <h1 className="hero-title mb-4 text-4xl font-extrabold tracking-tight sm:text-[52px]">{game.name}</h1>
          <p className="mx-auto max-w-2xl text-lg text-muted-foreground">{t(`games.${game.id}`)}</p>
        </section>

        <section>
          <h2 className="mb-4 text-[26px] font-bold tracking-tight">{t("coming")}</h2>
          <ul className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {game.sections.map((sec, i) => {
              const Icon = ICON[sec];
              return (
                <li
                  key={sec}
                  className={cn(
                    "relative rounded-xl border border-border bg-gradient-to-b from-muted/60 to-card p-5",
                    i === 0 && "shadow-stack mr-2.5 mb-2.5",
                  )}
                >
                  <span aria-hidden className={cn("mb-3 grid size-10 place-items-center rounded-lg", INK)} style={{ ...ink(game), background: `${game.glow}26` }}>
                    <Icon className="size-5" />
                  </span>
                  <span className="absolute top-4 right-4 rounded-full border border-border px-2 py-0.5 text-[10px] font-bold text-muted-foreground">
                    {t("soon")}
                  </span>
                  <h3 className="font-semibold">{t(`sections.${sec}.title`)}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{t(`sections.${sec}.text`)}</p>
                </li>
              );
            })}
          </ul>
        </section>

        <p className="text-sm text-muted-foreground">
          {t.rich("meanwhile", {
            aoe4: (c) => (
              <Link href="/aoe4" className="font-medium text-brand-text hover:underline">
                {c}
              </Link>
            ),
            lol: (c) => (
              <Link href="/lol" className="font-medium text-brand-text hover:underline">
                {c}
              </Link>
            ),
          })}
        </p>
      </div>
    </>
  );
}
