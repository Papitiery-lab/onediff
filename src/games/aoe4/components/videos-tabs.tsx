import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { getTranslations } from "next-intl/server";

/**
 * "Vidéos" is one menu entry with two tabs (audit 23/12: Apprendre 10 → 6): the channels' latest videos and the
 * creators' games to watch. The two addresses stay as they were.
 */
const VIEWS = [
  { key: "videos", label: "videosTabLatest", href: "/aoe4/videos" },
  { key: "regarder", label: "videosTabGames", href: "/aoe4/regarder" },
] as const;

export async function VideosTabs({ current }: { current: (typeof VIEWS)[number]["key"] }) {
  const t = await getTranslations("Nav");
  return (
    <div role="tablist" aria-label={t("videos")} className="flex w-fit max-w-full overflow-x-auto rounded-lg border border-border bg-card p-0.5 [scrollbar-width:none]">
      {VIEWS.map((v) => {
        const on = v.key === current;
        return (
          <Link
            key={v.key}
            href={v.href}
            role="tab"
            aria-selected={on}
            aria-current={on ? "page" : undefined}
            className={cn(
              "inline-flex h-10 shrink-0 items-center rounded-md px-3 text-sm transition-colors sm:h-8",
              on ? "bg-info/15 font-medium text-foreground shadow-[inset_0_-2px_0_var(--info)]" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {t(v.label)}
          </Link>
        );
      })}
    </div>
  );
}
