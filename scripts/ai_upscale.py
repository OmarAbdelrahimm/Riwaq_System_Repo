#!/usr/bin/env python3
"""Upscale AI stills to >=2560 px long side (SKILL §5.4: asset_qc needs ≈2035 px effective at zoom 1.06).
Lanczos ×~1.86 + light unsharp mask; keeps aspect; writes in place (JPEG q92) unless --suffix is given.
Usage: python scripts/ai_upscale.py [--long 2560] [--suffix _up] img1.jpg img2.jpg ..."""
import argparse
from PIL import Image, ImageFilter

ap = argparse.ArgumentParser()
ap.add_argument("files", nargs="+")
ap.add_argument("--long", type=int, default=2560)
ap.add_argument("--suffix", default="")
a = ap.parse_args()
for f in a.files:
    im = Image.open(f).convert("RGB")
    if max(im.size) >= a.long:
        print("skip (already large)", f, im.size)
        continue
    k = a.long / max(im.size)
    up = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    up = up.filter(ImageFilter.UnsharpMask(radius=1.6, percent=60, threshold=2))
    out = f if not a.suffix else f.rsplit(".", 1)[0] + a.suffix + ".jpg"
    up.save(out, quality=92, subsampling=0)
    print(f, im.size, "->", up.size)
