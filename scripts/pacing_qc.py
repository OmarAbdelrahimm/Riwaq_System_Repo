#!/usr/bin/env python3
"""pacing_qc.py — silent-review QC of a rough/final cut (Riwaq documentary spec).

Checks on the RENDER (no human needed):
  1. Visual-change events = hard cuts (scdet) + "soft events" (new element /
     strong camera move: mean frame difference vs 0.5 s earlier above a threshold).
     RED FLAG: any gap > 5.0 s without an event; WARN: > 4.0 s.
  2. Frozen frames: stretches ≥ 1.5 s where consecutive frames are identical-ish
     (motion is required on every shot).
  3. Audio: integrated LUFS −14 ±0.5, true peak ≤ −1.0 dBTP (target −1.5), 48 kHz.
  4. Opening: reports the first 3 s cut count; the "no logo / no title / no greeting
     at frame 0" rule must be ticked by the reviewer (listed in the report).
Checks on the SCENE MAP CSV (optional, --scene-map):
  5. Technique share by duration ≤ 25 % each (column `technique`).
  6. Chapter cards ≤ 2.0 s (rows with technique == chapter_card).
  7. Every row has asset + source; AI rows (source contains "AI") must be
     labelled «إعادة تصوّر» in `onscreen_label`.
  8. Re-hook every 60–90 s: rows with `rehook`=1 — max gap reported.

Usage:
  FFMPEG=/tmp/ffmpeg python scripts/pacing_qc.py video.mp4 report.md [--scene-map scene_map.csv]
"""
import argparse
import csv
import os
import re
import subprocess
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(__file__))
from doclib import FF, scene_cuts, loudness, duration, run  # noqa: E402

W, H, FPS = 160, 90, 10  # analysis proxy


