import { Brows, Eye, Fangs, Happy, S, Shadow, Spark, type Fig } from "./kit";

/* Bombs, clock and sword summons, healer fairies and fires, and the monsters that some spells bring along. */

/** A round bomb with a fuse. `legs`: it walks. `big`: bigger, with a band. */
const Bomb = ({ color, mark, legs = false, big = false }: { color: string; mark?: "wind" | "water" | "quake"; legs?: boolean; big?: boolean }) => (
  <g {...S} transform={big ? "scale(1.3)" : undefined}>
    <Shadow rx={11} />
    {legs && <path d="M-4 -4L-5 0M4 -4L5 0" stroke="#2a1a12" strokeWidth={2.2} />}
    <path d="M2 -24C4 -29 8 -28 9 -31" fill="none" strokeWidth={1.6} /><Spark x={9.5} y={-31.5} />
    <path d="M-4 -23H4L5 -20H-5Z" fill="#6a7683" />
    <circle cy={-12} r={10.5} fill={color} />
    <path d="M5 -20C11 -16 10 -7 4 -3C9 -8 9 -15 5 -20Z" fill="#000" opacity={0.2} stroke="none" />
    {mark === "wind" && <path d="M-6 -14H4C7 -14 7 -18 4 -18M-6 -10H2C5 -10 5 -6 2 -6" fill="none" stroke="#fff" strokeWidth={1.5} />}
    {mark === "water" && <path d="M0 -19C-4 -14 -4 -10 0 -8C4 -10 4 -14 0 -19Z" fill="#cfeeff" strokeWidth={1} />}
    {mark === "quake" && <path d="M-7 -14L-2 -10L-5 -6M3 -18L6 -13L2 -9" fill="none" stroke="#e8c98a" strokeWidth={1.6} />}
    {!mark && <g><Eye x={-3.6} y={-13} r={2} /><Eye x={3.6} y={-13} r={2} /><Brows y={-13} gap={3.6} w={2.4} /></g>}
    {big && <path d="M-10 -13H10" stroke="#ffd34d" strokeWidth={2} fill="none" />}
  </g>
);
/** The Boombot: a boxy robot with one eye and an antenna. */
const Roublabot = () => (
  <g {...S}><Shadow rx={12} />
    <path d="M-7 -6V0M7 -6V0M-9 0H-5M5 0H9" stroke="#4a5360" strokeWidth={2.6} />
    <path d="M-11 -6V-24H11V-6Z" fill="#8d97a3" /><path d="M-11 -24L-8 -28H8L11 -24Z" fill="#aab4be" />
    <path d="M0 -28V-36" strokeWidth={1.6} /><circle cy={-37} r={2.4} fill="#e0426a" />
    <rect x={-7} y={-22} width={14} height={9} rx={2} fill="#2a1a22" /><circle cx={0} cy={-17.5} r={3.4} fill="#ff5a4a" /><circle cx={0.8} cy={-18.3} r={1.2} fill="#fff" stroke="none" />
    <path d="M-7 -9h14" stroke="#4a5360" strokeWidth={1.4} fill="none" /></g>
);

/** A Xelor clock: a small dial on a stand. `twin`: the Synchro, a copy of the caster, drawn as a clock-faced shade. */
const Cadran = () => (
  <g {...S}><Shadow rx={11} />
    <path d="M-6 0L-3 -6H3L6 0Z" fill="#6b3fa0" />
    <circle cy={-18} r={13} fill="#f1e6c8" /><circle cy={-18} r={13} fill="none" stroke="#6b3fa0" strokeWidth={2.4} />
    <path d="M0 -29V-27M0 -9V-7M-11 -18H-9M9 -18H11" strokeWidth={1.2} /><path d="M0 -18V-26M0 -18L6 -14" strokeWidth={1.8} fill="none" /><circle cy={-18} r={1.4} fill={"#6b3fa0"} /></g>
);
const Synchro = () => (
  <g {...S}><Shadow rx={11} />
    <path d="M-8 -3V0M8 -3V0" stroke="#4a2a70" strokeWidth={2.4} />
    <path d="M-9 -6C-10 -16 -6 -24 0 -24C6 -24 10 -16 9 -6C4 -3 -4 -3 -9 -6Z" fill="#7a55b8" fillOpacity={0.8} />
    <circle cy={-30} r={8} fill="#9a7ad0" fillOpacity={0.85} /><path d="M0 -30V-35M0 -30L3.4 -27.6" strokeWidth={1.6} fill="none" stroke="#f1e6c8" />
    <path d="M-9 -12C-14 -10 -14 -4 -10 -4M9 -12C14 -10 14 -4 10 -4" fill="none" stroke="#9a7ad0" strokeWidth={2} /></g>
);
const Complice = () => (
  <g {...S}><Shadow rx={11} />
    <path d="M-10 0L-8 -22H8L10 0Z" fill="#4a3a78" />
    <path d="M-8 -22C-10 -34 10 -34 8 -22C4 -19 -4 -19 -8 -22Z" fill="#5d4a94" /><ellipse cy={-24} rx={5} ry={4.4} fill="#1a1230" />
    <circle cx={-2} cy={-24.4} r={1.3} fill="#ffd34d" stroke="none" /><circle cx={2} cy={-24.4} r={1.3} fill="#ffd34d" stroke="none" />
    <path d="M-6 -12H6" stroke="#9a7ad0" strokeWidth={1.4} fill="none" /></g>
);

