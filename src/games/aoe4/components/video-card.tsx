/* eslint-disable @next/next/no-img-element -- YouTube thumbnails, already sized by YouTube */
import { Play } from "lucide-react";
import { OneMark } from "@/components/common/one-mark";
import { Link } from "@/i18n/navigation";
import { thumbUrl, type Video } from "@/games/aoe4/youtube/feed";
import { cn } from "@/lib/utils";

/**
 * One video: thumbnail, title, then a line of details (channel, date, views…).
 * Opens the 1DIFF player in a new tab (or `page`); the thumbnail lifts and shows a play button on hover.
 */
export function VideoCard({
  video,
  meta,
  page,
  sameTab,
  badge,
  className,
}: {
  video: Video;
  meta: string;
  /** A 1DIFF page to open instead of YouTube (e.g. the build the video presents). */
  page?: string;
  /** Open `page` in this tab (the player's own list of related videos). */
  sameTab?: boolean;
  badge?: string;
  className?: string;
}) {
  const href = page ?? `/lecteur/${video.id}`;
  const newTab = !sameTab && !page;
  return (
    <Link
      href={href}
      {...(newTab ? { target: "_blank" } : {})}
      className={cn(
        "group flex flex-col gap-2.5 rounded-xl p-1.5 outline-offset-2 transition-[transform,background-color] duration-150 hover:-translate-y-1 hover:bg-muted/60 focus-visible:outline-2 focus-visible:outline-info motion-reduce:hover:translate-y-0",
        className,
      )}
    >
      <span className="relative block aspect-video overflow-hidden rounded-lg border border-border bg-muted">
        {/* Shown when the thumbnail does not load: the 1DIFF "1" instead of an empty frame. */}
        <OneMark className="absolute top-1/2 left-1/2 h-1/2 w-auto -translate-x-1/2 -translate-y-1/2" />
        <img
          src={thumbUrl(video.id)}
          alt=""
          width={320}
          height={180}
          loading="lazy"
          className="relative size-full object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:group-hover:scale-100"
        />
        <span
          aria-hidden
          className="absolute inset-0 grid place-items-center bg-black/0 opacity-0 transition-[opacity,background-color] duration-150 group-hover:bg-black/30 group-hover:opacity-100"
        >
          <span className="grid size-12 place-items-center rounded-full bg-brand text-on-brand shadow-[0_0_24px_var(--brand)]">
            <Play className="size-5 translate-x-px fill-current" />
          </span>
        </span>
        {badge && (
          <span className="absolute top-2 left-2 rounded-md bg-black/70 px-1.5 py-0.5 text-xs font-bold text-white uppercase">{badge}</span>
        )}
      </span>
      <span className="line-clamp-2 px-1 text-sm leading-snug font-semibold group-hover:text-brand-text">{video.title}</span>
      <span className="-mt-1.5 truncate px-1 text-xs text-muted-foreground">{meta}</span>
    </Link>
  );
}
