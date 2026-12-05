import { Link } from "@/i18n/navigation";
import { HomeSearch } from "./home-search";
import { cn } from "@/lib/utils";

const GAMES = [
  { href: "/aoe4", name: "Age of Empires IV", mark: "IV", tone: "bg-game-aoe4 text-[#120904]" },
  { href: "/lol", name: "League of Legends", mark: "LoL", tone: "bg-game-lol text-white" },
  { name: "Teamfight Tactics", mark: "TFT" },
  { name: "World of Warcraft", mark: "WoW" },
  { name: "Counter-Strike 2", mark: "CS2" },
  { name: "Valorant", mark: "VAL" },
];

export default function Home() {
  return (
    <div className="mx-auto flex max-w-5xl flex-col items-center gap-8 pt-10 sm:pt-20">
      <h1 className="h1-sm text-center">Tu veux progresser&nbsp;? On te montre comment.</h1>
      <div className="w-full max-w-3xl">
        <HomeSearch />
      </div>

      <ul className="mt-4 grid w-full gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {GAMES.map((g) => {
          const body = (
            <>
              <span className="flex items-start justify-between">
                <span className={cn("grid size-14 place-items-center rounded-xl font-mono text-base font-semibold", g.tone ?? "border border-dashed border-border text-muted-foreground")}>
                  {g.mark}
                </span>
                <span className={cn("rounded-md px-2 py-1 font-mono text-xs", g.href ? "bg-success/15 text-success" : "text-muted-foreground")}>
                  {g.href ? "Ouvert" : "Bientôt"}
                </span>
              </span>
              <span className="text-2xl font-bold tracking-tight">{g.name}</span>
            </>
          );
          return (
            <li key={g.name}>
              {g.href ? (
                <Link
                  href={g.href}
                  className="flex h-[250px] flex-col justify-between rounded-2xl border border-border bg-card p-6 transition-[border-color,box-shadow] hover:border-brand hover:shadow-[4px_4px_0_#c8401c]"
                >
                  {body}
                </Link>
              ) : (
                <div className="flex h-[250px] flex-col justify-between rounded-2xl border border-dashed border-border p-6 text-muted-foreground">{body}</div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
