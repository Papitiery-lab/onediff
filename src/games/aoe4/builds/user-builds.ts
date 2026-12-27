import { randomBytes } from "node:crypto";
import type { Db } from "@/core/db";
import { publicNameSql } from "@/core/account/public-name";
import { isCivCode } from "@/games/aoe4/aoe4guides/civs";
import { ICON_PATH, iconUrl } from "@/games/aoe4/aoe4guides/hosts";
import type { BuildOrder, BuildSection } from "@/games/aoe4/aoe4guides/types";

/**
 * Builds written by players in the 1DIFF editor (benchmark 22/12, Martin). Saved with the shape of an aoe4guides build, so
 * the build page, the timer and the overlay read them as they are. A build is reached by its link only: it is not listed
 * with the public builds and not indexed.
 */
export const USER_BUILD_PREFIX = "u-";
export const isUserBuildId = (id: string) => /^u-[a-z2-9]{10}$/.test(id);
const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";
const newId = () => USER_BUILD_PREFIX + [...randomBytes(10)].map((b) => ALPHABET[b % ALPHABET.length]).join("");

export const MAX_STEPS = 60;
export const MAX_BUILDS = 30;
/** aoe4guides strategies the builds page knows how to name (its styles). */
export const STRATEGIES = ["Rush", "Timing Attack", "Fast Castle", "Boom"] as const;

/** One line of the editor: an age, a time, where villagers work, what to do. */
export type DraftStep = { age: number; time: string; villagers: string; food: string; wood: string; gold: string; stone: string; text: string };
export type BuildDraft = {
  title: string; civ: string; strategy: string; description: string; video: string; steps: DraftStep[];
  /** Pictures used in the steps: a step writes `{Name}`, this gives the picture of that name (a path under data.aoe4world's images). */
  icons?: Record<string, string>;
  /** The build this one was copied from, named on its page (aoe4guides asked for the source to be cited). */
  remixOf?: { id: string; title: string; author?: string };
};
export const MAX_ICONS = 80;
const BUILD_ID = /^[A-Za-z0-9_-]{6,40}$/;

const clean = (v: unknown, max: number) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max);
const lines = (v: unknown, max: number) => String(v ?? "").replace(/\r/g, "").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim().slice(0, max);
/** "12", "" (not shown) — digits only, at most 3. */
const count = (v: unknown) => (/^\d{1,3}$/.test(String(v ?? "").trim()) ? String(Number(String(v).trim())) : "");
/** "m:ss" kept, anything else dropped. */
const time = (v: unknown) => {
  const m = String(v ?? "").trim().match(/^(\d{1,2}):([0-5]\d)$/);
  return m ? `${Number(m[1])}:${m[2]}` : "";
};
/** A YouTube address only (the build page embeds it). */
const video = (v: unknown) => {
  const s = clean(v, 120);
  return /^https:\/\/(www\.youtube\.com\/watch\?v=|youtu\.be\/)[\w-]{6,20}([?&][\w=&-]*)?$/.test(s) ? s : "";
};