def frames(path):
    p = subprocess.run([FF, "-v", "error", "-i", path, "-vf", f"fps={FPS},scale={W}:{H},format=gray", "-f", "rawvideo", "-"],
                       capture_output=True)
    a = np.frombuffer(p.stdout, dtype=np.uint8)
    return a.reshape(-1, H, W).astype(np.float32)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("video")
    ap.add_argument("report")
    ap.add_argument("--scene-map")
    ap.add_argument("--cut-threshold", type=float, default=8.0)
    ap.add_argument("--soft-threshold", type=float, default=6.0, help="mean abs diff (0-255) vs 0.5 s earlier")
    a = ap.parse_args()

    dur = duration(a.video)
    cuts = scene_cuts(a.video, a.cut_threshold)
    F = frames(a.video)
    lag = FPS // 2
    soft = []
    if len(F) > lag:
        d = np.abs(F[lag:] - F[:-lag]).mean(axis=(1, 2))
        above = d > a.soft_threshold
        last = -99
        for i, flag in enumerate(above):
            t = (i + lag) / FPS
            if flag and t - last > 1.0:
                soft.append(round(t, 2))
                last = t
    events = sorted(set([0.0] + [round(c, 2) for c in cuts] + soft + [round(dur, 2)]))
    gaps = [(events[i], events[i + 1], round(events[i + 1] - events[i], 2)) for i in range(len(events) - 1)]
    red = [g for g in gaps if g[2] > 5.0]
    warn = [g for g in gaps if 4.0 < g[2] <= 5.0]
    # frozen
    frozen = []
    if len(F) > 1:
        fd = np.abs(F[1:] - F[:-1]).mean(axis=(1, 2))
        run_start = None
        for i, v in enumerate(fd):
            if v < 0.15:
                run_start = i if run_start is None else run_start
            else:
                if run_start is not None and (i - run_start) / FPS >= 1.5:
                    frozen.append((round(run_start / FPS, 2), round(i / FPS, 2)))
                run_start = None
        if run_start is not None and (len(fd) - run_start) / FPS >= 1.5:
            frozen.append((round(run_start / FPS, 2), round(len(fd) / FPS, 2)))
    ln = loudness(a.video)
    sr = re.search(r"Audio:.*?(\d+) Hz", run(["-i", a.video]).stderr)
    sr = int(sr.group(1)) if sr else None

    L = [f"# Pacing QC — {os.path.basename(a.video)}", "",
         f"- Duration: {dur:.2f} s · hard cuts: {len(cuts)} · soft events: {len(soft)} · avg interval: {dur / max(1, len(events) - 1):.2f} s",
         f"- Cuts in first 3 s: {sum(1 for c in cuts if c < 3)}",
         f"- **RED (>5 s without visual change): {len(red)}** · WARN (4–5 s): {len(warn)} · frozen ≥1.5 s: {len(frozen)}",
         f"- Audio: I = {ln['I']} LUFS (target −14 ±0.5) → {'PASS' if ln['I'] is not None and abs(ln['I'] + 14) <= 0.5 else 'FAIL'}; "
         f"TP = {ln['TP']} dBTP (≤ −1.0) → {'PASS' if ln['TP'] is not None and ln['TP'] <= -1.0 else 'FAIL'}; "
         f"sample rate {sr} Hz → {'PASS' if sr == 48000 else 'FAIL'}", ""]
    if red:
        L += ["## RED gaps", "| from | to | length |", "|---|---|---|"] + [f"| {x} | {y} | {g} s |" for x, y, g in red] + [""]
    if warn:
        L += ["## WARN gaps", "| from | to | length |", "|---|---|---|"] + [f"| {x} | {y} | {g} s |" for x, y, g in warn] + [""]
    if frozen:
        L += ["## Frozen stretches (no motion)", ""] + [f"- {x}–{y} s" for x, y in frozen] + [""]

    if a.scene_map:
        rows = list(csv.DictReader(open(a.scene_map, encoding="utf-8-sig")))
        share, total = {}, 0.0
        problems, rehooks, cards = [], [], []
        for r in rows:
            try:
                d = float(r.get("end", 0)) - float(r.get("start", 0))
            except ValueError:
                d = 0
            total += d
            tech = (r.get("technique") or "?").strip()
            share[tech] = share.get(tech, 0) + d
            if tech == "chapter_card" and d > 2.0:
                cards.append((r.get("n"), round(d, 2)))
            if not (r.get("asset") and r.get("source")):
                problems.append(f"row {r.get('n')}: missing asset/source")
            if re.search(r"\bAI\b|ذكاء اصطناعي", r.get("source") or "", re.I) and "إعادة تصو" not in (r.get("onscreen_label") or ""):
                problems.append(f"row {r.get('n')}: AI asset without «إعادة تصوّر» label")
            if (r.get("rehook") or "").strip() in ("1", "yes", "true"):
                rehooks.append(float(r.get("start", 0)))
        L += ["## Scene-map checks", "| technique | share | status |", "|---|---|---|"]
        for k, v in sorted(share.items(), key=lambda x: -x[1]):
            pct = 100 * v / max(total, 1e-9)
            ok = pct <= 25 or k in ("chapter_card",)
            L.append(f"| {k} | {pct:.1f} % | {'OK' if ok else 'OVER 25 %'} |")
        rg = [b - a_ for a_, b in zip([0.0] + rehooks, rehooks + [dur])]
        L += ["", f"- Chapter cards > 2 s: {cards or 'none'}",
              f"- Re-hooks: {len(rehooks)} · max gap {max(rg) if rg else dur:.0f} s (target 60–90 s)",
              f"- Row problems: {len(problems)}"] + [f"  - {p}" for p in problems[:40]] + [""]

    L += ["## Reviewer checklist (human)", "",
          "- [ ] Frame 0 is the strongest image; no logo/title/greeting before the first fact",
          "- [ ] First spoken line is the strongest fact",
          "- [ ] Every motion is motivated by the line being spoken (no decorative moves)",
          "- [ ] No sung music under VO; music changes per chapter; outro reprises the opening theme",
          "- [ ] Pre-reveal silences (0.5–1 s) land; one SFX per event",
          "- [ ] Phone check (small speaker + 6-inch screen): VO intelligible, text readable",
          "- [ ] AI images labelled «إعادة تصوّر»; archive images carry source + licence"]
    open(a.report, "w", encoding="utf-8").write("\n".join(L) + "\n")
    print(f"RED={len(red)} WARN={len(warn)} FROZEN={len(frozen)} I={ln['I']} TP={ln['TP']} → {a.report}")


if __name__ == "__main__":
    main()
