import { CIVS, isCivCode, type CivCode } from "@/games/aoe4/aoe4guides/civs";
import { plainText } from "@/games/aoe4/aoe4guides/build-timer";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import type { BuildOrder } from "@/games/aoe4/aoe4guides/types";
import { MAX_STEPS, STRATEGIES, type BuildDraft, type DraftStep } from "./user-builds";

/**
 * A build brought into the editor (Martin, 23/12, after aoe4guides' import): a file or a pasted text in one of three
 * shapes — an overlay export (.bo / .json of RTS Overlay: `build_order`), an aoe4guides build (sections of steps), or
 * a build of this editor. The result is editor lines only; the server cleans them again when the build is saved.
 */
const str = (v: unknown) => (v === undefined || v === null ? "" : String(v));
const num = (v: unknown) => (/^\d{1,3}$/.test(str(v).trim()) && Number(v) > 0 ? String(Number(v)) : "");
const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, "");

/** A civilization code from a code ("ENG"), an aoe4world slug or a name in English or French. */
export function civFrom(v: unknown): CivCode | "" {
  const s = str(v).trim();
  if (isCivCode(s.toUpperCase())) return s.toUpperCase() as CivCode;
  const key = norm(s);
  if (!key) return "";
  const codes = Object.keys(CIVS) as CivCode[];
  return codes.find((c) => [CIVS[c].slug, CIVS[c].label, civLabel(CIVS[c].slug, "en"), civLabel(CIVS[c].slug, "fr")].some((n) => norm(n) === key)) ?? "";
}

/** Seconds or "m:ss" as "m:ss"; "" when there is no time. */
function time(v: unknown): string {
  const s = str(v).trim();
  const m = s.match(/^(\d{1,2}):(\d{2})$/);
  if (m) return `${Number(m[1])}:${m[2]}`;
  if (/^\d{1,4}$/.test(s) && typeof v === "number") return `${Math.floor(v / 60)}:${String(v % 60).padStart(2, "0")}`;
  return "";
}

/** An overlay note: its pictures ("@unit_cavalry/horseman-1.png@") become the word in the file name. */
const note = (v: unknown) => str(v).replace(/@([^@\s]*\/)?([^@/\s]+?)(?:-\d+)?\.(?:png|webp|jpg)@/g, (_, __, name: string) => ` ${name.replace(/[-_]+/g, " ")} `).replace(/[ \t]+/g, " ").trim();

/** Any YouTube address (watch, embed, short) as the short link the editor keeps. */
const youtube = (v: unknown) => {
  const id = str(v).match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:embed\/|watch\?v=|shorts\/))([\w-]{6,20})/)?.[1];
  return id ? `https://youtu.be/${id}` : "";
};

const age = (v: unknown) => (Number(v) >= 1 && Number(v) <= 4 ? Math.round(Number(v)) : 1);

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);

/** The steps of an aoe4guides build as editor lines (icons become their names, notes become a line of text). */
export function draftFromBuild(b: Pick<BuildOrder, "title" | "civ" | "strategy" | "description" | "video" | "steps">): BuildDraft {
  const steps: DraftStep[] = b.steps.flatMap((sec) => sec.steps.map((s) => ({
    // While aging up, the steps belong to the age being left.
    age: age(sec.age ?? s.age), time: time(s.time), villagers: num(s.villagers), food: num(s.food), wood: num(s.wood), gold: num(s.gold), stone: num(s.stone),
    text: plainText(s.description) || plainText(s.gameplan),
  }))).filter((s) => s.text || s.villagers || s.time).slice(0, MAX_STEPS);
  return {
    title: str(b.title).trim().slice(0, 80), civ: civFrom(b.civ), strategy: (STRATEGIES as readonly string[]).includes(str(b.strategy)) ? str(b.strategy) : "",
    description: plainText(b.description).slice(0, 600), video: youtube(b.video), steps,
  };
}

/** Reads a pasted text or a file; null when it is not a build this editor understands. */
export function parseImport(text: string): BuildDraft | null {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isObj(raw)) return null;
  let d: BuildDraft | null = null;
  if (Array.isArray(raw.build_order)) {
    // RTS Overlay: one entry per step, villagers per resource, a list of notes.
    const steps = raw.build_order.filter(isObj).map((s): DraftStep => {
      const r = isObj(s.resources) ? s.resources : {};
      return {
        age: age(s.age), time: time(s.time), villagers: num(s.villager_count), food: num(r.food), wood: num(r.wood), gold: num(r.gold), stone: num(r.stone),
        text: (Array.isArray(s.notes) ? s.notes : []).map(note).filter(Boolean).join("\n").slice(0, 500),
      };
    });
    d = { title: str(raw.name).trim().slice(0, 80), civ: civFrom(raw.civilization), strategy: "", description: str(raw.description ?? "").slice(0, 600), video: str(raw.video ?? ""), steps };
  } else if (Array.isArray(raw.steps) && raw.steps.some((s) => isObj(s) && Array.isArray(s.steps))) {
    d = draftFromBuild({
      title: str(raw.title), civ: str(raw.civ), strategy: str(raw.strategy), description: str(raw.description), video: str(raw.video),
      steps: raw.steps.filter(isObj).map((s) => ({ type: str(s.type), age: Number(s.age) || undefined, steps: (Array.isArray(s.steps) ? s.steps : []).filter(isObj) as never })),
    });
  } else if (Array.isArray(raw.steps)) {
    const steps = raw.steps.filter(isObj).map((s): DraftStep => ({
      age: age(s.age), time: time(s.time), villagers: num(s.villagers), food: num(s.food), wood: num(s.wood), gold: num(s.gold), stone: num(s.stone), text: str(s.text ?? s.description).slice(0, 500),
    }));
    d = { title: str(raw.title).trim().slice(0, 80), civ: civFrom(raw.civ), strategy: (STRATEGIES as readonly string[]).includes(str(raw.strategy)) ? str(raw.strategy) : "", description: str(raw.description ?? "").slice(0, 600), video: str(raw.video ?? ""), steps };
  }
  if (!d) return null;
  d.steps = d.steps.filter((s) => s.text || s.villagers || s.time).slice(0, MAX_STEPS);
  return d.steps.length ? d : null;
}

/** The editor lines as an overlay file (RTS Overlay shape), so a build written here also opens in the other overlays. */
export function toOverlayFile(d: BuildDraft, civName: string) {
  return {
    civilization: civName, name: d.title, author: "1DIFF", source: "https://onediff.app",
    build_order: d.steps.map((s) => ({
      population_count: -1, villager_count: s.villagers ? Number(s.villagers) : -1, age: s.age, ...(s.time ? { time: s.time } : {}),
      resources: { food: Number(s.food) || 0, wood: Number(s.wood) || 0, gold: Number(s.gold) || 0, stone: Number(s.stone) || 0 },
      notes: s.text.split("\n").filter(Boolean),
    })),
  };
}
