import type { TreeNode } from "@/games/wow/topbuilds";
import { IconImg } from "@/games/wow/components/icon-img";

const icon = (f?: string | null) => (f ? `https://render.worldofwarcraft.com/us/icons/56/${f}.jpg` : null);
const STEP = 600;

/** Ring colour by how many of the best players took the talent: most (brand), many (purple), few (grey). */
export const tone = (share: number) => (share >= 0.7 ? "border-brand bg-brand/20" : share >= 0.3 ? "border-purple-500 bg-purple-500/20" : "border-border bg-muted/40 opacity-70");

/**
 * A talent tree drawn where the nodes really sit in the game (Raider.io gives each node's position), each node with the
 * share of the best players who took it. Scales with its container, so it fits a phone. Only talents taken by at least one player appear.
 */
export function TalentTree({ nodes, title, pct }: { nodes: TreeNode[]; title: string; pct: (n: number) => string }) {
  if (nodes.length === 0) return null;
  const xs = nodes.map((n) => n.x);
  const ys = nodes.map((n) => n.y);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  const cols = Math.round((Math.max(...xs) - minX) / STEP) + 1;
  const rows = Math.round((Math.max(...ys) - minY) / STEP) + 1;
  const w = 100 / cols;
  const h = 100 / rows;
  return (
    <section className="space-y-2">
      <h3 className="text-base font-semibold">{title}</h3>
      <div className="relative w-full rounded-xl border border-border bg-card" style={{ aspectRatio: `${cols * 1.0} / ${rows * 1.0}`, maxHeight: "none" }}>
        {nodes.map((n) => {
          const top = [...n.entries].sort((a, b) => b.count - a.count)[0];
          const label = n.entries.map((e) => `${e.name} ${pct(e.share)}`).join(" / ");
          return (
            <div key={n.id} title={label} className={`absolute rounded-full border-2 ${tone(n.share)}`} style={{ left: `${((n.x - minX) / STEP) * w}%`, top: `${((n.y - minY) / STEP) * h}%`, width: `${w * 0.92}%`, height: `${h * 0.92}%` }}>
              <IconImg src={icon(top.icon)} label={label} short="" size={64} className="!size-full !rounded-full" />
              <span className="absolute inset-x-0 -bottom-0.5 text-center text-[clamp(7px,1.9vw,11px)] leading-none font-bold [text-shadow:0_0_3px_#000]">{pct(n.share).replace(" ", "")}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
