"use client";
/* eslint-disable @next/next/no-img-element -- YouTube thumbnail */

import { useState } from "react";
import { Play } from "lucide-react";
import { thumbUrl } from "@/games/aoe4/youtube/feed";

/**
 * A YouTube video that loads only when the visitor presses play: until then it is a
 * thumbnail, so the page stays light and YouTube sets no cookie (youtube-nocookie).
 */
export function YouTubeEmbed({ id, title, playLabel }: { id: string; title: string; playLabel: string }) {
  const [playing, setPlaying] = useState(false);
  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-border bg-black">
      {playing ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          className="size-full animate-in fade-in duration-300"
        />
      ) : (
        <button type="button" onClick={() => setPlaying(true)} className="group absolute inset-0 cursor-pointer" aria-label={`${playLabel} : ${title}`}>
          <img
            src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`}
            onError={(e) => (e.currentTarget.src = thumbUrl(id))}
            alt=""
            width={480}
            height={360}
            className="size-full object-cover opacity-90 transition-[opacity,transform] duration-300 group-hover:scale-[1.02] group-hover:opacity-100 motion-reduce:group-hover:scale-100"
          />
          <span className="absolute inset-0 grid place-items-center">
            <span className="btn-press grid size-16 place-items-center rounded-full bg-brand text-on-brand transition-transform group-hover:scale-110 group-active:scale-95">
              <Play className="size-7 translate-x-0.5 fill-current" aria-hidden />
            </span>
          </span>
        </button>
      )}
    </div>
  );
}
