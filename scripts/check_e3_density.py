#!/usr/bin/env python3
"""E3 v2 density check on a directive-driven scene map (no separate v2_beats.json).
Usage: python scripts/check_e3_density.py <scene_map.json>
Rules (SKILL §4b): focus move ≤20 s apart · card ≤40 s apart · ≥8 distinct images/min average (floor 6 in any full minute)."""
import json, re, sys
from collections import defaultdict
shots = json.load(open(sys.argv[1], encoding="utf-8"))
kind = lambda s: (re.match(r"\[(\w+)", s["visual"]) or [None, ""])[1]
MOVES = {"fp", "loupe", "lift", "circle", "hand", "annot", "cut"}  # "cut" = cut-in to a named subject (E3 v3: replaces freehand marks as the attention device)
CARDS = {"quote", "figure", "compare", "deal", "prints", "section", "stat", "dots", "steps", "ad", "bars", "pages", "shock", "radial", "deck", "tracks"}  # + episode card vocabulary (cf. E2 folios)
def gaps(ts, end):
    ts = [0.0] + sorted(ts) + [end]; g = max((ts[i + 1] - ts[i], ts[i]) for i in range(len(ts) - 1)); return g
end = shots[-1]["end"]; red = 0
# a steps card in mode=only|check isolates ONE step (dims the rest) — an attention move inside the card (E3 v3)
isolates = lambda s: kind(s) == "steps" and re.search(r"mode=(only|check)", s["visual"]) is not None
mv = [s["start"] for s in shots if kind(s) in MOVES or isolates(s)]; cd = [s["start"] for s in shots if kind(s) in CARDS]
for name, ts, cap in (("focus move", mv, 20), ("card", cd, 40)):
    g, at = gaps(ts, end); ok = g <= cap; red += not ok
    print(f"{'OK ' if ok else 'RED'} {name}: {len(ts)} · max gap {g:.1f} s at {at:.0f} s (cap {cap})")
per = defaultdict(set)
for s in shots:
    ims = [a for a in s["assets"].split("+") if re.match(r"^[RP]\d\d$", a)]
    m = re.search(r"\(([RP]\d\d)\)", s["visual"])  # photo bed under kinetic type
    if m: ims.append(m[1])
    for a in ims: per[int(s["start"] // 60)].add(a)
full = [m for m in range(int(end // 60))]
avg = sum(len(per[m]) for m in full) / len(full); lo = min(full, key=lambda m: len(per[m]))
ok = avg >= 8 and len(per[lo]) >= 6; red += not ok
print(f"{'OK ' if ok else 'RED'} images/min: avg {avg:.1f} · min {len(per[lo])} in minute {lo} · " + " ".join(str(len(per[m])) for m in full))
sys.exit(1 if red else 0)
