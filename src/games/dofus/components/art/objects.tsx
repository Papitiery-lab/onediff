import { Brows, Eye, Face, S, Shadow, type Fig } from "./kit";

/* Things that stand or roll on the board: the animated objects of the Enutrof, the Steamer's machines, the Pandawa's barrels, the Cra's beacons, the Feca's shields. */
const Leg = () => <path d="M-5 -4V0M5 -4V0" stroke="#4a2f22" strokeWidth={2.4} />;

/** A living bag, tied at the neck. */
const Sac = () => (
  <g {...S}><Shadow rx={12} /><Leg />
    <path d="M-12 -10C-14 -22 -5 -26 -4 -30L4 -30C5 -26 14 -22 12 -10C10 -3 -10 -3 -12 -10Z" fill="#c9a263" />
    <path d="M-5 -29C-8 -35 -2 -36 0 -33C2 -36 8 -35 5 -29Z" fill="#a9803f" /><path d="M-5 -29H5" stroke="#e8c070" strokeWidth={1.6} />
    <path d="M8 -20C11 -14 9 -8 6 -5" fill="none" stroke="#a9803f" strokeWidth={1.6} /><Face x={0} y={-15} /></g>
);
/** A shovel with a face, walking on its blade. */
const Shovel = ({ gold = false }: { gold?: boolean }) => (
  <g {...S}><Shadow rx={11} />
    <path d="M-1.4 -17V-38H1.4V-17Z" fill="#8a5a33" /><path d="M-5 -38H5V-35H-5Z" fill="#6d4423" />
    <path d="M-9 -16C-9 -22 9 -22 9 -16C9 -8 3 -2 0 -1C-3 -2 -9 -8 -9 -16Z" fill={gold ? "#f2c84a" : "#aab4be"} />
    {gold && <g stroke="none" fill="#fff6c0"><path d="M-12 -30L-10 -26L-14 -26ZM13 -26L15 -22L11 -22Z" /><circle cx={11} cy={-36} r={1.4} /></g>}
    {!gold && <Face x={0} y={-13} />}
  </g>
);
/** A satchel with a strap and a flap. */
const Musette = () => (
  <g {...S}><Shadow rx={12} /><Leg />
    <path d="M-12 -8L-10 -24H10L12 -8C6 -3 -6 -3 -12 -8Z" fill="#b5784a" />
    <path d="M-10 -24C-8 -17 8 -17 10 -24Z" fill="#8f5a34" /><circle cy={-16} r={1.6} fill="#f2c84a" />
    <path d="M-7 -24C-5 -36 5 -36 7 -24" fill="none" stroke="#6d4423" strokeWidth={2.4} />
    <Face x={0} y={-10} /></g>
);
/** A trunk on legs, lid open a crack. */
const Malle = () => (
  <g {...S}><Shadow rx={13} /><Leg />
    <path d="M-13 -5V-20H13V-5Z" fill="#9a6232" /><path d="M-13 -20C-12 -30 12 -30 13 -20Z" fill="#b8793e" />
    <path d="M-13 -13H13M-6 -29V-5M6 -29V-5" fill="none" stroke="#5a3a1c" strokeWidth={1.4} />
    <rect x={-2.4} y={-16} width={4.8} height={4.4} rx={1} fill="#f2c84a" /><Face x={0} y={-24} /></g>
);
/** A chest that bites. */
const Coffre = () => (
  <g {...S}><Shadow rx={13} /><Leg />
    <path d="M-13 -4V-16H13V-4Z" fill="#8a5428" />
    <path d="M-13 -16C-12 -29 12 -29 13 -16Z" fill="#b8793e" />
    <path d="M-13 -16H13" stroke="#2a1a12" strokeWidth={1.4} /><path d="M-9 -16l2 3l2 -3M-1 -16l2 3l2 -3M5 -16l2 3l2 -3" fill="#f6efd8" strokeWidth={0.8} />
    <rect x={-2.6} y={-19} width={5.2} height={5} rx={1} fill="#f2c84a" />
    <Eye x={-4} y={-23} r={1.8} /><Eye x={4} y={-23} r={1.8} /><Brows y={-23} gap={4} w={2.4} /></g>
);
/** A spade with a face, blade in the air. */
const Beche = () => (
  <g {...S}><Shadow rx={10} />
    <path d="M-1.4 0V-22H1.4V0Z" fill="#8a5a33" />
    <path d="M-6 -22H6V-25H-6Z" fill="#6d4423" />
    <path d="M-8 -26C-8 -39 8 -39 8 -26C8 -24 6 -24 0 -24C-6 -24 -8 -24 -8 -26Z" fill="#aab4be" />
    <Face x={0} y={-32} mad /></g>
);

