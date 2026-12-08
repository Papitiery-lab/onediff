"""Large-scale AoE IV audit (08/12): marks by mode, rank and civ, and how the site's rules behave.

Reads players.jsonl (extract.audit.ts) and writes reperes.json (+ a text report on stdout).
Usage: python3 -I scripts/aoe4-audit/analyse.py <dir>
"""
import json, sys, random, statistics as st
from collections import defaultdict, Counter

D = sys.argv[1]
rows = [json.loads(l) for l in open(f"{D}/players.jsonl") if l.strip()]
MODES = ["rm_1v1", "rm_2v2", "rm_3v3", "rm_4v4"]
BR = ["bronze-argent", "or", "platine", "diamant", "conquerant"]
random.seed(7)


def q(xs, p):
    xs = sorted(xs)
    if not xs:
        return None
    k = (len(xs) - 1) * p
    f = int(k)
    c = min(f + 1, len(xs) - 1)
    return xs[f] + (xs[c] - xs[f]) * (k - f)


def ci_median(xs, n=400):
    if len(xs) < 10:
        return None
    meds = sorted(st.median(random.choices(xs, k=len(xs))) for _ in range(n))
    return [round(meds[int(0.025 * n)], 1), round(meds[int(0.975 * n)], 1)]


def summ(xs):
    xs = [x for x in xs if x is not None]
    if not xs:
        return None
    return {"n": len(xs), "p25": round(q(xs, .25), 1), "med": round(q(xs, .5), 1), "p75": round(q(xs, .75), 1), "ci": ci_median(xs)}


METRICS = {
    "v5": lambda r: r["v5"] if r["duration"] >= 300 else None,
    "v10": lambda r: r["v10"] if r["duration"] >= 600 else None,
    "v15": lambda r: r["v15"] if r["duration"] >= 900 else None,
    "v20": lambda r: r["v20"] if r["duration"] >= 1200 else None,
    "alive15": lambda r: r["alive15"] if r["duration"] >= 900 else None,
    "feudal": lambda r: r["feudal"],
    "castle": lambda r: r["castle"],
    "bank": lambda r: r["bank"],
    "income10": lambda r: r["income10"] if r["duration"] >= 600 else None,
    "apm": lambda r: r["apm"] or None,
    "army10": lambda r: r["army10"],
    "firstArmy": lambda r: r["firstArmy"],
    "secondTc": lambda r: r["secondTc"],
    "vLost20": lambda r: r["vLost20"] if r["duration"] >= 1200 else None,
    "idleMissed": lambda r: r["idle"]["missed"] if r["idle"] else None,
    "kd": lambda r: round(r["kills"] / r["losses"], 2) if r["losses"] else None,
    "duration": lambda r: r["duration"],
}

out = {"players": len(rows), "games": len({r["gameId"] for r in rows}), "byModeRank": {}, "winLoss": {}, "rules": {}, "villagers": {}, "civ": {}}

# 1. Marks by mode and rank.
for m in MODES:
    for b in BR:
        rs = [r for r in rows if r["mode"] == m and r["bracket"] == b]
        out["byModeRank"][f"{m}|{b}"] = {"players": len(rs), "games": len({r["gameId"] for r in rs}), **{k: summ([f(r) for r in rs]) for k, f in METRICS.items()}}

# 2. Winners against losers: share of games where the winning side is higher (team mean in team games).
def side_mean(rs, f):
    xs = [f(r) for r in rs]
    xs = [x for x in xs if x is not None]
    return st.mean(xs) if xs else None

games = defaultdict(list)
for r in rows:
    games[r["gameId"]].append(r)
for m in MODES:
    for b in BR + ["*"]:
        res = {}
        for k, f in METRICS.items():
            hi = lo = tie = 0
            diffs = []
            for g in games.values():
                if g[0]["mode"] != m or (b != "*" and g[0]["bracket"] != b):
                    continue
                w = side_mean([r for r in g if r["result"] == "win"], f)
                l = side_mean([r for r in g if r["result"] == "loss"], f)
                if w is None or l is None:
                    continue
                diffs.append(w - l)
                hi += w > l
                lo += w < l
                tie += w == l
            if hi + lo:
                res[k] = {"n": hi + lo + tie, "winnerHigher": round(hi / (hi + lo), 3), "medDiff": round(st.median(diffs), 1)}
        out["winLoss"][f"{m}|{b}"] = res

