#!/usr/bin/env node
// Turns the transcripts of public coaching videos into short, reworded tips for any game of 1DIFF.
// It never copies a transcript: each video is read ONCE by a small model that returns a few tips in our own words
// (FR + EN) with tags, and the tips are saved in src/core/tips/<game>.json (common format, see src/core/tips/types.ts).
//
//   node scripts/video-tips.mjs --game lol                 # channels of scripts/video-tips/<game>.json, newest videos
//   node scripts/video-tips.mjs --game lol --ids a,b,c     # chosen video ids (for example the whole back catalog from yt-dlp)
//   node scripts/video-tips.mjs --game aoe4 --limit 10 --dry   # only list what would be read
//   node scripts/video-tips.mjs --game lol --subs-only --cookies chrome   # if YouTube refuses: use the Chrome session
//   node scripts/video-tips.mjs --game lol --subs-only --limit 10   # FREE mode: only saves the cleaned subtitles (no API key)
//
// Free mode (--subs-only): no Anthropic key, no summary. The subtitles of each video are saved as text files in
// transcripts/<game>/ (one file per video, plus "lot-*.txt" files that group about a dozen videos to hand over in one go),
// and the tips are extracted afterwards in a Claude conversation.
//
// Needs on the machine that runs it: yt-dlp (transcripts), ANTHROPIC_API_KEY (the summary). YouTube blocks cloud servers:
// run it on a normal computer. Cost: one small-model call per video, never repeated (state in scripts/video-tips/state).
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { tmpdir } from "node:os";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i === -1 ? fallback : process.argv[i + 1]?.startsWith("--") || process.argv[i + 1] === undefined ? true : process.argv[i + 1];
};
const game = arg("game");
if (!game || game === true) {
  console.error("Usage: node scripts/video-tips.mjs --game <lol|aoe4|wow|tft|pokemon|sc2|dow4|...> [--ids a,b] [--limit 20] [--dry]");
  process.exit(1);
}
const limit = Number(arg("limit", 20));
const dry = arg("dry", false) === true;
const subsOnly = arg("subs-only", false) === true;
const subsDir = typeof arg("out", false) === "string" ? arg("out") : join(root, "transcripts", game);
const MODEL = process.env.TIPS_MODEL || "claude-haiku-5-5";

const configPath = join(root, "scripts/video-tips", `${game}.json`);
if (!existsSync(configPath)) {
  console.error(`Pas de config pour "${game}": crée ${configPath} (voir lol.json).`);
  process.exit(1);
}
/** { channels: [{ id, name }], include: regex, exclude: regex, tags: [allowed tags], context: "one line about the game" } */
const config = JSON.parse(readFileSync(configPath, "utf8"));
const statePath = join(root, "scripts/video-tips/state", `${game}.json`);
const outPath = join(root, "src/core/tips", `${game}.json`);
const state = existsSync(statePath) ? JSON.parse(readFileSync(statePath, "utf8")) : { done: {} };
state.subs ??= {};
const tips = existsSync(outPath) ? JSON.parse(readFileSync(outPath, "utf8")) : [];
const save = () => {
  mkdirSync(dirname(statePath), { recursive: true });
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(statePath, JSON.stringify(state, null, 1));
  writeFileSync(outPath, JSON.stringify(tips, null, 1) + "\n");
};