/** A little submarine with a porthole. */
const Bathyscaphe = () => (
  <g {...S}><Shadow rx={14} />
    <path d="M-14 -10C-14 -22 14 -22 14 -10C14 -4 8 -3 0 -3C-8 -3 -14 -4 -14 -10Z" fill="#e8b23a" />
    <path d="M-5 -21V-27H5V-21ZM0 -27V-33H6" fill="#c9922a" />
    <circle cx={-3} cy={-13} r={5} fill="#7fd0e8" /><circle cx={-3} cy={-13} r={5} fill="none" stroke="#c9922a" strokeWidth={2} />
    <path d="M12 -10L18 -14L18 -6Z" fill="#c9922a" /><Eye x={-3} y={-13} r={2} /></g>
);
/** A trawler with a net. */
const Chalutier = () => (
  <g {...S}><Shadow rx={15} />
    <path d="M-16 -10H16L11 -2H-11Z" fill="#c8402c" /><path d="M-8 -10V-20H4V-10Z" fill="#f1e6c8" /><path d="M-5 -16h6" strokeWidth={1.6} />
    <path d="M2 -20V-34L12 -22Z" fill="#e8b23a" />
    <path d="M-16 -10C-22 -8 -20 -2 -14 -3" fill="none" stroke="#e8e0c0" strokeWidth={1.4} /><path d="M-18 -8l3 2M-17 -5l3 1" stroke="#e8e0c0" strokeWidth={1} /></g>
);
/** A drill pointing up from a base. */
const Foreuse = () => (
  <g {...S}><Shadow rx={12} />
    <path d="M-11 0V-8H11V0Z" fill="#6a7683" />
    <path d="M-8 -8L0 -38L8 -8Z" fill="#c7ced6" />
    <path d="M-6 -14L6 -18M-4 -20L4 -23M-2 -27L2 -29" fill="none" stroke="#6a7683" strokeWidth={1.6} />
    <circle cx={-7} cy={-4} r={1.4} fill="#f2c84a" stroke="none" /><circle cx={7} cy={-4} r={1.4} fill="#f2c84a" stroke="none" /></g>
);
/** A lifebuoy that watches over the team. */
const Gardienne = () => (
  <g {...S}><Shadow rx={12} /><Leg />
    <circle cy={-17} r={13} fill="#f1ece0" /><circle cy={-17} r={5} fill="#3a2a30" stroke="none" />
    <path d="M-10 -26L-5 -21M10 -26L5 -21M-10 -8L-5 -13M10 -8L5 -13" stroke="#d8432f" strokeWidth={4.4} />
    <circle cy={-17} r={13} fill="none" /></g>
);
/** A harpoon on a swivel. */
const Harponneuse = () => (
  <g {...S}><Shadow rx={12} />
    <path d="M-8 0L-4 -8H4L8 0Z" fill="#6a7683" /><circle cy={-10} r={6} fill="#8d97a3" />
    <path d="M-2 -12L14 -30" stroke="#8a5a33" strokeWidth={3} /><path d="M12 -26L18 -36L20 -26Z" fill="#dfe6ee" />
    <path d="M-4 -12L-12 -6" stroke="#e8b23a" strokeWidth={1.6} fill="none" /></g>
);
/** A tactical turret on three legs. */
const Tactirelle = () => (
  <g {...S}><Shadow rx={12} />
    <path d="M-4 -12L-12 0M4 -12L12 0M0 -12V0" fill="none" stroke="#6a7683" strokeWidth={2.4} />
    <path d="M-9 -12C-9 -24 9 -24 9 -12Z" fill="#8d97a3" /><path d="M2 -20H16V-16H2Z" fill="#6a7683" />
    <circle cx={-2} cy={-17} r={2.2} fill="#ffd34d" stroke="none" /></g>
);

