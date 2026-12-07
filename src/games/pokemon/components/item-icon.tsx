"use client";

import { useState } from "react";
import { itemIconUrl } from "../dex";

/** An item's picture; hidden when PokeAPI has none, so the row never shows a broken image. */
export function ItemIcon({ name, size = 28 }: { name: string; size?: number }) {
  const [broken, setBroken] = useState(false);
  if (broken) return <span aria-hidden style={{ width: size, height: size }} className="inline-block shrink-0 rounded-full bg-muted" />;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={itemIconUrl(name)} alt="" width={size} height={size} loading="lazy" decoding="async" onError={() => setBroken(true)} className="shrink-0 object-contain" style={{ width: size, height: size }} />
  );
}
