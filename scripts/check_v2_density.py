#!/usr/bin/env python3
"""SKILL §4b density check for a v2 beat plan layered on a scene map.
Usage: python scripts/check_v2_density.py <scene_map.json> <v2_beats.json>
Rules: focus move every <=20 s (never the same move adjacent) · card every <=40 s (types rotated) ·
>=8 distinct images per minute on average (floor 6 in any full minute) · no technique >25% · FocusPull <=15%.
Cards include the episode's own card vocabulary: chapter SessionCard (B07), NamePlate (B17), archive folio/title (ARC B04/B05/B08/B09/B14/B15/B16).
Exit 1 on any RED."""
import json, sys, re
from collections import defaultdict

shots = json.load(open(sys.argv[1], encoding="utf-8"))
beats = json.load(open(sys.argv[2], encoding="utf-8"))["beats"]
END = shots[-1]["end"] if "end" in shots[-1] else shots[-1]["start"] + shots[-1]["dur"]
MOVES = {"fp", "loupe", "lift", "sweep"}
KIT_CARDS = {"deal", "arch", "figure", "quote", "compare"}
red = 0

def imgs_of(s):
    b = beats.get(s["shot_id"])
    if b:
        k = b["kind"]
        if k in ("fp", "loupe", "lift", "swap", "arch") or (k == "sweep" and b.get("img")): return [b["img"]]
        if k == "deal": return b["imgs"]
        if k == "compare": return [b["a"]["img"], b["b"]["img"]]
        if k in ("figure", "quote"): return []
    return [a for a in s["assets"].split("+") if re.match(r"^[RAN]\d\d$", a)]

moves, cards = [], []
share = defaultdict(float)
per_min = defaultdict(set)
for s in shots:
    b = beats.get(s["shot_id"])
    k = b["kind"] if b else None
    tech = {"fp": "FOCUS_PULL", "loupe": "LOUPE", "lift": "LIFT", "deal": "CARD", "arch": "CARD", "figure": "CARD", "quote": "CARD", "compare": "CARD"}.get(k, s["technique"])
    share[tech] += s["dur"]
    if k in MOVES:
        moves.append((s["start"], k, s["shot_id"]))
        if k == "fp" and b.get("sweep"): pass
    assets = s["assets"].split("+")
    if k in KIT_CARDS: cards.append((s["start"], k, s["shot_id"]))
    elif "B07" in assets: cards.append((s["start"], "session", s["shot_id"]))
    elif not b and ("B17" in assets or (s["technique"] == "ARC" and any(a in assets for a in ("B04", "B05", "B08", "B09", "B14", "B15", "B16")))):
        cards.append((s["start"], "folio", s["shot_id"]))
    t0 = int(s["start"] // 60)
    for i in imgs_of(s): per_min[t0].add(i)

def gaps(ev, limit, label):
    global red
    prev = 0.0; worst = 0; out = []
    for t, k, sid in ev + [(END - 9, "end", "end")]:  # end screen (last ~9 s) exempt
        g = t - prev
        worst = max(worst, g)
        if g > limit: out.append(f"{prev:6.1f}→{t:6.1f} ({g:4.1f}s) before {sid}")
        prev = t
    print(f"{label}: {len(ev)} events · worst gap {worst:.1f}s (limit {limit}s)")
    for o in out: print("   RED gap", o)
    red += len(out)

gaps(moves, 20, "FOCUS MOVES")
adj = [(moves[i][2], moves[i + 1][2], moves[i][1]) for i in range(len(moves) - 1) if moves[i][1] == moves[i + 1][1]]
for a in adj: print(f"   RED adjacent same move {a[2]}: {a[0]} → {a[1]}")
red += len(adj)
gaps(cards, 40, "CARDS")
cadj = [(cards[i][2], cards[i + 1][2], cards[i][1]) for i in range(len(cards) - 1) if cards[i][1] == cards[i + 1][1] and cards[i][1] in KIT_CARDS]
for a in cadj: print(f"   WARN adjacent same card type {a[2]}: {a[0]} → {a[1]}")
tot = sum(share.values())
print("TECHNIQUE SHARE:", " · ".join(f"{k} {v / tot * 100:.1f}%" for k, v in sorted(share.items(), key=lambda x: -x[1])))
for k, v in share.items():
    lim = 15 if k == "FOCUS_PULL" else 25
    if v / tot * 100 > lim: print(f"   RED {k} {v / tot * 100:.1f}% > {lim}%"); red += 1
last_full = int((END - 9) // 60)
row = []
for m in range(0, int(END // 60) + 1):
    n = len(per_min[m]); row.append(f"{m}:{n}")
    if n < 6 and (m + 1) * 60 <= END - 9: print(f"   RED minute {m}: {n} images (floor 6) {sorted(per_min[m])}"); red += 1
full = [len(per_min[m]) for m in range(0, int((END - 9) // 60))]
avg = sum(full) / max(1, len(full))
print("IMAGES/MIN:", " ".join(row), f"· average over full minutes {avg:.1f} (target ≥8)")
if avg < 8: print("   RED average below 8"); red += 1
print("RESULT:", "PASS" if red == 0 else f"{red} RED")
sys.exit(1 if red else 0)
