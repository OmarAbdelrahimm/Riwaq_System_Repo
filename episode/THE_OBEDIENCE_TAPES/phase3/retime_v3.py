#!/usr/bin/env python3
"""Re-time score_plan_E3.json from the v2 VO clock (825.90 s) to the v3 clock (826.57 s).

Piecewise-linear map built on matching cue starts (old cue sheet → new cue sheet, same cue order);
the end screen keeps its 15 s. One-shot: writes score_plan_E3.json in place and records "clock": "v3".
Usage: python3 retime_v3.py /path/to/old_cue_sheet.json
"""
import bisect
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
EP = os.path.dirname(HERE)
old = json.load(open(sys.argv[1], encoding="utf-8"))
new = json.load(open(os.path.join(EP, "phase1", "cue_sheet.json"), encoding="utf-8"))
assert len(old) == len(new), (len(old), len(new))
OLD_END, NEW_END = 825.9, json.load(open(os.path.join(EP, "phase1", "silence_plan.json")))["vo_end"]
xs = [0.0] + [c["start"] for c in old] + [OLD_END, OLD_END + 15]
ys = [0.0] + [c["start"] for c in new] + [NEW_END, NEW_END + 15]


def m(t):
    i = min(max(1, bisect.bisect_left(xs, t)), len(xs) - 1)
    x0, x1, y0, y1 = xs[i - 1], xs[i], ys[i - 1], ys[i]
    return round(y0 + (t - x0) * (y1 - y0) / (x1 - x0 or 1), 2)


p = os.path.join(HERE, "score_plan_E3.json")
sp = json.load(open(p, encoding="utf-8"))
if sp.get("clock") == "v3":
    sys.exit("already on the v3 clock")
for s in sp["segments"]:
    s["start"], s["end"] = m(s["start"]), m(s["end"])
    if "accents" in s:
        s["accents"] = [m(a) for a in s["accents"]]
sp["segments"][-1]["end"] = round(NEW_END + 15, 2)
sp["clock"] = "v3"
json.dump(sp, open(p, "w", encoding="utf-8"), indent=1, ensure_ascii=False)
for s in sp["segments"]:
    print(s["id"], s["start"], s["end"], s.get("accents", ""))
