"use client";

import { useEffect, useRef, useState } from "react";
import { itemIconUrl } from "../dex";

/** An item's picture; hidden when PokeAPI has none, so the row never shows a broken image. */
export function ItemIcon({ name, size = 28 }: { name: string; size?: number }) {
  const [broken, setBroken] = useState(false);
  const img = useRef<HTMLImageElement>(null);
  // An image of a server-rendered page can fail before React listens: check once mounted.
  useEffect(() => {
    const el = img.current;
    if (el?.complete && el.naturalWidth === 0) setBroken(true);
  }, []);
  if (broken) return <span aria-hidden style={{ width: size, height: size }} className="inline-block shrink-0 rounded-full bg-muted" />;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img ref={img} src={itemIconUrl(name)} alt="" width={size} height={size} loading="lazy" decoding="async" onError={() => setBroken(true)} className="shrink-0 object-contain" style={{ width: size, height: size }} />
  );
}
