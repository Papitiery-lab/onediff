"use client";
import { useState } from "react";
import { ExternalLink } from "lucide-react";
import type { TreeNode } from "@/games/wow/topbuilds";
import { IconImg } from "@/games/wow/components/icon-img";

const icon = (f?: string | null) => (f ? `https://render.worldofwarcraft.com/us/icons/56/${f}.jpg` : null);
const STEP = 600;
const pct = (x: number) => `${Math.round(x * 100)} %`;

/** Ring colour by how many of the best players took the talent: most (brand), many (purple), few (grey). */
export const tone = (share: number) => (share >= 0.7 ? "border-brand bg-brand/20" : share >= 0.3 ? "border-purple-500 bg-purple-500/20" : "border-border bg-muted/40 opacity-70");

/**
 * A talent tree drawn where the nodes really sit in the game, each node ringed by how many of the best players took it.
 * Hover, focus or tap a node: its talents, their share, and the description sit in the panel under the tree (like a tooltip, but
 * readable on a phone), with a link to the spell on Wowhead. Wider than a phone? The tree scrolls sideways instead of shrinking.
 */
export function TalentTree({ nodes, title, lang, hint }: { nodes: TreeNode[]; title: string; lang: "fr" | "en"; hint: string }) {
  const [sel, setSel] = useState<number | null>(null);
  if (nodes.length === 0) return null;
  const xs = nodes.map((n) => n.x);
  const ys = nodes.map((n) => n.y);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  const cols = Math.round((Math.max(...xs) - minX) / STEP) + 1;
  const rows = Math.round((Math.max(...ys) - minY) / STEP) + 1;
  const picked = nodes.find((n) => n.id === sel) ?? null;
  const wowhead = (id: number) => `https://www.wowhead.com/${lang === "fr" ? "fr/" : ""}spell=${id}`;
  return (
    <section className="space-y-2">
      <h3 className="text-base font-semibold">{title}</h3>
      <div className="overflow-x-auto rounded-xl border border-border bg-card p-2 sm:p-3" style={{ ["--cell" as string]: "clamp(34px, 6.4vw, 54px)" }}>
        <div className="relative mx-auto" style={{ width: `calc(var(--cell) * ${cols})`, height: `calc(var(--cell) * ${rows})` }}>
          {nodes.map((n) => {
            const top = [...n.entries].sort((a, b) => b.count - a.count)[0];
            const label = n.entries.map((e) => `${e.name} ${pct(e.share)}`).join(" / ");
            return (
              <button
                key={n.id}
                type="button"
                title={label}
                aria-label={label}
                onClick={() => setSel(n.id)}
                onMouseEnter={() => setSel(n.id)}
                onFocus={() => setSel(n.id)}
                className={`absolute flex items-center justify-center rounded-full border-2 transition-transform hover:z-10 hover:scale-110 focus-visible:z-10 focus-visible:scale-110 ${tone(n.share)} ${sel === n.id ? "z-10 scale-110 ring-2 ring-info" : ""}`}
                style={{ left: `calc(var(--cell) * ${(n.x - minX) / STEP} + var(--cell) * 0.04)`, top: `calc(var(--cell) * ${(n.y - minY) / STEP} + var(--cell) * 0.04)`, width: "calc(var(--cell) * 0.92)", height: "calc(var(--cell) * 0.92)" }}
              >
                <IconImg src={icon(top?.icon)} label={top?.name ?? ""} short="" size={64} className="!size-full !rounded-full" />
                <span aria-hidden className="pointer-events-none absolute inset-x-0 -bottom-1 text-center text-[clamp(8px,1.9vw,11px)] leading-none font-extrabold text-white [text-shadow:0_0_3px_#000,0_0_3px_#000]">
                  {Math.round((top?.share ?? n.share) * 100)}%
                </span>
                {n.entries.length > 1 && <span aria-hidden className="absolute -right-0.5 -bottom-0.5 size-2.5 rounded-full border border-background bg-info" />}
              </button>
            );
          })}
        </div>
      </div>
      <div className="min-h-16 rounded-xl border border-border bg-card/60 p-3 text-sm" aria-live="polite">
        {picked ? (
          <ul className="space-y-2.5">
            {[...picked.entries].sort((a, b) => b.count - a.count).map((e) => (
              <li key={e.name} className="flex gap-3">
                <IconImg src={icon(e.icon)} label={e.name} short="" size={40} className="!size-10 self-start object-cover" />
                <div className="min-w-0 space-y-0.5">
                  <p className="font-semibold">
                    {e.name} <span className="score font-normal text-muted-foreground">{pct(e.share)}</span>
                  </p>
                  {e.desc && <p className="text-muted-foreground">{e.desc}</p>}
                  {e.spellId && (
                    <a href={wowhead(e.spellId)} target="_blank" rel="noopener" className="inline-flex min-h-8 items-center gap-1 text-xs text-brand-text hover:underline">
                      Wowhead <ExternalLink className="size-3" aria-hidden />
                    </a>
                  )}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted-foreground">{hint}</p>
        )}
      </div>
    </section>
  );
}