/** What the browser sent, reduced to what a build may hold; null when it has no title, no civ or no step. */
export function sanitizeDraft(raw: unknown): BuildDraft | null {
  const r = (raw ?? {}) as Record<string, unknown>;
  const title = clean(r.title, 80);
  const civ = String(r.civ ?? "");
  const steps = (Array.isArray(r.steps) ? r.steps : []).slice(0, MAX_STEPS).map((x): DraftStep => {
    const s = (x ?? {}) as Record<string, unknown>;
    const age = Number(s.age);
    return {
      age: age >= 1 && age <= 4 ? Math.round(age) : 1, time: time(s.time), villagers: count(s.villagers),
      food: count(s.food), wood: count(s.wood), gold: count(s.gold), stone: count(s.stone), text: lines(s.text, 500),
    };
  }).filter((s) => s.text || s.villagers || s.time);
  if (!title || !isCivCode(civ) || !steps.length) return null;
  const strategy = (STRATEGIES as readonly string[]).includes(String(r.strategy)) ? String(r.strategy) : "";
  // Only the pictures a step really names are kept.
  const text = steps.map((x) => x.text).join("\n");
  const icons: Record<string, string> = {};
  for (const [name, path] of Object.entries((r.icons ?? {}) as Record<string, unknown>).slice(0, 400)) {
    if (Object.keys(icons).length >= MAX_ICONS) break;
    if (/^[^{}<>\n]{1,60}$/.test(name) && typeof path === "string" && ICON_PATH.test(path) && text.includes(`{${name}}`)) icons[name] = path;
  }
  const from = (r.remixOf ?? null) as Record<string, unknown> | null;
  const remixOf = from && BUILD_ID.test(String(from.id)) && clean(from.title, 120)
    ? { id: String(from.id), title: clean(from.title, 120), ...(clean(from.author, 60) ? { author: clean(from.author, 60) } : {}) }
    : undefined;
  return {
    title, civ, strategy, description: lines(r.description, 600), video: video(r.video), steps,
    ...(Object.keys(icons).length ? { icons } : {}), ...(remixOf ? { remixOf } : {}),
  };
}

// The build page reads descriptions as author HTML (text, <br>, aoe4guides icons): the player's text goes in as plain text.
const esc = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
// `{Name}` becomes the picture of that name when the build holds one (its name stays as the picture's title, which the timer and the overlay read).
const toHtml = (text: string, icons: Record<string, string> = {}) =>
  esc(text).replace(/\n/g, "<br>").replace(/\{([^{}<>]{1,80})\}/g, (m, name: string) => {
    const path = icons[name.replace(/&quot;/g, '"').replace(/&amp;/g, "&")];
    return path ? `<img src="${iconUrl(path)}" title="${name}">` : m;
  });
const seconds = (t: string) => {
  const [m, s] = t.split(":").map(Number);
  return m * 60 + s;
};

/** The draft as a build: steps grouped by age in the order written, age timings read from the first step of each age. */
export function toBuild(id: string, d: BuildDraft, author: { id: string; name: string }): BuildOrder {
  const sections: BuildSection[] = [];
  for (const s of d.steps) {
    let last = sections.at(-1);
    if (!last || last.age !== s.age) sections.push((last = { type: "age", age: s.age, steps: [] }));
    last.steps.push({ time: s.time, villagers: s.villagers, food: s.food, wood: s.wood, gold: s.gold, stone: s.stone, description: toHtml(s.text, d.icons) });
  }
  const reached = (age: number) => {
    const first = d.steps.find((s) => s.age === age && s.time);
    return first ? { t: seconds(first.time), e: true } : undefined;
  };
  const ageTimings = { feudal: reached(2), castle: reached(3), imperial: reached(4) };
  return {
    id, title: d.title, description: d.description, civ: d.civ, strategy: d.strategy || undefined, video: d.video || undefined,
    author: author.name, authorUid: author.id, views: 0, score: 0, steps: sections, ...(d.remixOf ? { remixOf: d.remixOf } : {}),
    ...(ageTimings.feudal || ageTimings.castle || ageTimings.imperial ? { ageTimings } : {}),
  };
}

type Row = { id: string; user_id: string; author: string; data: BuildDraft | string; updated_at: string };
const draftOf = (r: Row) => (typeof r.data === "string" ? (JSON.parse(r.data) as BuildDraft) : r.data);

export async function getUserBuild(db: Db, id: string): Promise<BuildOrder | null> {
  if (!isUserBuildId(id)) return null;
  const rows = await db.query<Row>(`SELECT b.id, b.user_id, ${publicNameSql("u")} AS author, b.data, b.updated_at FROM user_builds b JOIN users u ON u.id = b.user_id WHERE b.id = $1`, [id]);
  return rows[0] ? toBuild(rows[0].id, draftOf(rows[0]), { id: rows[0].user_id, name: rows[0].author }) : null;
}