/** A sword that moves on its own. `hungry`: the Voracious Sword, with a mouth; else the Dancing one, with a shimmer. */
const Epee = ({ hungry }: { hungry: boolean }) => (
  <g {...S}><Shadow rx={9} />
    <g transform="rotate(8)">
      <path d="M0 -42L5 -34V-14H-5V-34Z" fill={hungry ? "#d8a8a8" : "#cfe4f2"} />
      <path d="M0 -42L5 -34V-14H0Z" fill={hungry ? "#b97a7a" : "#9ec0d8"} stroke="none" />
      <path d="M-9 -14H9V-11H-9Z" fill="#d9a441" /><path d="M-2 -11H2V-4H-2Z" fill="#8a3a2a" /><circle cy={-3} r={2.6} fill="#d9a441" />
      {hungry ? <g><Eye x={-1.8} y={-30} r={1.8} /><Eye x={1.8} y={-30} r={1.8} /><path d="M-3.4 -24Q0 -20 3.4 -24Z" fill="#6a1f2a" /><Fangs x={0} y={-24} n={3} s={1.1} /></g> : <path d="M-9 -30L-7 -26L-11 -26ZM9 -24L11 -20L7 -20Z" fill="#ffffff" stroke="none" />}
    </g></g>
);
/** The Iop strategist: a small commander with a crest and a banner. */
const Strategist = () => (
  <g {...S}><Shadow rx={11} />
    <path d="M-5 -6V0M5 -6V0" stroke="#4a2f22" strokeWidth={2.6} />
    <path d="M-8 -6L-9 -18H9L8 -6Z" fill="#d8432f" />
    <circle cy={-24} r={7} fill="#e8c08a" /><path d="M-7.4 -25C-8 -33 8 -33 7.4 -25Z" fill="#8d97a3" /><path d="M-1 -33C-1 -38 1 -38 1 -33Z" fill="#e8432c" />
    <Eye x={-2.6} y={-24} r={1.6} /><Eye x={2.6} y={-24} r={1.6} /><Brows y={-24} gap={2.6} w={2} />
    <path d="M10 -2V-34" stroke="#6d4423" strokeWidth={2} /><path d="M10 -34L20 -30L10 -26Z" fill="#f2c84a" /></g>
);
/** A grimacing mask, floating. */
const Mask = () => (
  <g {...S}><Shadow rx={9} />
    <path d="M-10 -20C-10 -38 10 -38 10 -20C10 -10 4 -6 0 -6C-4 -6 -10 -10 -10 -20Z" fill="#e8d6a0" />
    <path d="M-8 -26L-2 -22M8 -26L2 -22" fill="none" strokeWidth={2} /><path d="M-7 -23h4M3 -23h4" stroke="#2a1a12" strokeWidth={3} />
    <path d="M-5 -13L-3 -15L-1 -13L1 -15L3 -13L5 -15" fill="none" strokeWidth={1.4} /><path d="M-9 -31H9" stroke="#d8432f" strokeWidth={1.8} fill="none" /></g>
);
/** The elemental guardian: a stone idol with four coloured gems. */
const Guardian = () => (
  <g {...S}><Shadow rx={11} />
    <path d="M-9 0V-8L-6 -34H6L9 -8V0Z" fill="#a8a29a" />
    <circle cx={0} cy={-27} r={3.2} fill="#e8432c" /><circle cx={-4} cy={-19} r={2.8} fill="#3d8bff" /><circle cx={4} cy={-19} r={2.8} fill="#4fcf6a" /><circle cx={0} cy={-11} r={2.8} fill="#e8c98a" />
    <path d="M-6 -34L0 -40L6 -34Z" fill="#8a847c" /></g>
);
/** An Eliotrope totem: a blue stele with a portal ring. */
const Totem = () => (
  <g {...S}><Shadow rx={10} />
    <path d="M-7 0V-8L-5 -30H5L7 -8V0Z" fill="#5a7ab0" /><path d="M-5 -30L0 -37L5 -30Z" fill="#7a9ad0" />
    <circle cy={-18} r={5.4} fill="#cfe9ff" /><circle cy={-18} r={5.4} fill="none" stroke="#3d8bff" strokeWidth={2} /><path d="M0 -24V-12M-6 -18H6" stroke="#3d8bff" strokeWidth={1.2} /></g>
);

