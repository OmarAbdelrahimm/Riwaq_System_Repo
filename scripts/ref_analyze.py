#!/usr/bin/env python3
"""ref_analyze.py — study a reference clip (Pinterest/YouTube download the owner
provided) WITHOUT copying it: contact sheet + cut list + shot-length stats +
motion-energy curve. Output feeds the Phase-0 research report.

Usage:
  FFMPEG=/tmp/ffmpeg python scripts/ref_analyze.py clip.mp4 OUT_PREFIX [--frames 12] [--threshold 10]
  -> OUT_PREFIX_sheet.png, OUT_PREFIX.json
Needs Pillow for the contact sheet.
"""
import argparse
import json
import os
import subprocess
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(__file__))
from doclib import FF, duration, scene_cuts  # noqa: E402


def contact_sheet(src, out, n, cols=4, w=420):
    from PIL import Image, ImageDraw

    d = duration(src)
    ims = []
    for k in range(n):
        t = d * (k + 0.5) / n
        p = f"/tmp/_ref_f{k}.png"
        subprocess.run([FF, "-loglevel", "error", "-y", "-ss", str(t), "-i", src, "-frames:v", "1", "-vf", f"scale={w}:-2", p])
        im = Image.open(p).convert("RGB")
        ImageDraw.Draw(im).text((6, 6), f"{t:.1f}s", fill=(255, 0, 0))
        ims.append(im)
    iw, ih = ims[0].size
    rows = (n + cols - 1) // cols
    S = Image.new("RGB", (iw * cols, ih * rows))
    for i, im in enumerate(ims):
        S.paste(im, ((i % cols) * iw, (i // cols) * ih))
    S.save(out)


def motion_curve(src, fps=4):
    p = subprocess.run([FF, "-v", "error", "-i", src, "-vf", f"fps={fps},scale=96:54,format=gray", "-f", "rawvideo", "-"], capture_output=True)
    a = np.frombuffer(p.stdout, dtype=np.uint8).reshape(-1, 54, 96).astype(np.float32)
    if len(a) < 2:
        return []
    return [round(float(x), 2) for x in np.abs(a[1:] - a[:-1]).mean(axis=(1, 2))]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("clip")
    ap.add_argument("out")
    ap.add_argument("--frames", type=int, default=12)
    ap.add_argument("--threshold", type=float, default=10.0)
    a = ap.parse_args()
    d = duration(a.clip)
    cuts = scene_cuts(a.clip, a.threshold)
    edges = [0.0] + cuts + [d]
    shots = [round(edges[i + 1] - edges[i], 2) for i in range(len(edges) - 1)]
    mc = motion_curve(a.clip)
    res = {
        "clip": os.path.basename(a.clip), "duration_s": round(d, 2), "cuts": [round(c, 2) for c in cuts],
        "shots": len(shots), "avg_shot_s": round(float(np.mean(shots)), 2), "max_shot_s": max(shots),
        "motion_mean": round(float(np.mean(mc)), 2) if mc else None,
        "static_share": round(float(np.mean([m < 0.3 for m in mc])), 2) if mc else None,
        "motion_curve_4fps": mc,
        "note": "Analysis for inspiration only — do not copy designs, logos, images or fonts.",
    }
    json.dump(res, open(a.out + ".json", "w"), indent=1)
    try:
        contact_sheet(a.clip, a.out + "_sheet.png", a.frames)
    except ImportError:
        print("Pillow missing: contact sheet skipped")
    print(f"{res['clip']}: {d:.1f}s, {len(shots)} shots, avg {res['avg_shot_s']}s, max {res['max_shot_s']}s, static {res['static_share']}")


if __name__ == "__main__":
    main()
