#!/usr/bin/env python3
"""asset_qc.py — pre-flight check of every image in the assets CSV.

Flags: resolution too low for the planned move (needs ≥ 1920 px wide × zoom),
baked-in letterbox bars (common in AI images — they show as black bands under
Ken Burns/parallax), missing licence/source columns, AI without the
«إعادة تصوّر» label, file names with Arabic or spaces (repo policy).

assets CSV columns (template: docs/skills/riwaq-documentary/templates/assets.csv):
  id,file,kind(archive|ai|map|texture|cutout),title,source_url,author,license,
  license_url,onscreen_label,used_in(sentence numbers),max_zoom,notes

Usage: python scripts/asset_qc.py assets.csv ASSET_ROOT [report.md]
"""
import csv
import os
import re
import sys

from PIL import Image

ARABIC = re.compile(r"[\u0600-\u06FF]")


def letterbox(im):
    g = im.convert("L").resize((200, 200))
    px = g.load()

    def row_dark(y):
        return sum(px[x, y] for x in range(200)) / 200 < 8

    top = 0
    while top < 60 and row_dark(top):
        top += 1
    bot = 0
    while bot < 60 and row_dark(199 - bot):
        bot += 1
    return round(top / 2, 1), round(bot / 2, 1)  # percent of height


def main():
    csv_path, root = sys.argv[1], sys.argv[2]
    out = sys.argv[3] if len(sys.argv) > 3 else None
    rows = list(csv.DictReader(open(csv_path, encoding="utf-8-sig")))
    lines = ["| id | file | size | issues |", "|---|---|---|---|"]
    bad = 0
    for r in rows:
        issues = []
        f = r.get("file", "")
        if ARABIC.search(f) or " " in f:
            issues.append("file name has Arabic/space")
        is_ai = (r.get("kind") or "").lower() == "ai"
        # archive/stock needs a source URL; AI needs the generator named in `author`
        for col in (("author", "license") if is_ai else ("source_url", "license")):
            if not (r.get(col) or "").strip():
                issues.append(f"missing {col}")
        if (r.get("kind") or "").lower() == "ai" and "إعادة تصو" not in (r.get("onscreen_label") or ""):
            issues.append("AI without «إعادة تصوّر» label")
        p = os.path.join(root, f)
        size = "-"
        if os.path.exists(p) and p.lower().endswith((".jpg", ".jpeg", ".png", ".webp", ".tif", ".tiff")):
            im = Image.open(p)
            size = f"{im.width}×{im.height}"
            z = float(r.get("max_zoom") or 1.06)
            need = 1920 * min(z, 2.5)
            # cover-fit uses the limiting axis (portrait images are limited by height)
            eff = min(im.width / 1920, im.height / 1080) * 1920
            if eff < need * 0.75:
                issues.append(f"FAIL low-res for zoom {z}: {int(eff)} px effective, need ≈{int(need)}")
            elif eff < need:
                issues.append(f"WARN soft upscale {need / eff:.2f}× at zoom {z} (ok for AI/paintings, not for text/maps)")
            t, b = letterbox(im)
            if t >= 3 or b >= 3:
                issues.append(f"baked letterbox {t}%/{b}% — crop before use")
        elif f.strip() in ("", "-", "—"):
            issues.append("no file")
        elif not os.path.exists(p):
            issues.append("file not found")
        bad += bool(issues)
        lines.append(f"| {r.get('id')} | {f} | {size} | {'; '.join(issues) or 'OK'} |")
    text = f"# Asset QC — {len(rows)} assets, {bad} with issues\n\n" + "\n".join(lines) + "\n"
    if out:
        open(out, "w", encoding="utf-8").write(text)
    print(text)


if __name__ == "__main__":
    main()