export type SaveResult = { ok: true; id: string } | { ok: false; error: "invalid" | "limit" | "notFound" };

/** Creates a build, or updates one of the player's own (an id that is not theirs changes nothing). */
export async function saveUserBuild(db: Db, userId: string, raw: unknown, id?: string | null): Promise<SaveResult> {
  const d = sanitizeDraft(raw);
  if (!d) return { ok: false, error: "invalid" };
  if (id) {
    if (!isUserBuildId(id)) return { ok: false, error: "notFound" };
    const rows = await db.query(`UPDATE user_builds SET data = $3, civ = $4, title = $5, updated_at = now() WHERE id = $1 AND user_id = $2 RETURNING id`, [id, userId, JSON.stringify(d), d.civ, d.title]);
    return rows.length ? { ok: true, id } : { ok: false, error: "notFound" };
  }
  const [{ n }] = await db.query<{ n: number | string }>(`SELECT count(*) AS n FROM user_builds WHERE user_id = $1`, [userId]);
  if (Number(n) >= MAX_BUILDS) return { ok: false, error: "limit" };
  const fresh = newId();
  await db.query(`INSERT INTO user_builds (id, user_id, civ, title, data) VALUES ($1, $2, $3, $4, $5)`, [fresh, userId, d.civ, d.title, JSON.stringify(d)]);
  return { ok: true, id: fresh };
}

export async function deleteUserBuild(db: Db, userId: string, id: string): Promise<boolean> {
  if (!isUserBuildId(id)) return false;
  return (await db.query(`DELETE FROM user_builds WHERE id = $1 AND user_id = $2 RETURNING id`, [id, userId])).length === 1;
}

/** The player's own builds, last changed first. */
export async function myUserBuilds(db: Db, userId: string): Promise<{ id: string; title: string; civ: string; updatedAt: string }[]> {
  const rows = await db.query<{ id: string; title: string; civ: string; updated_at: string }>(
    `SELECT id, title, civ, updated_at FROM user_builds WHERE user_id = $1 ORDER BY updated_at DESC LIMIT $2`, [userId, MAX_BUILDS],
  );
  return rows.map((r) => ({ id: r.id, title: r.title, civ: r.civ, updatedAt: String(r.updated_at) }));
}

/** The player's own builds for one civilization, newest first, in the shape every build reader takes (the overlay). */
export async function myBuildsFor(db: Db, userId: string, civ: string): Promise<BuildOrder[]> {
  const rows = await db.query<{ id: string }>(`SELECT id FROM user_builds WHERE user_id = $1 AND civ = $2 ORDER BY updated_at DESC LIMIT $3`, [userId, civ, MAX_BUILDS]);
  const builds = await Promise.all(rows.map((r) => getUserBuild(db, r.id)));
  return builds.filter((b): b is BuildOrder => b !== null);
}

/** The editor lines of any build of the editor, to start a copy from it (a build is public to whoever has its link). */
export async function publicDraft(db: Db, id: string): Promise<BuildDraft | null> {
  if (!isUserBuildId(id)) return null;
  const rows = await db.query<Row>(`SELECT id, user_id, '' AS author, data, updated_at FROM user_builds WHERE id = $1`, [id]);
  // The copy names the build it comes from, not that build's own source.
  return rows[0] ? { ...draftOf(rows[0]), remixOf: undefined } : null;
}

/** The draft of one of the player's own builds, to edit it. */
export async function myDraft(db: Db, userId: string, id: string): Promise<BuildDraft | null> {
  if (!isUserBuildId(id)) return null;
  const rows = await db.query<Row>(`SELECT id, user_id, '' AS author, data, updated_at FROM user_builds WHERE id = $1 AND user_id = $2`, [id, userId]);
  return rows[0] ? draftOf(rows[0]) : null;
}