/** A barrel with a face, a little the worse for wear. */
const Tonneau = ({ tipsy }: { tipsy: boolean }) => (
  <g {...S}><Shadow rx={12} />
    <path d="M-10 -4C-14 -14 -12 -24 -9 -30H9C12 -24 14 -14 10 -4C4 -1 -4 -1 -10 -4Z" fill={tipsy ? "#c58a4a" : "#9a6232"} />
    <path d="M-12 -12C-4 -9 4 -9 12 -12M-11 -22C-4 -19 4 -19 11 -22" fill="none" stroke="#4a2f22" strokeWidth={1.6} />
    <path d="M-9 -30C-4 -33 4 -33 9 -30" fill="#e0b070" />
    {tipsy ? <g><circle cx={5} cy={-35} r={2} fill="#bfe6ff" /><circle cx={-3} cy={-38} r={1.4} fill="#bfe6ff" /></g> : <path d="M-3 -34L3 -38" stroke="#8a5a33" strokeWidth={1.6} />}
    <path d="M-5 -19l3 3m0 -3l-3 3" stroke="#2a1a12" strokeWidth={1.3} fill="none" /><circle cx={4} cy={-17.5} r={1.9} fill="#fff" /><path d="M-3 -11Q0 -8 3 -11" fill="none" strokeWidth={1.3} /></g>
);
/** A round panda, Pandawasta. */
const Pandawasta = () => (
  <g {...S}><Shadow rx={13} />
    <path d="M-8 -4C-10 -1 -5 0 -3 0L-2 -5ZM8 -4C10 -1 5 0 3 0L2 -5Z" fill="#2a2a30" />
    <ellipse cy={-13} rx={13} ry={11} fill="#f6f2ea" />
    <path d="M-13 -13C-14 -8 -10 -6 -8 -6L-9 -14ZM13 -13C14 -8 10 -6 8 -6L9 -14Z" fill="#2a2a30" />
    <circle cx={-8} cy={-26} r={4} fill="#2a2a30" /><circle cx={8} cy={-26} r={4} fill="#2a2a30" />
    <ellipse cx={-4.4} cy={-18} rx={3.2} ry={4} fill="#2a2a30" transform="rotate(14 -4.4 -18)" /><ellipse cx={4.4} cy={-18} rx={3.2} ry={4} fill="#2a2a30" transform="rotate(-14 4.4 -18)" />
    <circle cx={-4.2} cy={-18.4} r={1.2} fill="#fff" stroke="none" /><circle cx={4.2} cy={-18.4} r={1.2} fill="#fff" stroke="none" />
    <ellipse cy={-13.6} rx={1.8} ry={1.2} fill="#2a2a30" /><path d="M-2.4 -11Q0 -9 2.4 -11" fill="none" strokeWidth={1.2} /></g>
);
/** A bamboo stem, a short one or a tall one. */
const Bambou = ({ tall }: { tall: boolean }) => {
  const h = tall ? 40 : 24;
  return (
    <g {...S}><Shadow rx={9} />
      <path d={`M-3.4 0V${-h}H3.4V0Z`} fill="#8cc63f" />
      <path d={`M-3.4 ${-h * 0.33}H3.4M-3.4 ${-h * 0.66}H3.4`} stroke="#4f7d1f" strokeWidth={1.6} fill="none" />
      <path d={`M3 ${-h * 0.5}C10 ${-h * 0.55} 12 ${-h * 0.62} 14 ${-h * 0.58}C10 ${-h * 0.5} 8 ${-h * 0.46} 3 ${-h * 0.5}ZM-3 ${-h * 0.8}C-10 ${-h * 0.85} -12 ${-h * 0.92} -14 ${-h * 0.88}C-10 ${-h * 0.8} -8 ${-h * 0.76} -3 ${-h * 0.8}Z`} fill="#62b04a" />
      <path d={`M-4 ${-h}C-4 ${-h - 3} 4 ${-h - 3} 4 ${-h}Z`} fill="#6fae48" /></g>
  );
};

