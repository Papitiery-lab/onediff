#!/usr/bin/env python3
"""Compiles the AoE IV video knowledge (branch savoir-videos, knowledge/raw/aoe4/lot-*.json, checked against the subtitles) into
src/games/aoe4/data/video-insights.json, in the shape of pro-insights.json (civs, vs, topics, link).
Usage: scripts/aoe4-video-insights.py <dir with the lot-*.json files>"""
import glob, json, re, sys, unicodedata

def norm(s):
    return "".join(c for c in unicodedata.normalize("NFD", s.lower()) if unicodedata.category(c) != "Mn")

# keyword (normalized, whole word) -> aoe4world civ slug
CIVS = {
    "abbassides": "abbasid_dynasty", "ayyoubides": "ayyubids", "byzantins": "byzantines", "byzantin": "byzantines",
    "chinois": "chinese", "delhi": "delhi_sultanate", "ordre du dragon": "order_of_the_dragon", "anglais": "english",
    "francais": "french", "horde d'or": "golden_horde", "saint-empire": "holy_roman_empire", "hre": "holy_roman_empire",
    "lancastre": "house_of_lancaster", "japonais": "japanese", "jeanne d'arc": "jeanne_darc", "jin": "jin_dynasty",
    "templiers": "knights_templar", "maliens": "malians", "macedoniens": "macedonian_dynasty", "mongols": "mongols",
    "ottomans": "ottomans", "rus": "rus", "russes": "rus", "ecossais": "scots", "sengoku": "sengoku_daimyo",
    "tughlaq": "tughlaq_dynasty", "vikings": "vikings", "zhu xi": "zhu_xis_legacy",
}
TOPICS = {
    "economie": "economy", "eco": "economy", "chasse": "economy", "or": "economy", "villageois": "economy", "fermes": "economy",
    "defense": "defense", "tour": "defense", "murs": "defense", "raid": "raid", "agression": "raid", "pression": "raid",
    "reliques": "relics", "feodal": "timing", "chateaux": "timing", "imperial": "timing", "timing": "timing",
    "build": "build", "fast castle": "build", "2tc": "build", "deux forums": "build", "micro": "micro",
    "composition": "composition", "armee": "composition", "contre": "counter", "contre-civ": "counter",
    "siege": "siege", "beliers": "siege", "eclaireur": "scouting", "scouting": "scouting", "placement": "placement",
    "production": "production", "carte": "map", "population": "production", "macro": "economy",
}
KIND_TOPIC = {"counter": "counter", "build": "build", "plan": "build", "reflex": "mistake"}

def civs_in(text):
    t = " " + norm(text) + " "
    out = []
    for k, slug in CIVS.items():
        if re.search(r"(?<![a-z])" + re.escape(k) + r"(?![a-z])", t) and slug not in out:
            out.append(slug)
    return out

def main(src):
    titles_en = json.load(open("scripts/aoe4-video-titles-en.json"))
    raw = []
    for f in sorted(glob.glob(src + "/*.json")):
        raw += json.load(open(f))
    insights, videos, n = [], {}, {}
    for e in raw:
        blob = json.dumps(e, ensure_ascii=False)
        if "incertain" in blob.lower() or e.get("verif") == "douteux":
            continue
        title_ctx = e["title"] + " " + e.get("context", "")
        tags_civs = civs_in(" ".join(e.get("tags", [])))
        target = []
        m = re.search(r"\b(contre|face aux?|face à)\b(.*)", norm(title_ctx))
        if m:
            target = civs_in(m.group(2))
        # A counter or a "contre X" tip is for whoever meets that civilization; the others are about a civilization.
        if target:
            vs, civs = target, []
        else:
            vs, civs = [], civs_in(e.get("context", "")) or tags_civs
        topics = sorted({TOPICS[norm(t)] for t in e.get("tags", []) if norm(t) in TOPICS} | ({KIND_TOPIC[e["kind"]]} if e["kind"] in KIND_TOPIC else set()))
        steps = e.get("steps") or []
        fr, en = e["fr"].strip(), e["en"].strip()
        if steps:
            fr += " " + " → ".join(steps)
        v = e["video"]
        n[v] = n.get(v, 0) + 1
        insights.append({
            "id": f"{v}-c{n[v]:02d}", "video": v, "link": f"https://www.youtube.com/watch?v={v}", "who": e["channel"],
            "kind": "creator", "topics": topics, "civs": civs, "vs": vs, "map": None, "fr": f"{e['title']}. {fr}", "en": f"{titles_en[f'{v}-c{n[v]:02d}']}. {en}" if f"{v}-c{n[v]:02d}" in titles_en else en,
            "level": e.get("level"),
        })
        videos[v] = {"id": v, "url": f"https://www.youtube.com/watch?v={v}", "title": e["channel"], "streamed": "", "channel": e["channel"]}
    out = {"meta": {"generated": "2026-12-13", "source": "branche savoir-videos, knowledge/raw/aoe4", "count": len(insights)}, "videos": list(videos.values()), "insights": insights}
    json.dump(out, open("src/games/aoe4/data/video-insights.json", "w"), ensure_ascii=False, indent=0)
    print(len(insights), "entries,", len(videos), "videos")

main(sys.argv[1])
