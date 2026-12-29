import { Eye, Fangs, LINE, S, Shadow, type Fig } from "./kit";

/* Osamodas: the creatures it tames. `big` is the heavier cousin that comes with the next rank of the spell. */
const Tofu = ({ big = false }: { big?: boolean } = {}) => (
  <g {...S} transform={big ? "scale(1.22)" : undefined}>
    <Shadow rx={10} />
    <path d="M-4 -2V0M4 -2V0" stroke="#e08a1e" strokeWidth={2.2} />
    <ellipse cy={-12} rx={13} ry={11.5} fill={big ? "#f3e3b0" : "#f6efd2"} />
    <path d="M3 -23C11 -20 14 -10 7 -3C13 -9 12 -17 3 -23Z" fill="#d9cc9a" stroke="none" />
    <path d="M-12 -12C-18 -15 -17 -6 -10 -7Z" fill="#e8dcae" />
    <path d="M12 -12C18 -15 17 -6 10 -7Z" fill="#e8dcae" />
    <path d="M-2 -23C-4 -29 0 -30 1 -26C3 -31 7 -29 4 -23Z" fill="#f2b03a" />
    <Eye x={-4.6} y={-14} /><Eye x={4.6} y={-14} />
    <path d="M-3 -9.5L0 -6.5L3 -9.5L0 -11.4Z" fill="#f08f1e" />
    {big && <path d="M-8 -5Q0 -1 8 -5" fill="none" stroke="#e4a0a8" strokeWidth={2.4} />}
  </g>
);
const Bouftou = ({ big = false }: { big?: boolean } = {}) => (
  <g {...S} transform={big ? "scale(1.2)" : undefined}>
    <Shadow rx={13} />
    <path d="M-7 -4V0M6 -4V0" stroke="#4a2f22" strokeWidth={2.6} />
    <path d="M-14 -13C-17 -22 -8 -27 0 -24C8 -27 17 -21 14 -13C16 -6 8 -3 0 -4C-8 -3 -16 -6 -14 -13Z" fill={big ? "#e4dac0" : "#f2ecdc"} />
    <path d="M6 -24C14 -21 16 -14 12 -9C15 -17 12 -21 6 -24Z" fill="#d6ceb6" stroke="none" />
    <path d={big ? "M-5 -26C-12 -38 -19 -28 -12 -24M5 -26C12 -38 19 -28 12 -24" : "M-5 -26C-9 -35 -14 -29 -10 -25M5 -26C9 -35 14 -29 10 -25"} fill="#e9dfa6" />
    <path d="M-6 -22C-6 -29 6 -29 6 -22C7 -16 3 -13 0 -13C-3 -13 -7 -16 -6 -22Z" fill="#8a5c3f" />
    <Eye x={-2.6} y={-21} r={1.9} /><Eye x={2.6} y={-21} r={1.9} />
    <ellipse cx={0} cy={-15.8} rx={2.6} ry={1.7} fill="#e6a68a" />
  </g>
);
const Crapipou = ({ big = false }: { big?: boolean } = {}) => (
  <g {...S} transform={big ? "scale(1.2)" : undefined}>
    <Shadow rx={13} />
    <path d="M-12 -4C-17 -4 -16 0 -9 0M12 -4C17 -4 16 0 9 0" fill="#6fb04e" />
    <path d="M-13 -9C-14 -22 14 -22 13 -9C12 -3 -12 -3 -13 -9Z" fill={big ? "#5a9b43" : "#79bd55"} />
    <path d="M6 -19C13 -16 13 -8 8 -4C12 -9 12 -15 6 -19Z" fill="#4f8a3a" stroke="none" />
    <circle cx={-6} cy={-12} r={2} fill="#f2d3d9" stroke="none" /><circle cx={7} cy={-8.5} r={1.5} fill="#f2d3d9" stroke="none" />
    <circle cx={-6.5} cy={-23} r={4.4} fill={big ? "#5a9b43" : "#79bd55"} /><circle cx={6.5} cy={-23} r={4.4} fill={big ? "#5a9b43" : "#79bd55"} />
    <Eye x={-6.5} y={-23.4} r={2.6} /><Eye x={6.5} y={-23.4} r={2.6} />
    <path d="M-8 -13.5Q0 -8.5 8 -13.5" fill="none" strokeWidth={1.5} />
    {big && <path d="M-4 -26L0 -30L4 -26Z" fill="#f2c44a" />}
  </g>
);
const Dragoune = ({ big = false }: { big?: boolean } = {}) => (
  <g {...S} transform={big ? "scale(1.18)" : undefined}>
    <Shadow rx={14} />
    <path d="M-5 -14C-17 -26 -22 -18 -19 -9C-15 -14 -12 -12 -9 -7Z" fill={big ? "#8f2f4a" : "#c9482c"} />
    <path d="M5 -14C17 -26 22 -18 19 -9C15 -14 12 -12 9 -7Z" fill={big ? "#8f2f4a" : "#c9482c"} />
    <path d="M-8 -3C-18 -2 -19 -9 -14 -10" fill="none" stroke={LINE} strokeWidth={4.4} />
    <path d="M-8 -3C-18 -2 -19 -9 -14 -10" fill="none" stroke={big ? "#c95070" : "#e8683f"} strokeWidth={2.2} />
    <path d="M-9 -9C-10 -22 10 -22 9 -9C8 -3 -8 -3 -9 -9Z" fill={big ? "#c95070" : "#e8683f"} />
    <path d="M-5 -8C-4 -4 4 -4 5 -8C4 -12 -4 -12 -5 -8Z" fill="#f7d58c" stroke="none" />
    <path d="M-6 -19L-9 -27L-3 -22M6 -19L9 -27L3 -22" fill="#f7d58c" />
    <path d="M-7 -21C-8 -30 8 -30 7 -21C8 -17 4 -15 0 -15C-4 -15 -8 -17 -7 -21Z" fill={big ? "#c95070" : "#e8683f"} />
    <Eye x={-3} y={-22} r={1.9} /><Eye x={3} y={-22} r={1.9} />
    <path d="M-1.4 -17.4h0.1M1.4 -17.4h0.1" strokeWidth={1.6} />
  </g>
);
/** A stone giant, cracked, with embers in the cracks. */
const Craquolosse = () => (
  <g {...S}>
    <Shadow rx={15} />
    <path d="M-10 -8L-13 0H-3L-2 -8ZM10 -8L13 0H3L2 -8Z" fill="#7d7a78" />
    <path d="M-12 -12L-16 -22L-9 -30L-4 -36H5L10 -30L17 -22L12 -12L7 -6H-7Z" fill="#9a9794" />
    <path d="M6 -34L10 -30L17 -22L12 -12L8 -8Z" fill="#7d7a78" stroke="none" />
    <path d="M-6 -30L-3 -22L-8 -16M4 -28L2 -20L7 -14" fill="none" stroke="#ff8f2a" strokeWidth={1.6} />
    <path d="M-5 -24h4M2 -24h4" stroke="#ffd34d" strokeWidth={2.4} />
    <path d="M-3 -17H3" strokeWidth={1.4} />
  </g>
);
/** A blue scarab with a bolt on its shell. */
const Scarafoudre = () => (
  <g {...S}>
    <Shadow rx={13} />
    <path d="M-11 -4L-16 0M11 -4L16 0M-12 -10L-18 -10M12 -10L18 -10" fill="none" strokeWidth={1.6} />
    <path d="M-12 -12C-12 -24 12 -24 12 -12C12 -4 6 -1 0 -1C-6 -1 -12 -4 -12 -12Z" fill="#3a7fd0" />
    <path d="M0 -22V-1" fill="none" strokeWidth={1} />
    <path d="M2 -21L-3 -12H1L-2 -4L5 -14H1Z" fill="#ffd34d" strokeWidth={0.9} />
    <path d="M-7 -23C-6 -30 6 -30 7 -23Z" fill="#274f90" />
    <path d="M-4 -28L-8 -34M4 -28L8 -34" fill="none" strokeWidth={1.4} />
    <Eye x={-3} y={-25} r={1.6} /><Eye x={3} y={-25} r={1.6} />
  </g>
);
/** An angry green crocodile, jaws open. */
const Crocoleux = () => (
  <g {...S}>
    <Shadow rx={15} />
    <path d="M10 -7C20 -5 20 -1 15 -1" fill="#5ea34a" />
    <path d="M-7 -5V0M5 -5V0" stroke="#3f7a38" strokeWidth={3} />
    <path d="M-12 -10C-13 -20 -4 -22 2 -19C8 -21 14 -17 12 -10C10 -4 -10 -4 -12 -10Z" fill="#6fb85a" />
    <path d="M-12 -22C-10 -28 8 -28 10 -22L12 -17C4 -15 -4 -15 -12 -17Z" fill="#6fb85a" />
    <path d="M-12 -17H12L10 -12H-10Z" fill="#7a2a2a" />
    <Fangs x={0} y={-17} n={4} s={1.8} /><Fangs x={0} y={-12} n={3} s={1.5} />
    <circle cx={-6} cy={-27} r={3.2} fill="#6fb85a" /><circle cx={6} cy={-27} r={3.2} fill="#6fb85a" />
    <Eye x={-6} y={-27} r={1.8} /><Eye x={6} y={-27} r={1.8} />
    <path d="M-9 -31L-4 -29M9 -31L4 -29" fill="none" strokeWidth={1.5} />
  </g>
);
/** A phoenix of embers. */
const Sulfenix = () => (
  <g {...S}>
    <Shadow rx={12} />
    <path d="M-4 -4L-5 0M4 -4L5 0" stroke="#e08a1e" strokeWidth={2} />
    <path d="M-5 -14C-20 -26 -24 -14 -17 -8C-14 -12 -10 -11 -7 -7Z" fill="#f2862a" />
    <path d="M5 -14C20 -26 24 -14 17 -8C14 -12 10 -11 7 -7Z" fill="#f2862a" />
    <path d="M-8 -9C-9 -20 9 -20 8 -9C7 -3 -7 -3 -8 -9Z" fill="#f7a23a" />
    <path d="M-4 -8C-3 -4 3 -4 4 -8Z" fill="#ffd96a" stroke="none" />
    <path d="M-6 -22C-9 -30 -5 -35 -2 -32C-1 -38 3 -38 3 -33C6 -36 10 -32 6 -22Z" fill="#ffd34d" />
    <path d="M-6 -20C-6 -26 6 -26 6 -20C6 -16 3 -15 0 -15C-3 -15 -6 -16 -6 -20Z" fill="#f7a23a" />
    <Eye x={-2.6} y={-20} r={1.6} /><Eye x={2.6} y={-20} r={1.6} />
    <path d="M-1.6 -16.6L0 -14.6L1.6 -16.6Z" fill="#7a2a1a" />
  </g>
);
/** A Gobgob: a small furry ball, all mouth. */
const Gobgob = ({ greedy }: { greedy: boolean }) => {
  const fur = greedy ? "#8b64b8" : "#3fb3a8";
  return (
    <g {...S}>
      <Shadow rx={greedy ? 13 : 10} />
      <path d="M-5 -3V0M5 -3V0" stroke="#4a3a2a" strokeWidth={2.4} />
      <path d={greedy ? "M-14 -12C-15 -26 15 -26 14 -12C13 -5 -13 -5 -14 -12Z" : "M-10 -11C-11 -22 11 -22 10 -11C9 -5 -9 -5 -10 -11Z"} fill={fur} />
      <path d="M-6 -22L-4 -25L-2 -22L0 -25L2 -22L4 -25L6 -22" fill="none" strokeWidth={1.2} />
      <Eye x={-4} y={greedy ? -18 : -16} r={greedy ? 2.2 : 2} /><Eye x={4} y={greedy ? -18 : -16} r={greedy ? 2.2 : 2} />
      {greedy ? <g><path d="M-8 -13Q0 -3 8 -13Q0 -10 -8 -13Z" fill="#5a1f3a" /><Fangs x={0} y={-12.8} n={4} s={1.6} /><path d="M7 -10Q9 -6 7 -4" fill="none" stroke="#9fd0ff" strokeWidth={1.4} /></g> : <g><path d="M-4 -11Q0 -8 4 -11" fill="none" strokeWidth={1.3} /><path d="M-1 -9.6V-6.6H1V-9.6Z" fill="#e8688a" strokeWidth={0.9} /></g>}
    </g>
  );
};
export const OSAMODAS: Record<number, Fig> = {
  8070: Tofu, 8071: () => <Tofu big />, 8072: Bouftou, 8073: () => <Bouftou big />, 8074: Crapipou, 8075: () => <Crapipou big />, 8076: Dragoune, 8077: () => <Dragoune big />,
  8078: Craquolosse, 8079: Scarafoudre, 8080: Crocoleux, 8081: Sulfenix, 8082: () => <Gobgob greedy />, 8083: () => <Gobgob greedy={false} />,
};