/** A Coney: a pink rabbit with long ears. */
const Lapino = () => (
  <g {...S}><Shadow rx={11} />
    <path d="M-6 -3C-8 0 -4 0 -2 0L-1 -4ZM6 -3C8 0 4 0 2 0L1 -4Z" fill="#f6dce4" />
    <ellipse cy={-11} rx={11} ry={9} fill="#f6dce4" />
    <path d="M-7 -19C-12 -34 -5 -38 -3 -30ZM7 -19C12 -34 5 -38 3 -30Z" fill="#f6dce4" /><path d="M-6 -21C-8 -29 -6 -32 -4.6 -29M6 -21C8 -29 6 -32 4.6 -29" fill="#e89ab4" stroke="none" />
    <Eye x={-3.6} y={-12} r={1.9} /><Eye x={3.6} y={-12} r={1.9} /><path d="M-1.2 -8L0 -7L1.2 -8Z" fill="#e0426a" strokeWidth={0.8} />
    <circle cx={10} cy={-4} r={3} fill="#fff" /></g>
);
/** Kittens of the Ecaflip: angry (orange, claws) or cuddly (white, hearts). */
const Chaton = ({ mad }: { mad: boolean }) => (
  <g {...S}><Shadow rx={10} />
    <path d="M9 -4C17 -8 17 -16 12 -17" fill="none" stroke={mad ? "#e8862a" : "#f1ece0"} strokeWidth={3} />
    <ellipse cy={-9} rx={9} ry={7} fill={mad ? "#e8862a" : "#f1ece0"} />
    <path d="M-9 -15L-8 -27L-2 -20ZM9 -15L8 -27L2 -20Z" fill={mad ? "#e8862a" : "#f1ece0"} /><path d="M-8 -17L-7.6 -23L-4.6 -19.6ZM8 -17L7.6 -23L4.6 -19.6Z" fill="#f2a0b4" stroke="none" />
    <ellipse cy={-18} rx={9} ry={7.6} fill={mad ? "#e8862a" : "#f1ece0"} />
    {mad ? <g><Eye x={-3.4} y={-18} r={1.8} /><Eye x={3.4} y={-18} r={1.8} /><Brows y={-18} gap={3.4} w={2.4} /><path d="M-3 -13L-1.4 -11.4L0 -13L1.4 -11.4L3 -13" fill="none" strokeWidth={1.2} /></g> : <g><Happy x={-3.4} y={-17.6} w={2} /><Happy x={3.4} y={-17.6} w={2} /><path d="M0 -15L-1.4 -13.6H1.4Z" fill="#f2a0b4" strokeWidth={0.8} /><path d="M7 -25c1 -2 3 -1 3 0.6c0 1.6 -3 3 -3 3s-3 -1.4 -3 -3c0 -1.6 2 -2.6 3 -0.6Z" fill="#e0426a" strokeWidth={0.8} /></g>}
  </g>
);
/** The Yapper: a small, angry dog. */
const Roquet = () => (
  <g {...S}><Shadow rx={11} />
    <path d="M-6 -4V0M6 -4V0" stroke="#4a2f22" strokeWidth={2.6} />
    <path d="M9 -10C16 -12 17 -18 13 -19" fill="none" stroke="#7d6a58" strokeWidth={3} />
    <ellipse cy={-10} rx={10} ry={7} fill="#8d7560" />
    <path d="M-10 -22L-10 -32L-4 -26ZM10 -22L10 -32L4 -26Z" fill="#6d5846" />
    <ellipse cy={-20} rx={9} ry={7.6} fill="#8d7560" /><ellipse cy={-16} rx={5} ry={3.4} fill="#d9c4a8" />
    <Eye x={-3.6} y={-21} r={1.8} /><Eye x={3.6} y={-21} r={1.8} /><Brows y={-21} gap={3.6} w={2.4} /><ellipse cy={-17.4} rx={1.8} ry={1.2} fill="#2a1a12" />
    <path d="M-3 -14.5Q0 -12 3 -14.5" fill="none" strokeWidth={1.1} /><Fangs x={0} y={-14.4} n={2} s={1} /></g>
);
/** A spider: the Arachnee, and the larger Major. */
const Arakne = ({ major }: { major: boolean }) => (
  <g {...S} transform={major ? "scale(1.25)" : undefined}><Shadow rx={14} />
    <path d="M-8 -8L-17 -14L-19 -2M-8 -6L-18 -6L-16 2M8 -8L17 -14L19 -2M8 -6L18 -6L16 2" fill="none" stroke={major ? "#3a1f1a" : "#6b3a2a"} strokeWidth={2} />
    <ellipse cx={0} cy={-9} rx={10} ry={8} fill={major ? "#4a2a22" : "#8a4a32"} />
    <path d="M0 -17V-1M-6 -14L-4 -4M6 -14L4 -4" fill="none" stroke="#2a1a12" strokeWidth={1} />
    {major && <path d="M-4 -12L0 -5L4 -12Z" fill="#d8432f" stroke="none" />}
    <circle cy={-20} r={6} fill={major ? "#3a1f1a" : "#6b3a2a"} />
    <circle cx={-2.6} cy={-21} r={1.8} fill="#ffd34d" stroke="none" /><circle cx={2.6} cy={-21} r={1.8} fill="#ffd34d" stroke="none" />
    <path d="M-3 -16L-4 -12M3 -16L4 -12" fill="none" stroke="#f6efd8" strokeWidth={1.4} /></g>
);
/** A Chaferfu: a skeleton in a helmet. `lance`: with a spear. */
const Chaferfu = ({ lance }: { lance: boolean }) => (
  <g {...S}><Shadow rx={11} />
    <path d="M-4 -8V0M4 -8V0" stroke="#e8e0cc" strokeWidth={2.6} />
    <path d="M-7 -9L-6 -22H6L7 -9Z" fill="#8d97a3" /><path d="M-5 -14h10M-5 -18h10" stroke="#2a1a12" strokeWidth={1.2} fill="none" />
    <circle cy={-28} r={7.4} fill="#efe9d8" /><path d="M-7.6 -29C-8 -38 8 -38 7.6 -29Z" fill="#8d97a3" />
    <path d="M-4.6 -28h3.4M1.2 -28h3.4" stroke="#2a1a12" strokeWidth={3.2} /><path d="M-3 -23L-1.6 -24.6L0 -23L1.6 -24.6L3 -23" fill="none" strokeWidth={1.1} />
    {lance ? <g><path d="M11 0V-36" stroke="#8a5a33" strokeWidth={2} /><path d="M11 -44L14 -36H8Z" fill="#dfe6ee" /></g> : <path d="M-9 -16L-14 -26" stroke="#e8e0cc" strokeWidth={2.4} fill="none" />}</g>
);
/** A Cawwot: a talking carrot. `beefy`: bare and muscular; else tasty, with a leafy top and a smile. */
const Cawotte = ({ beefy }: { beefy: boolean }) => (
  <g {...S}><Shadow rx={11} />
    <path d="M-3 -3V0M3 -3V0" stroke="#4a2f22" strokeWidth={2.4} />
    <path d="M-9 -26C-10 -14 -4 -3 0 -3C4 -3 10 -14 9 -26C4 -30 -4 -30 -9 -26Z" fill="#f28a2a" />
    <path d="M5 -28C9 -20 7 -12 1 -4C9 -12 10 -20 8 -26Z" fill="#c9661a" stroke="none" />
    <path d="M-6 -22h4M2 -16h4M-4 -12h3" stroke="#c9661a" strokeWidth={1.1} fill="none" />
    <path d="M-4 -29C-8 -34 -4 -40 -2 -36C-1 -42 3 -42 2 -36C5 -40 9 -34 4 -29Z" fill="#62b04a" />
    {beefy ? <g><path d="M-9 -21C-15 -22 -16 -14 -10 -14ZM9 -21C15 -22 16 -14 10 -14Z" fill="#f28a2a" /><Eye x={-3} y={-22} r={1.8} /><Eye x={3} y={-22} r={1.8} /><Brows y={-22} gap={3} w={2.2} /></g> : <g><Happy x={-3} y={-22} w={2} /><Happy x={3} y={-22} w={2} /><path d="M-3 -17Q0 -14 3 -17" fill="none" strokeWidth={1.3} /></g>}</g>
);

