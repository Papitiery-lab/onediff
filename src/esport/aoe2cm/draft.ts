/**
 * Civilization drafts from aoe2cm.net (the captains-mode tool AoE IV tournaments use).
 * Liquipedia gives each match's draft id (civdraft=…); the public JSON is at https://aoe2cm.net/api/draft/{id}.
 */

export const AOE2CM = "https://aoe2cm.net";

type RawEvent = { player?: string; actionType?: string; chosenOptionId?: string; action?: string };
export type RawDraft = { nameHost?: string; nameGuest?: string; events?: RawEvent[] };

export type Draft = {
  id: string;
  url: string;
  /** Host and guest names as typed in the draft (not always the Liquipedia spelling). */
  players: [string, string];
  /** aoe4world civilization slugs, per side (0 = host, 1 = guest). Duplicates removed. Bans include snipes. */
  bans: [string[], string[]];
  picks: [string[], string[]];
};

/** aoe2cm civ ids whose snake_case form differs from aoe4world's slug. */
const CIV_FIXES: Record<string, string> = {
  zhu_xi_legacy: "zhu_xis_legacy",
  zhu_xis_legacy: "zhu_xis_legacy",
  jeanne_d_arc: "jeanne_darc",
};

/** "aoe4.HolyRomanEmpire" → "holy_roman_empire". Null for maps and other games' options. */
export function civSlug(optionId: string | undefined): string | null {
  const m = optionId?.match(/^aoe4\.([A-Za-z]+)$/);
  if (!m) return null;
  const snake = m[1].replace(/([a-z])([A-Z])/g, "$1_$2").replace(/([A-Z])([A-Z][a-z])/g, "$1_$2").toLowerCase();
  return CIV_FIXES[snake] ?? snake;
}

export function parseDraft(id: string, raw: RawDraft): Draft {
  const bans: [Set<string>, Set<string>] = [new Set(), new Set()];
  const picks: [Set<string>, Set<string>] = [new Set(), new Set()];
  for (const e of raw.events ?? []) {
    const side = e.player === "HOST" ? 0 : e.player === "GUEST" ? 1 : null;
    const civ = civSlug(e.chosenOptionId);
    if (side === null || !civ) continue;
    // A "snipe" removes a civ the opponent picked: for stats it is a ban.
    if (e.actionType === "ban" || e.actionType === "snipe") bans[side].add(civ);
    else if (e.actionType === "pick") picks[side].add(civ);
  }
  return {
    id,
    url: `${AOE2CM}/draft/${id}`,
    players: [raw.nameHost ?? "", raw.nameGuest ?? ""],
    bans: [[...bans[0]], [...bans[1]]],
    picks: [[...picks[0]], [...picks[1]]],
  };
}

export type CivDraftStats = Map<string, { banned: number; picked: number }>;

/**
 * Per civilization: in how many drafts it was banned (by either side) and picked (by either side).
 * Counted once per draft, so a civ both players banned counts one.
 */
export function draftStats(drafts: Draft[]): CivDraftStats {
  const out: CivDraftStats = new Map();
  const bump = (civ: string, k: "banned" | "picked") => {
    const s = out.get(civ) ?? { banned: 0, picked: 0 };
    s[k]++;
    out.set(civ, s);
  };
  for (const d of drafts) {
    for (const c of new Set([...d.bans[0], ...d.bans[1]])) bump(c, "banned");
    for (const c of new Set([...d.picks[0], ...d.picks[1]])) bump(c, "picked");
  }
  return out;
}