/** Latest videos of a channel from its public RSS feed (15 at most): no key, no quota. */
async function latest(channel) {
  const res = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${channel.id}`);
  if (!res.ok) throw new Error(`RSS ${channel.name}: ${res.status}`);
  const xml = await res.text();
  return [...xml.matchAll(/<entry>[\s\S]*?<yt:videoId>([^<]+)<\/yt:videoId>[\s\S]*?<title>([^<]*)<\/title>[\s\S]*?<published>([^<]+)<\/published>/g)].map((m) => ({
    id: m[1],
    title: m[2].replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&quot;/g, '"'),
    channel: channel.name,
    lang: channel.lang || "en",
  }));
}

/** Title triage, before any reading: guides and lessons in, tier lists, patch notes, reactions and esports out. */
const include = new RegExp(config.include || ".", "i");
const exclude = new RegExp(config.exclude || "^$", "i");
const maxMonths = Number(arg("months", 6)); // only recent videos
const cutoff = Date.now() - maxMonths * 30 * 864e5;
const worth = (v) => include.test(v.title) && !exclude.test(v.title) && (!v.published || Date.parse(v.published) >= cutoff);

const cookies = typeof arg("cookies", false) === "string" ? arg("cookies") : null; // --cookies chrome: use the browser's YouTube session
let lastError = "";
function transcript(id, lang = "en") {
  const dir = join(tmpdir(), `video-tips-${id}`);
  mkdirSync(dir, { recursive: true });
  lastError = "";
  // The original auto captions first ("en-orig"): YouTube often answers 429 for the other variants.
  for (const sub of [`${lang}-orig`, ".*-orig", lang]) {
    lastError = "";
    try {
      execFileSync(
        "yt-dlp",
        [
          "--skip-download", "--write-auto-subs", "--write-subs", "--sub-langs", sub, "--sub-format", "vtt",
          "--sleep-subtitles", "5", "--js-runtimes", "node", ...(cookies ? ["--cookies-from-browser", cookies] : []),
          "-o", join(dir, "%(id)s"), `https://www.youtube.com/watch?v=${id}`,
        ],
        { stdio: ["ignore", "ignore", "pipe"] },
      );
    } catch (e) {
      lastError = String(e.stderr ?? e.message ?? "").trim().split("\n").slice(-2).join(" | ").slice(0, 300);
    }
    if (readdirSync(dir).some((f) => f.endsWith(".vtt"))) {
      lastError = "";
      break;
    }
  }
  const file = readdirSync(dir).find((f) => f.endsWith(".vtt"));
  if (!file) return null;
  // Keep only the spoken words: no timings, no tags, no repeated lines of the rolling auto captions.
  const lines = readFileSync(join(dir, file), "utf8")
    .split("\n")
    .filter((l) => l && !/^(WEBVTT|Kind:|Language:|NOTE)/.test(l) && !/-->/.test(l) && !/^\d+$/.test(l))
    .map((l) => l.replace(/<[^>]+>/g, "").trim())
    .filter(Boolean);
  const out = [];
  for (const l of lines) if (out[out.length - 1] !== l) out.push(l);
  return out.join(" ");
}

const PROMPT = (title, context, tags) => `You analyse the transcript of a coaching video about ${context}. Video title: "${title}".
Extract 3 to 6 ACTIONABLE tips a player can apply (a habit, a rule, a decision), reworded in your own words (never quote the speaker).
Skip sales pitches, sponsor reads, jokes and stories. Answer ONLY with JSON: {"tips":[{"fr":"...","en":"...","tags":["..."],"level":"low|mid|high"}]}.
Each tip: 1 to 3 sentences, positive and motivating tone, FR and EN versions. Allowed tags (pick 1 to 3): ${tags.join(", ")}.
"level" = the rank range it helps most (low = beginner/low elo, mid, high).`;

