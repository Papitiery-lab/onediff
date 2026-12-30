import type { JSX } from "react";

/* Traps lying on the ground. Each has its own sign on a dark plate edged with its colour; the sign is drawn flat (r = 11), then squashed to lie on the floor. */
export type TrapArt = "tricky" | "paralysing" | "repelling" | "miry" | "insidious" | "frightful" | "lethal" | "sickrat" | "fragmentation" | "drift" | "malevolent" | "calamity" | "grave" | "magnetic" | "desync" | "vendetta";
/** The traps, by the id of the spell that lays them. */
export const TRAPS: Record<number, TrapArt> = {
  12906: "tricky", 12910: "paralysing", 12914: "repelling", 12916: "miry", 12918: "insidious", 12920: "frightful", 12921: "lethal", 12931: "sickrat",
  12941: "fragmentation", 12942: "drift", 12948: "malevolent", 12950: "calamity", 14314: "grave", 13484: "magnetic", 13296: "desync", 32473: "vendetta",
};
const W = "#f1ece0";
const Sign = ({ art, color }: { art: TrapArt; color: string }): JSX.Element => {
  switch (art) {
    case "tricky": return <g fill="none" stroke={W} strokeWidth={1.6}><path d="M-11 0L-6 -5L-3 3L0 -6L3 3L6 -5L11 0M-11 0L-6 5L-3 -3L0 6L3 -3L6 5L11 0" /><circle r={2.4} fill={color} /></g>;
    case "paralysing": return <g fill="none" stroke={W} strokeWidth={2}><circle r={9} /><path d="M-9 0H9M0 -9V9" /><circle r={3} fill={color} stroke={W} strokeWidth={1.2} /></g>;
    case "repelling": return <g fill={W} stroke="none"><circle r={2.6} fill={color} stroke={W} strokeWidth={1.2} /><path d="M-4 -4L-11 -7L-8 -1ZM4 -4L11 -7L8 -1ZM-4 4L-11 7L-8 1ZM4 4L11 7L8 1Z" /></g>;
    case "miry": return <g fill={W} fillOpacity={0.9} stroke="none"><path d="M-10 2C-12 -4 -6 -8 -2 -5C1 -9 9 -8 9 -2C12 0 10 7 4 6C0 9 -7 8 -10 2Z" /><circle cx={-2} cy={-1} r={1.8} fill={color} /><circle cx={4} cy={2} r={1.3} fill={color} /></g>;
    case "insidious": return <g><path d="M-11 0C-5 -8 5 -8 11 0C5 8 -5 8 -11 0Z" fill={W} /><circle r={4.4} fill={color} /><circle r={1.8} fill="#1d1420" /></g>;
    case "frightful": return <g><path d="M-8 8V-3C-8 -12 8 -12 8 -3V8L5 5L2 8L-1 5L-4 8Z" fill={W} /><circle cx={-3} cy={-3} r={2} fill="#1d1420" /><circle cx={3} cy={-3} r={2} fill="#1d1420" /><ellipse cy={3} rx={2} ry={2.6} fill={color} /></g>;
    case "lethal": return <g><path d="M-8 -1C-9 -12 9 -12 8 -1C8 2 5 3 5 6H-5C-5 3 -8 2 -8 -1Z" fill={W} /><circle cx={-3.4} cy={-1} r={2.4} fill="#1d1420" /><circle cx={3.4} cy={-1} r={2.4} fill="#1d1420" /><path d="M-2 5V8M0 5V8M2 5V8" stroke="#1d1420" strokeWidth={1.2} /><path d="M0 1.6L-1.2 3.4H1.2Z" fill="#1d1420" /></g>;
    case "sickrat": return <g><path d="M0 -10C-6 -2 -7 3 -3 7C1 9 6 6 6 2C6 -2 3 -5 0 -10Z" fill={color} stroke={W} strokeWidth={1.4} /><circle cx={-1} cy={2} r={1.6} fill={W} /><circle cx={3} cy={-1} r={1.1} fill={W} /></g>;
    case "fragmentation": return <g fill={W} stroke="none"><path d="M0 -11L2.4 -3L10 -6L5 0L11 4L3 3L2 10L-1 3L-9 7L-5 0L-11 -5L-2 -3Z" /><circle r={2.6} fill={color} /></g>;
    case "drift": return <g fill="none" stroke={W} strokeWidth={2} strokeLinecap="round"><path d="M-9 3C-9 -8 8 -8 8 1C8 6 2 6 2 2" /><path d="M5 -3L8 1L11 -3" strokeLinejoin="round" /><circle cx={-9} cy={3} r={2} fill={color} stroke="none" /></g>;
    case "malevolent": return <g><path d="M-9 4L-6 -9L-2 -3L0 -10L2 -3L6 -9L9 4C4 9 -4 9 -9 4Z" fill={W} /><circle cx={-3} cy={0} r={1.8} fill={color} /><circle cx={3} cy={0} r={1.8} fill={color} /></g>;
    case "calamity": return <g fill={W} stroke="none"><path d="M3 -11L-5 1H0L-3 11L7 -2H1Z" fill={color} stroke={W} strokeWidth={1} /><path d="M-11 -4H-7M8 4H11M-9 8L-6 6" stroke={W} strokeWidth={1.6} /></g>;
    case "grave": return <g><path d="M-9 8V-1C-9 -10 9 -10 9 -1V8Z" fill={W} /><path d="M0 -6V5M-4 -2H4" stroke={color} strokeWidth={2.4} /></g>;
    case "magnetic": return <g fill="none" strokeWidth={3.4}><path d="M-8 8V-1C-8 -12 8 -12 8 -1V8" stroke={color} /><path d="M-8 8V5M8 8V5" stroke={W} /></g>;
    case "desync": return <g><circle r={9.5} fill={W} /><path d="M0 -6V0L5 3" fill="none" stroke="#1d1420" strokeWidth={1.8} strokeLinecap="round" /><path d="M-9 -9L9 9" stroke={color} strokeWidth={2.4} /></g>;
    case "vendetta": return <g fill="none" stroke={W} strokeWidth={1.8}><circle r={8} /><path d="M-12 0H-4M4 0H12M0 -12V-4M0 4V12" /><circle r={2.4} fill={color} stroke="none" /></g>;
  }
};
/** A trap lying on the ground, centred on its cell. */
export function TrapFigure({ art, color }: { art: TrapArt; color: string }) {
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <ellipse rx={15} ry={7.5} fill="#1d1420" stroke={color} strokeWidth={2.2} />
      <ellipse rx={11.4} ry={5.4} fill="none" stroke={W} strokeOpacity={0.25} strokeWidth={1} />
      <g transform="scale(.9 .55)"><Sign art={art} color={color} /></g>
    </g>
  );
}
