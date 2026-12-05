/**
 * The "1" of the logo drawn as a background motif: its three offset layers (mustard, rust, pink),
 * each see-through, without the front face, so the colours stay distinct instead of mixing into a
 * flat brown. Faded towards the bottom by the `.one-mark` mask. Decorative.
 */
const ONE = "M0 0h52v26h-52zM-26 26h78v26h-78zM-52 52h104v26h-104zM0 78h52v26h-52zM0 104h52v26h-52zM0 130h52v26h-52zM0 156h52v26h-52zM-52 182h156v26h-156z";
const LAYERS: [number, string][] = [
  [24, "#ff2f7d"],
  [12, "#c8401c"],
  [0, "#f6b52a"],
];

export function OneMark({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="-56 -4 200 248" shapeRendering="crispEdges" className={`one-mark ${className ?? ""}`}>
      {LAYERS.map(([d, fill]) => (
        <path key={fill} d={ONE} transform={`translate(${d} ${d})`} fill={fill} className="one-layer" />
      ))}
    </svg>
  );
}