async function summarize(video, text) {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) throw new Error("ANTHROPIC_API_KEY manquante");
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 1500,
      messages: [{ role: "user", content: `${PROMPT(video.title, config.context, config.tags)}\n\nTRANSCRIPT:\n${text.slice(0, 60000)}` }],
    }),
  });
  if (!res.ok) throw new Error(`Anthropic ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const body = await res.json();
  const raw = body.content?.map((c) => c.text ?? "").join("") ?? "";
  const json = JSON.parse(raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1));
  return (json.tips ?? []).filter((t) => t.fr && t.en);
}

let videos;
const ids = arg("ids", null);
if (typeof ids === "string") videos = ids.split(",").map((x) => {
  const [id, lang = "en", channel = ""] = x.trim().split(":"); // id[:lang[:channel]]
  return { id, lang, channel, title: id };
});
else videos = (await Promise.all(config.channels.map((c) => latest(c).catch((e) => (console.error(e.message), []))))).flat();

const todo = videos.filter((v) => !(subsOnly ? state.subs[v.id] : state.done[v.id]) && (typeof ids === "string" || worth(v))).slice(0, limit);
console.log(`${videos.length} vidéos, ${todo.length} à lire (déjà lues ou écartées par le titre : ${videos.length - todo.length}).`);
if (dry) for (const v of todo) console.log(`- ${v.id} ${v.channel} · ${v.title}`);
else if (subsOnly) {
  mkdirSync(subsDir, { recursive: true });
  const safe = (x) => x.replace(/[^a-z0-9]+/gi, "-").slice(0, 40);
  const fresh = [];
  let refused = 0;
  for (const v of todo) {
    const text = transcript(v.id, v.lang);
    if (/429|Too Many Requests/i.test(lastError)) {
      // YouTube asks for a pause: two refusals in a row stop the run cleanly (the videos not read are retried next time).
      if (++refused >= 2) {
        console.log("YouTube demande une pause (trop de demandes). Arrêt propre : relance la même commande dans une heure.");
        break;
      }
    } else refused = 0;
    if (!text || text.length < 2000) {
      // Only a video that really has no subtitles is marked: a refusal of YouTube (an error) is retried next time.
      if (!lastError) state.subs[v.id] = "no-transcript";
      console.log(`× ${v.id} pas de sous-titres${lastError ? ` (${lastError})` : ""}`);
      continue;
    }
    const body = `# ${v.title}\n# ${v.channel}\n# https://www.youtube.com/watch?v=${v.id}\n\n${text}\n`;
    writeFileSync(join(subsDir, `${safe(v.channel || "video")}__${v.id}.txt`), body);
    fresh.push(body);
    state.subs[v.id] = "ok";
    await new Promise((r) => setTimeout(r, 8000)); // a calm pace: YouTube refuses fast series
    console.log(`✓ ${v.id} ${Math.round(text.length / 1000)} k caractères · ${v.title}`);
    mkdirSync(dirname(statePath), { recursive: true });
    writeFileSync(statePath, JSON.stringify(state, null, 1));
  }
  // Groups of about 300 000 characters (~12 videos): one file to hand over at a time.
  const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-");
  let part = 1;
  let acc = "";
  const flush = () => acc && (writeFileSync(join(subsDir, `lot-${stamp}-${part++}.txt`), acc), (acc = ""));
  for (const b of fresh) {
    if (acc.length + b.length > 300_000) flush();
    acc += `\n\n=====\n${b}`;
  }
  flush();
  console.log(`${fresh.length} sous-titres enregistrés dans ${subsDir}`);
} else
  for (const v of todo) {
    const text = transcript(v.id);
    if (!text || text.length < 2000) {
      if (!lastError) state.done[v.id] = "no-transcript";
      save();
      console.log(`× ${v.id} pas de transcription${lastError ? ` (${lastError})` : ""}`);
      continue;
    }
    try {
      const found = await summarize(v, text);
      found.forEach((t, i) =>
        tips.push({ id: `${v.id}-${i + 1}`, game, video: v.id, channel: v.channel || undefined, fr: t.fr, en: t.en, tags: (t.tags ?? []).filter((x) => config.tags.includes(x)), level: ["low", "mid", "high"].includes(t.level) ? t.level : "mid" }),
      );
      state.done[v.id] = found.length;
      console.log(`✓ ${v.id} ${found.length} conseils · ${v.title}`);
    } catch (e) {
      console.error(`× ${v.id} ${e.message}`);
      continue; // not marked done: retried next time
    }
    save();
  }
console.log(`${tips.length} conseils pour ${game}.`);
