import { Cross, Dash, Eye, S, Shadow } from "./kit";

/* Sadida: rag dolls of burlap with a plant growing on their head, and the trees. */
type Plant = "leaves" | "blossom" | "sprout" | "flame" | "moss";
const Top = ({ kind }: { kind: Plant }) => {
  if (kind === "blossom") return <g><path d="M0 -29L1 -34" stroke="#8a5a33" strokeWidth={2} /><g fill="#f4a8c0"><circle cx={-4} cy={-36} r={3.6} /><circle cx={4} cy={-36} r={3.6} /><circle cx={0} cy={-40} r={3.6} /><circle cx={-2.5} cy={-32.5} r={3.2} /><circle cx={3} cy={-32.5} r={3.2} /></g><circle cx={0} cy={-36} r={2} fill="#f2d36a" /></g>;
  if (kind === "flame") return <g><path d="M0 -29L1 -34" stroke="#8a5a33" strokeWidth={2} /><path d="M-1 -33C-8 -35 -9 -41 -6 -43C-3 -41 -1 -39 0 -36C1 -41 5 -45 8 -43C9 -39 5 -34 1 -33Z" fill="#f28a2a" /></g>;
  if (kind === "sprout") return <g><path d="M-3 -29C-3 -33 -5 -34 -6 -36M3 -29C3 -33 5 -34 6 -36" stroke="#8a5a33" strokeWidth={1.8} fill="none" /><path d="M-6 -36C-12 -37 -11 -42 -7 -42C-5 -41 -5 -38 -6 -36ZM6 -36C12 -37 11 -42 7 -42C5 -41 5 -38 6 -36Z" fill="#7cc04c" /></g>;
  if (kind === "moss") return <g><path d="M-10 -26C-12 -34 -4 -37 0 -34C4 -38 12 -34 10 -26C5 -30 -5 -30 -10 -26Z" fill="#6f9a3a" /><path d="M-6 -33l2 -3m4 3l1 -4m3 4l3 -3" stroke="#4a6e2a" strokeWidth={1.2} fill="none" /></g>;
  return <g><path d="M-9 -26C-14 -30 -12 -37 -6 -36C-3 -39 4 -39 6 -36C12 -37 14 -30 9 -26C4 -30 -4 -30 -9 -26Z" fill="#8cc63f" /><path d="M-4 -33L-6 -28M4 -33L6 -28" stroke="#5e8f2a" strokeWidth={1.2} fill="none" /></g>;
};
function Doll({ kind, plant, wear, big }: { kind: "block" | "mad" | "puff" | "gift" | "power" | "sly"; plant: Plant; wear: string; big?: boolean }) {
  const burlap = kind === "power" ? "#b9a56a" : kind === "sly" ? "#cdbb9a" : "#e6d08a";
  const shade = kind === "power" ? "#8f7f4a" : "#c9b06a";
  const wide = kind === "puff" ? 15 : big ? 14 : 11.5;
  return (
    <g {...S}>
      <Shadow rx={wide + 1} />
      {/* stubby legs and arms, sewn on with a brown seam */}
      <path d="M-6 -5C-8 -1 -5 0 -3 0C-1 0 -1 -3 -2 -5ZM6 -5C8 -1 5 0 3 0C1 0 1 -3 2 -5Z" fill={burlap} />
      <path d={`M${-wide + 1} -14C${-wide - 5} -15 ${-wide - 5} -9 ${-wide + 1} -9ZM${wide - 1} -14C${wide + 5} -15 ${wide + 5} -9 ${wide - 1} -9Z`} fill={burlap} />
      {/* the round sack of a body */}
      <path d={`M${-wide} -15C${-wide} -29 ${wide} -29 ${wide} -15C${wide} -6 ${wide - 5} -3 0 -3C${-wide + 5} -3 ${-wide} -6 ${-wide} -15Z`} fill={burlap} />
      <path d={`M${wide - 3} -25C${wide + 1} -17 ${wide} -9 ${wide - 6} -5C${wide - 1} -8 ${wide - 1} -18 ${wide - 3} -25Z`} fill={shade} stroke="none" />
      {/* what it wears, by role */}
      {kind === "block" && <path d="M-12 -12C-6 -8 6 -8 12 -12L11 -7C5 -3 -5 -3 -11 -7Z" fill="#8cc63f" />}
      {kind === "sly" && <path d="M-9 -22C-4 -26 4 -26 9 -22L8 -17C3 -19 -3 -19 -8 -17Z" fill="#6b3fa0" />}
      {kind === "puff" && <path d="M-9 -9C-4 -6 4 -6 9 -9" fill="none" stroke="#7cc04c" strokeWidth={3} />}
      {kind === "gift" && <path d="M-5 -6C-9 -9 -12 -13 -9 -15C-6 -13 -5 -10 -3 -9Z M5 -6C9 -9 12 -13 9 -15C6 -13 5 -10 3 -9Z" fill="#f28a2a" />}
      {kind === "power" && <g><path d="M-12 -15C-16 -20 -11 -24 -8 -21L-9 -15Z" fill="#6f9a3a" /><path d="M12 -15C16 -20 11 -24 8 -21L9 -15Z" fill="#6f9a3a" /></g>}
      {/* stitches */}
      {kind === "mad" ? <g><Cross x={-3} y={-12} /><Cross x={4} y={-9} r={1.5} /><Dash d="M-8 -7L-5 -5" /></g> : kind === "gift" ? <g><Cross x={-3} y={-10} /><Cross x={3.5} y={-12} /><Cross x={0} y={-6.5} r={1.4} /></g> : <Dash d={kind === "power" ? "M-6 -8L-3 -6M3 -6L6 -8" : "M-5 -6L-2 -5M2 -5L5 -6"} />}
      {/* the face: closed happy eyes, or crosses for the mad one */}
      {kind === "mad" ? <g><Cross x={-4} y={-20} r={2} /><Cross x={4} y={-20} r={2} /><Dash d="M-3 -15H3" /></g> : <g><path d="M-7 -20Q-4.5 -23 -2 -20M2 -20Q4.5 -23 7 -20" fill="none" strokeWidth={1.4} /><path d="M-1.6 -16.2Q0 -14.5 1.6 -16.2" fill="none" strokeWidth={1.2} /><circle cx={-9} cy={-16.5} r={2.2} fill="#e8a56a" opacity={0.55} stroke="none" /><circle cx={9} cy={-16.5} r={2.2} fill="#e8a56a" opacity={0.55} stroke="none" /></g>}
      {/* the plant on its head, in the colour of its role */}
      <Top kind={plant} />
      {kind === "block" && <path d="M-8 -17L-3 -21M3 -21L8 -17" stroke="#5e8f2a" strokeWidth={1.4} fill="none" />}
      {wear && null}
    </g>
  );
}
const Bloqueuse = () => <Doll kind="block" plant="leaves" wear="" />;
const Folle = () => <Doll kind="mad" plant="blossom" wear="" />;
const Gonflable = () => <Doll kind="puff" plant="sprout" wear="" />;
const Sacrifiee = () => <Doll kind="gift" plant="flame" wear="" />;
const Surpuissante = () => <Doll kind="power" plant="moss" wear="" big />;
const Fourbe = () => <Doll kind="sly" plant="sprout" wear="" />;

