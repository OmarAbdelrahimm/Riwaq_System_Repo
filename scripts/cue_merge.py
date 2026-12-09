#!/usr/bin/env python3
"""cue_merge.py: merge per-chapter cue_align outputs into one episode Cue Sheet + SRT.

Use this when the VO is produced in chapter stems (one cue_align run per stem is far
more robust than one run over a 14-minute file). It also maps every cue to the
numbered, tagged script line it came from (`N. `[TAG]` text`) so the Scene Map can
inherit FACT/INFERENCE/NARRATIVE tags and Fxx ids.

Usage:
  python scripts/cue_merge.py SCRIPT.md MANIFEST.json OUT_DIR [--strip-harakat-srt]

MANIFEST.json is a list of objects:
  {"stem": "02_sight", "offset": 175.09, "cue_dir": "/tmp/cue/02", "lines": [18, 30]}
(offset = stem start in the master VO, lines = inclusive script-line range).

Outputs: cue_sheet.csv, cue_sheet.json, subtitles_ar.srt
(visual_beats = minimum number of visual changes the Scene Map owes this cue,
 ceil(dur / 4 s), so no shot holds longer than the brief allows.)
"""
import argparse
import math
import csv
import json
import os
import re

LINE = re.compile(r"^(\d+)\. `\[([^\]]+)\]` (.*)$")
HARAKAT = re.compile(r"[\u064B-\u0652\u0670]")
NORM = re.compile(r"[^\w]+", re.UNICODE)


def norm(s):
    return NORM.sub("", HARAKAT.sub("", s))


def fmt(t):
    ms = int(round(t * 1000))
    h, ms = divmod(ms, 3600000)
    m, ms = divmod(ms, 60000)
    s, ms = divmod(ms, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def parse_srt(path):
    blocks = open(path, encoding="utf-8-sig").read().strip().split("\n\n")
    out = []
    for b in blocks:
        ls = b.strip().splitlines()
        if len(ls) < 3:
            continue
        a, z = ls[1].split(" --> ")
        out.append((ts(a), ts(z), ls[2:]))
    return out


def ts(s):
    h, m, rest = s.strip().split(":")
    sec, ms = rest.split(",")
    return int(h) * 3600 + int(m) * 60 + int(sec) + int(ms) / 1000


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("script")
    ap.add_argument("manifest")
    ap.add_argument("out")
    ap.add_argument("--strip-harakat-srt", action="store_true")
    a = ap.parse_args()

    lines = {}
    for l in open(a.script, encoding="utf-8"):
        m = LINE.match(l.strip())
        if m and "ON-SCREEN" not in m[2]:
            lines[int(m[1])] = (m[2], m[3])

    os.makedirs(a.out, exist_ok=True)
    rows, srt = [], []
    n = 0
    for ch in json.load(open(a.manifest, encoding="utf-8")):
        lo, hi = ch["lines"]
        cand = [k for k in sorted(lines) if lo <= k <= hi]
        ptr = 0
        with open(os.path.join(ch["cue_dir"], "cue_sheet.csv"), encoding="utf-8-sig") as f:
            for r in csv.DictReader(f):
                key = norm(r["text"])
                # advance until the current script line contains this sentence
                while ptr < len(cand) and key not in norm(lines[cand[ptr]][1]):
                    ptr += 1
                if ptr >= len(cand):
                    raise SystemExit(f"cannot map cue '{r['text']}' in {ch['stem']}")
                ln = cand[ptr]
                n += 1
                s = float(r["start"]) + ch["offset"]
                e = float(r["end"]) + ch["offset"]
                rows.append({
                    "n": n, "chapter": ch["stem"], "script_line": ln,
                    "tag": lines[ln][0], "start": round(s, 3), "end": round(e, 3),
                    "dur": round(e - s, 3), "visual_beats": max(1, math.ceil((e - s) / 4.0)),
                    "text": r["text"], "confidence": r["confidence"],
                })
        for s, e, txt in parse_srt(os.path.join(ch["cue_dir"], "subtitles_ar.srt")):
            if a.strip_harakat_srt:
                txt = [HARAKAT.sub("", t) for t in txt]
            srt.append((s + ch["offset"], e + ch["offset"], txt))

    with open(os.path.join(a.out, "cue_sheet.csv"), "w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0].keys()))
        w.writeheader()
        w.writerows(rows)
    json.dump(rows, open(os.path.join(a.out, "cue_sheet.json"), "w", encoding="utf-8"),
              ensure_ascii=False, indent=1)
    with open(os.path.join(a.out, "subtitles_ar.srt"), "w", encoding="utf-8") as f:
        for i, (s, e, txt) in enumerate(srt, 1):
            f.write(f"{i}\n{fmt(s)} --> {fmt(e)}\n" + "\n".join(txt) + "\n\n")
    conf = {}
    for r in rows:
        conf[r["confidence"]] = conf.get(r["confidence"], 0) + 1
    print(f"cues={len(rows)} srt_cards={len(srt)} confidence={conf} "
          f"mapped_lines={len({r['script_line'] for r in rows})}/{len(lines)}")


if __name__ == "__main__":
    main()
