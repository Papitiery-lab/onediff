import type { Element } from "./damage";

/** The sounds of the Poutch, made by 1DIFF in the browser: no file to load, nothing taken from the game. */
export type Sound = Element | "bonus" | "summon" | "trap" | "step" | "turn" | "no";
/** One layer of a sound: a tone that slides, or a breath of noise through a filter that slides. Times in seconds. */
export type Note = { wave: OscillatorType | "noise"; from: number; to: number; at: number; length: number; volume: number };

const n = (wave: Note["wave"], from: number, to: number, at: number, length: number, volume: number): Note => ({ wave, from, to, at, length, volume });

const RECIPES: Record<Sound, Note[]> = {
  // A thud and falling stones.
  earth: [n("sine", 150, 42, 0.22, 0.34, 0.3), n("noise", 700, 120, 0.22, 0.3, 0.2), n("noise", 1400, 500, 0.42, 0.12, 0.07)],
  // A breath that flares up.
  fire: [n("noise", 300, 1900, 0, 0.24, 0.1), n("noise", 2600, 260, 0.22, 0.45, 0.22), n("sawtooth", 130, 55, 0.22, 0.26, 0.07)],
  // Drops, then a splash.
  water: [n("sine", 420, 900, 0.02, 0.1, 0.1), n("sine", 620, 1250, 0.12, 0.09, 0.09), n("noise", 1700, 420, 0.22, 0.38, 0.16), n("sine", 900, 320, 0.26, 0.2, 0.09)],
  // A whistle of wind.
  air: [n("noise", 700, 3600, 0, 0.26, 0.13), n("noise", 3800, 900, 0.22, 0.4, 0.13), n("triangle", 880, 1320, 0.2, 0.22, 0.05)],
  neutral: [n("noise", 2400, 700, 0.18, 0.09, 0.14), n("triangle", 230, 80, 0.22, 0.2, 0.24)],
  bonus: [n("triangle", 523, 523, 0, 0.16, 0.12), n("triangle", 659, 659, 0.09, 0.16, 0.12), n("triangle", 784, 784, 0.18, 0.3, 0.13)],
  summon: [n("sine", 180, 540, 0, 0.32, 0.16), n("noise", 500, 2200, 0.1, 0.26, 0.08), n("triangle", 660, 990, 0.26, 0.24, 0.09)],
  trap: [n("square", 320, 160, 0, 0.05, 0.06), n("square", 210, 95, 0.08, 0.08, 0.08)],
  step: [n("noise", 520, 200, 0, 0.07, 0.08), n("noise", 460, 180, 0.13, 0.07, 0.07)],
  turn: [n("triangle", 392, 392, 0, 0.14, 0.1), n("triangle", 587, 587, 0.12, 0.26, 0.11)],
  no: [n("square", 170, 130, 0, 0.12, 0.05)],
};
export const recipe = (s: Sound): Note[] => RECIPES[s];

export const soundOf = ({ refused, el, kind }: { refused?: boolean; el: Element | null; kind: "hit" | "bonus" | "summon" | "trap" }): Sound => (refused ? "no" : kind === "hit" ? (el ?? "neutral") : kind);

const KEY = "dofus-poutch-muted";
let ctx: AudioContext | null = null;
let hiss: AudioBuffer | null = null;

export const isMuted = () => { try { return localStorage.getItem(KEY) === "1"; } catch { return false; } };
export const setMuted = (on: boolean) => { try { localStorage.setItem(KEY, on ? "1" : "0"); } catch { /* private window: only for this visit */ } };

/** Plays a sound. Called from a tap or a click, as browsers ask; silent where the browser has no sound. */
export function playSound(s: Sound) {
  if (typeof window === "undefined" || !window.AudioContext) return;
  ctx ??= new AudioContext();
  const c = ctx;
  if (c.state === "suspended") void c.resume();
  const start = c.currentTime + 0.01;
  for (const l of recipe(s)) {
    const t = start + l.at;
    const gain = c.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(l.volume, t + Math.min(0.02, l.length / 3));
    gain.gain.exponentialRampToValueAtTime(0.0001, t + l.length);
    gain.connect(c.destination);
    if (l.wave === "noise") {
      if (!hiss) {
        hiss = c.createBuffer(1, c.sampleRate, c.sampleRate);
        const d = hiss.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      const src = c.createBufferSource();
      const filter = c.createBiquadFilter();
      src.buffer = hiss;
      filter.type = "bandpass";
      filter.Q.value = 0.9;
      filter.frequency.setValueAtTime(l.from, t);
      filter.frequency.exponentialRampToValueAtTime(l.to, t + l.length);
      src.connect(filter).connect(gain);
      src.start(t);
      src.stop(t + l.length);
    } else {
      const osc = c.createOscillator();
      osc.type = l.wave;
      osc.frequency.setValueAtTime(l.from, t);
      osc.frequency.exponentialRampToValueAtTime(l.to, t + l.length);
      osc.connect(gain);
      osc.start(t);
      osc.stop(t + l.length);
    }
  }
}