/** A beacon: a pole with a light, tactical (blue, with a sight) or for survival (green, with a cross). */
const Balise = ({ survival }: { survival: boolean }) => {
  const c = survival ? "#4fcf6a" : "#3d8bff";
  return (
    <g {...S}><Shadow rx={10} />
      <path d="M-6 0L-3 -6H3L6 0Z" fill="#6a7683" /><path d="M-1.4 -6V-26H1.4V-6Z" fill="#8d97a3" />
      <circle cy={-30} r={7} fill={c} /><circle cy={-30} r={7} fill="none" /><circle cy={-30} r={3} fill="#fff" fillOpacity={0.55} stroke="none" />
      {survival ? <path d="M-1.6 -35V-25M-6 -30H4" stroke="#fff" strokeWidth={2.2} /> : <path d="M-11 -30H-8M8 -30H11M0 -41V-38M0 -22V-19" stroke="#fff" strokeWidth={1.6} />}</g>
  );
};

/** An aegis: a glowing round shield standing on the ground. */
const Egide = () => (
  <g {...S}><Shadow rx={12} />
    <circle cy={-17} r={14} fill="#3d8bff" /><circle cy={-17} r={9.5} fill="#9ec9ff" /><circle cy={-17} r={4} fill="#fff" stroke="none" />
    <path d="M0 -31V-26M0 -8V-3M-14 -17H-9M9 -17H14" stroke="#fff" strokeWidth={1.4} fill="none" /></g>
);
const Pavois = () => (
  <g {...S}><Shadow rx={12} />
    <path d="M-11 -8L-12 -32H12L11 -8L0 -1Z" fill="#8d6a3a" /><path d="M-8 -9L-9 -29H9L8 -9L0 -4Z" fill="#c9a24a" />
    <path d="M0 -29V-5M-9 -18H9" stroke="#5a3a1c" strokeWidth={1.6} fill="none" /><circle cy={-18} r={2.6} fill="#e8d28a" /></g>
);
const Lanterne = () => (
  <g {...S}><Shadow rx={9} />
    <path d="M-1.4 0V-30H1.4V0Z" fill="#6d4423" /><path d="M1 -30C8 -32 9 -26 9 -22" fill="none" stroke="#6d4423" strokeWidth={2} />
    <path d="M5 -22H13V-14H5Z" fill="#f2c84a" /><path d="M4 -23L9 -27L14 -23Z" fill="#6a7683" /><path d="M5 -14H13L12 -12H6Z" fill="#6a7683" />
    <path d="M9 -20V-16" stroke="#fff" strokeWidth={1.6} /></g>
);
const Barricade = () => (
  <g {...S}><Shadow rx={14} />
    <path d="M-14 -2V-8H14V-2Z" fill="#8a5a33" /><path d="M-10 -8L-10 -28L-6 -32L-2 -28L-2 -8ZM2 -8L2 -28L6 -32L10 -28L10 -8Z" fill="#a8743f" />
    <path d="M-14 -16H14" stroke="#5a3a1c" strokeWidth={2} fill="none" /></g>
);
const Bastion = () => (
  <g {...S}><Shadow rx={13} />
    <path d="M-10 0V-22H-7V-26H-3V-22H3V-26H7V-22H10V0Z" fill="#a8a29a" />
    <path d="M10 -22V0H5V-22Z" fill="#8a847c" stroke="none" />
    <path d="M-4 0V-9C-4 -13 4 -13 4 -9V0Z" fill="#3a2a30" /><path d="M-8 -17h3M5 -17h3" stroke="#3a2a30" strokeWidth={2} /></g>
);

export const OBJECTS: Record<number, Fig> = {
  5830: Sac, 5829: () => <Shovel gold />, 5834: () => <Shovel />, 5838: Musette, 5839: Malle, 5840: Coffre, 5841: Beche,
  5831: Bathyscaphe, 5832: Chalutier, 5833: Foreuse, 5835: Gardienne, 5836: Harponneuse, 5837: Tactirelle,
  5843: () => <Tonneau tipsy={false} />, 5844: () => <Tonneau tipsy />, 5845: Pandawasta, 5846: () => <Bambou tall />, 7355: () => <Bambou tall={false} />,
  8347: () => <Balise survival={false} />, 8348: () => <Balise survival />,
  5903: Egide, 5910: Pavois, 7841: Lanterne, 7864: Barricade, 7865: Bastion,
};