# 3. Rules: trigger rate by mode, rank and result, and lift (losers / winners).
RULES = ["bank", "idle", "raids", "fights", "choices", "pros"]
for m in MODES + ["*"]:
    for b in BR + ["*"]:
        rs = [r for r in rows if (m == "*" or r["mode"] == m) and (b == "*" or r["bracket"] == b)]
        if not rs:
            continue
        W = [r for r in rs if r["result"] == "win"]
        L = [r for r in rs if r["result"] == "loss"]
        res = {"n": len(rs)}
        for rule in RULES:
            fw = sum(any(p["id"] == rule for p in r["top"]) for r in W) / max(1, len(W))
            fl = sum(any(p["id"] == rule for p in r["top"]) for r in L) / max(1, len(L))
            res[rule] = {"win": round(fw, 3), "loss": round(fl, 3), "lift": round(fl / fw, 2) if fw else None}
        res["noPriority"] = {"win": round(sum(not r["top"] for r in W) / max(1, len(W)), 3), "loss": round(sum(not r["top"] for r in L) / max(1, len(L)), 3)}
        res["noStrength"] = {"win": round(sum(r["strengths"] == 0 for r in W) / max(1, len(W)), 3), "loss": round(sum(r["strengths"] == 0 for r in L) / max(1, len(L)), 3)}
        res["topCount"] = {"win": round(st.mean(len(r["top"]) for r in W), 2) if W else None, "loss": round(st.mean(len(r["top"]) for r in L), 2) if L else None}
        # AUC: does the total impact of the Top 3 rank losers above winners?
        iw = [sum(p["impact"] for p in r["top"]) for r in W]
        il = [sum(p["impact"] for p in r["top"]) for r in L]
        if iw and il:
            sample = [(random.choice(il), random.choice(iw)) for _ in range(20000)]
            res["aucImpact"] = round(sum((a > b) + 0.5 * (a == b) for a, b in sample) / len(sample), 3)
        out["rules"][f"{m}|{b}"] = res

# 4. Villager goal by civ: produced over games of 30 min or more, and the peak alive (+ starting villagers).
LONG = 30 * 60
civs = sorted({r["civ"] for r in rows})
for c in civs:
    rs = [r for r in rows if r["civ"] == c and r["duration"] >= LONG]
    hi = [r for r in rs if r["bracket"] in ("diamant", "conquerant")]
    out["villagers"][c] = {
        "all": {"built": summ([r["vBuilt"] for r in rs]), "peakAlive": summ([r["peakAlive"] for r in rs]), "mounted": summ([r["mounted"] for r in rs]), "gilded": summ([r["gilded"] for r in rs]), "reach100": round(sum(r["vBuilt"] >= 100 for r in rs) / len(rs), 3) if rs else None},
        "high": {"built": summ([r["vBuilt"] for r in hi]), "peakAlive": summ([r["peakAlive"] for r in hi]), "reach100": round(sum(r["vBuilt"] >= 100 for r in hi) / len(hi), 3) if hi else None},
        "factsGap": sum(r["vBuiltFacts"] != r["vBuilt"] for r in rows if r["civ"] == c),
    }

# 5. By civ (all modes): v10 and feudal at high rank, play rate and win rate.
for c in civs:
    rs = [r for r in rows if r["civ"] == c]
    hi = [r for r in rs if r["bracket"] in ("diamant", "conquerant")]
    out["civ"][c] = {"n": len(rs), "win": round(sum(r["result"] == "win" for r in rs) / len(rs), 3), "v10hi": summ([METRICS["v10"](r) for r in hi]), "feudalHi": summ([r["feudal"] for r in hi]), "v10all": summ([METRICS["v10"](r) for r in rs])}

json.dump(out, open(f"{D}/reperes.json", "w"), indent=1)

# 6. The site's file: winners' marks by mode and rank (src/games/aoe4/data/rank-marks.json).
SITE_KEYS = ["v10", "v15", "income10", "bank", "vLost20", "apm", "idleMissed"]
site = {"generatedAt": "2026-12-08", "patch": "17.1", "games": out["games"], "modes": {}}
for m in MODES:
    site["modes"][m] = {}
    for b in BR:
        W = [r for r in rows if r["mode"] == m and r["bracket"] == b and r["result"] == "win"]
        marks = {}
        for k in SITE_KEYS:
            xs = [x for x in (METRICS[k](r) for r in W) if x is not None]
            if xs:
                marks[k] = {"n": len(xs), "p25": round(q(xs, .25)), "med": round(q(xs, .5)), "p75": round(q(xs, .75))}
        site["modes"][m][b] = {"games": len({r["gameId"] for r in rows if r["mode"] == m and r["bracket"] == b}), "winners": marks}
json.dump(site, open(f"{D}/rank-marks.json", "w"), separators=(",", ":"))
print(json.dumps({"players": out["players"], "games": out["games"]}))
