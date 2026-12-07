"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { fallbackSpriteUrls, spriteUrl, type Species } from "../dex";

/**
 * The Pokémon's picture. Pokémon Showdown's renders first; its set misses the newest Méga forms (Floette, Chesnaught…),
 * so a failed load moves on to PokeAPI's renders of the same form, then to its official artwork.
 */
export function MonSprite(props: { species: Species; size?: number; className?: string }) {
  // A new species starts again from the first source.
  return <Sprite key={props.species.id} {...props} />;
}

function Sprite({ species, size = 64, className }: { species: Species; size?: number; className?: string }) {
  const urls = [spriteUrl(species), ...fallbackSpriteUrls(species)];
  const [step, setStep] = useState(0);
  if (step >= urls.length) return <span aria-hidden style={{ width: size, height: size }} className={cn("inline-block shrink-0 rounded-full bg-muted/60", className)} />;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      key={urls[step]}
      src={urls[step]}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
      onError={() => setStep((n) => n + 1)}
      className={cn("shrink-0 object-contain drop-shadow-[0_2px_6px_rgb(0_0_0/.35)]", className)}
      style={{ width: size, height: size }}
    />
  );
}