/** Fairies of the Eniripsa and the fires: one colour per effect. */
const Fairy = ({ color }: { color: string }) => (
  <g {...S}><Shadow rx={8} />
    <path d="M-3 -17C-14 -28 -18 -20 -12 -14C-9 -15 -6 -15 -3 -15ZM3 -17C14 -28 18 -20 12 -14C9 -15 6 -15 3 -15Z" fill="#dff4ff" fillOpacity={0.9} />
    <path d="M-4 -8C-4 -17 4 -17 4 -8L2 -3H-2Z" fill={color} /><path d="M-2 -3L-3 0M2 -3L3 0" stroke="#2a1a12" strokeWidth={1.4} fill="none" />
    <circle cy={-22} r={6} fill="#f6e0c8" /><path d="M-6 -23C-7 -30 7 -30 6 -23C2 -26 -2 -26 -6 -23Z" fill={color} />
    <Happy x={-2.2} y={-21.6} w={1.6} /><Happy x={2.2} y={-21.6} w={1.6} />
    <path d="M7 -30l1.2 2.6l2.6 1.2l-2.6 1.2l-1.2 2.6l-1.2 -2.6l-2.6 -1.2l2.6 -1.2Z" fill="#fff6c0" stroke="none" /></g>
);
const Fire = ({ color }: { color: string }) => (
  <g {...S}><Shadow rx={9} />
    <path d="M-9 -4C-14 -14 -6 -20 -5 -28C-2 -24 -1 -22 0 -19C2 -24 4 -28 3 -34C12 -26 14 -14 9 -4C5 0 -5 0 -9 -4Z" fill={color} />
    <path d="M-4 -4C-7 -10 -2 -13 0 -18C3 -13 5 -9 3 -4C1 -2 -2 -2 -4 -4Z" fill="#fff0b0" stroke="none" fillOpacity={0.8} />
    <Eye x={-3} y={-10} r={1.7} /><Eye x={3} y={-10} r={1.7} /></g>
);
const Vial = () => (
  <g {...S}><Shadow rx={9} />
    <path d="M-3 -30H3V-24L9 -9C11 -4 8 -1 4 -1H-4C-8 -1 -11 -4 -9 -9L-3 -24Z" fill="#dff4ff" /><path d="M-8 -8C-4 -11 4 -5 8 -8L9 -9C11 -4 8 -1 4 -1H-4C-8 -1 -11 -4 -9 -9Z" fill="#5ad07a" stroke="none" />
    <path d="M-4 -31H4V-28H-4Z" fill="#8a5a33" /><circle cx={-2} cy={-5} r={1.2} fill="#fff" stroke="none" /><circle cx={3} cy={-8} r={0.9} fill="#fff" stroke="none" /></g>
);