/** A Sadida tree: a sapling at first, then in leaf. `big`: the second and third ranks. */
function Tree({ leaf }: { leaf: boolean }) {
  return (
    <g {...S}>
      <Shadow rx={13} />
      <path d="M-4 0C-3 -8 -3 -12 -5 -17H5C3 -12 3 -8 4 0Z" fill="#8a5a33" />
      {leaf ? (
        <g>
          <circle cx={-9} cy={-24} r={10} fill="#4f9a3c" />
          <circle cx={9} cy={-24} r={10} fill="#4f9a3c" />
          <circle cx={0} cy={-32} r={11.5} fill="#62b04a" />
          <path d="M4 -41C13 -38 14 -28 8 -23C13 -30 11 -37 4 -41Z" fill="#3e7d30" stroke="none" />
          <circle cx={-4} cy={-30} r={1.7} fill="#f2d3d9" stroke="none" />
          <circle cx={6} cy={-24} r={1.7} fill="#f2d3d9" stroke="none" />
        </g>
      ) : <path d="M0 -17C-4 -23 -9 -22 -9 -26C-3 -29 -1 -25 0 -22C1 -27 4 -31 9 -29C8 -24 4 -22 0 -17Z" fill="#62b04a" />}
    </g>
  );
}


/** A Treant: a walking trunk with a crown, face in the bark. */
const Treant = () => (
  <g {...S}>
    <Shadow rx={15} />
    <path d="M-12 0C-10 -8 -8 -12 -9 -18H9C8 -12 10 -8 12 0Z" fill="#7a4f2c" />
    <path d="M-13 -16C-22 -22 -18 -30 -12 -26M13 -16C22 -22 18 -30 12 -26" fill="none" stroke="#7a4f2c" strokeWidth={4} />
    <circle cx={-10} cy={-34} r={9} fill="#4f9a3c" /><circle cx={10} cy={-34} r={9} fill="#4f9a3c" /><circle cx={0} cy={-39} r={10} fill="#62b04a" />
    <path d="M-5 -14h3M2 -14h3" stroke="#f2d36a" strokeWidth={2.6} />
    <path d="M-4 -8Q0 -5 4 -8" fill="none" strokeWidth={1.4} />
    <path d="M-9 -10L-6 -7M9 -10L6 -7" stroke="#4a2f22" strokeWidth={1} fill="none" />
  </g>
);
/** Groute: a round bush of leaves with two eyes looking out. */
const Groute = () => (
  <g {...S}>
    <Shadow rx={13} />
    <path d="M-12 -12C-16 -24 -4 -30 0 -26C5 -31 16 -24 12 -12C14 -5 6 -2 0 -2C-6 -2 -14 -5 -12 -12Z" fill="#5aa23c" />
    <path d="M-8 -22l3 -4M6 -22l2 -5M-2 -8l-3 3M5 -8l3 3" stroke="#3e7d30" strokeWidth={1.4} fill="none" />
    <Eye x={-4} y={-16} r={2.4} /><Eye x={4} y={-16} r={2.4} />
    <path d="M-3 -10Q0 -8 3 -10" fill="none" strokeWidth={1.3} />
  </g>
);
/** A bramble: a knot of thorny stems. */
const Ronce = () => (
  <g {...S}>
    <Shadow rx={12} />
    <path d="M-9 0C-12 -10 -4 -14 -7 -24M0 0C-2 -12 4 -18 1 -30M9 0C12 -10 4 -14 8 -22" fill="none" stroke={"#4a7a30"} strokeWidth={4} />
    <path d="M-9 0C-12 -10 -4 -14 -7 -24M0 0C-2 -12 4 -18 1 -30M9 0C12 -10 4 -14 8 -22" fill="none" stroke="#6fae48" strokeWidth={1.8} />
    <path d="M-10 -12l-5 -2M-6 -18l4 -4M1 -22l-5 -2M2 -26l5 -3M7 -14l5 -2M8 -20l4 -4" fill="none" stroke="#2a1a12" strokeWidth={1.6} />
    <circle cx={1} cy={-30} r={2.6} fill="#e0426a" /><circle cx={-7} cy={-24} r={2} fill="#e0426a" />
  </g>
);
export const SADIDA: Record<number, (p: { leaf: boolean }) => import("react").JSX.Element> = {
  5894: ({ leaf }) => <Tree leaf={leaf} />,
  5895: Bloqueuse, 5896: Folle, 5897: Gonflable, 5898: Sacrifiee, 5899: Surpuissante, 7934: Fourbe, 5900: Treant, 5901: Groute, 7933: Ronce,
};