/** A pillar of the earth: a squat stone column with a rune. */
const Pilier = () => (
  <g {...S}><Shadow rx={12} />
    <path d="M-9 0V-4H9V0ZM-7 -4L-6 -32H6L7 -4Z" fill="#a8895a" />
    <path d="M-8 -32H8V-36H-8Z" fill="#c2a470" /><path d="M3 -32L4 -6L7 -4L6 -32Z" fill="#8a6c40" stroke="none" />
    <path d="M-3 -24L0 -28L3 -24L0 -16ZM-4 -12H4" fill="none" stroke="#6fb04e" strokeWidth={1.8} /></g>
);
export const ALLIES: Record<number, Fig> = {
  3112: () => <Bomb color="#d8432f" />, 3113: () => <Bomb color="#e8c24a" mark="wind" />, 3114: () => <Bomb color="#3d8bff" mark="water" />, 5161: () => <Bomb color="#8a6a44" mark="quake" />,
  5162: () => <Bomb color="#6a6a7a" legs />, 5163: () => <Bomb color="#2e2e3a" big />, 3120: Roublabot,
  3960: Cadran, 3958: Synchro, 5144: Complice, 434: () => <Epee hungry />, 5192: () => <Epee hungry={false} />,
  5130: Strategist, 5152: Mask, 5129: Guardian, 5109: Totem,
  7370: Lapino, 5847: () => <Chaton mad />, 5848: () => <Chaton mad={false} />, 5865: Roquet,
  246: () => <Arakne major={false} />, 2630: () => <Arakne major />, 262: () => <Chaferfu lance={false} />, 1108: () => <Chaferfu lance />,
  7220: () => <Cawotte beefy={false} />, 7221: () => <Cawotte beefy />,
  8434: Pilier,
  7372: () => <Fairy color="#e8a23a" />, 7373: () => <Fairy color="#4fcf6a" />, 7374: () => <Fairy color="#e0426a" />, 7375: () => <Fairy color="#3d8bff" />,
  7376: () => <Fire color="#3d8bff" />, 7377: () => <Fire color="#8b64b8" />, 7378: () => <Fire color="#d8432f" />, 7379: () => <Fire color="#5a6a7a" />, 7371: Vial,
};
