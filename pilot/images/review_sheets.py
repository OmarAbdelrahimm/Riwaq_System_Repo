#!/usr/bin/env python3
"""Review sheets for the CHOSEN Commons images only (thumbnails, not originals).

Reads pilot/images/picks.json (scene -> picked file titles) and the run's candidates.json.
Writes pilot/images/review/review_sheet_NN.jpg (15 cells per page) and review/captions.md.
Originals stay in pilot/images/output/downloads/ (git-ignored) and are never committed.
Each cell: scene numbers, candidate id, photographer, licence, status.
"""
import json
import os
import re

from PIL import Image, ImageDraw, ImageFont, features

HERE = os.path.dirname(os.path.abspath(__file__))
PICKS = os.path.join(HERE, "picks.json")
CANDS = os.path.join(HERE, "output", "candidates.json")
DL = os.path.join(HERE, "output", "downloads")
OUT = os.path.join(HERE, "review")
PER_PAGE, COLS = 15, 5
CELL_W, IMG_H, TXT_H = 300, 190, 92


def font(size):
    for path in ("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
                 "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"):
        if os.path.exists(path):
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()


def draw_text(draw, xy, text, fnt, fill, rtl=False):
    """Arabic needs shaping (raqm). Without raqm, Arabic is still drawn but unshaped."""
    if rtl and features.check("raqm"):
        draw.text(xy, text, font=fnt, fill=fill, direction="rtl", language="ar")
    else:
        draw.text(xy, text, font=fnt, fill=fill)


def main():
    os.makedirs(OUT, exist_ok=True)
    picks = json.load(open(PICKS, encoding="utf-8"))["picks"]
    cands = {c["file"]: c for c in json.load(open(CANDS, encoding="utf-8"))}

    scenes_of, labels_of = {}, {}
    for sc, items in picks.items():
        for it in items:
            f = it.get("file")
            if not f:
                continue
            scenes_of.setdefault(f, []).append(int(sc))
            if it.get("label"):
                labels_of.setdefault(f, set()).add(it["label"])
    files = sorted(scenes_of, key=lambda f: min(scenes_of[f]))
    print("chosen files:", len(files), "raqm:", features.check("raqm"))

    f_small, f_mid = font(15), font(14)
    captions = ["# Review captions (chosen images only)", ""]
    cells = []
    for f in files:
        c = cands.get(f)
        sc = ",".join(str(s) for s in sorted(set(scenes_of[f])))
        status = []
        if c is None:
            status.append("NOT DOWNLOADED")
        else:
            if c.get("small"):
                status.append("SMALL")
            if c.get("modern_flag"):
                status.append(c["modern_flag"])
        for lab in sorted(labels_of.get(f, [])):
            status.append(lab)
        cells.append({"file": f, "scenes": sc, "id": (c or {}).get("id", "-"),
                      "photo": (c or {}).get("photographer", "?"),
                      "licence": (c or {}).get("licence", "?"),
                      "attribution": (c or {}).get("attribution", ""),
                      "path": os.path.join(DL, c["download_file"]) if c and c.get("download_file") else "",
                      "status": " | ".join(status)})
        captions.append(f"- S{sc} · #{(c or {}).get('id', '-')} · {f} · {(c or {}).get('photographer', '?')} · "
                        f"{(c or {}).get('licence', '?')} · {(c or {}).get('attribution', '')} · {' | '.join(status)}")

    pages = []
    for p in range(0, len(cells), PER_PAGE):
        group = cells[p:p + PER_PAGE]
        rows = (len(group) + COLS - 1) // COLS
        H = rows * (IMG_H + TXT_H)
        sheet = Image.new("RGB", (COLS * CELL_W, H), (24, 32, 60))
        d = ImageDraw.Draw(sheet)
        for k, it in enumerate(group):
            x = (k % COLS) * CELL_W
            y = (k // COLS) * (IMG_H + TXT_H)
            if it["path"] and os.path.exists(it["path"]):
                try:
                    im = Image.open(it["path"]).convert("RGB")
                    im.thumbnail((CELL_W - 12, IMG_H - 12))
                    sheet.paste(im, (x + (CELL_W - im.width) // 2, y + (IMG_H - im.height) // 2))
                except Exception as e:
                    d.text((x + 6, y + 6), f"load error {type(e).__name__}", font=f_small, fill=(255, 120, 120))
            else:
                d.rectangle([x + 6, y + 6, x + CELL_W - 6, y + IMG_H - 6], outline=(255, 120, 120))
                d.text((x + 12, y + 12), "NOT DOWNLOADED", font=f_small, fill=(255, 120, 120))
            ty = y + IMG_H
            d.text((x + 6, ty + 4), f"S{it['scenes']} · #{it['id']}", font=f_small, fill=(224, 168, 46))
            draw_text(d, (x + 6, ty + 26), "Photo: " + it["photo"][:44], f_mid, (255, 255, 255), rtl=True)
            d.text((x + 6, ty + 48), it["licence"][:44], font=f_mid, fill=(255, 255, 255))
            d.text((x + 6, ty + 70), it["status"][:48] or " ", font=f_mid, fill=(200, 210, 230))
        name = f"review_sheet_{p // PER_PAGE + 1:02d}.jpg"
        sheet.save(os.path.join(OUT, name), "JPEG", quality=82)
        pages.append(name)
        print("wrote", name, len(group))
    with open(os.path.join(OUT, "captions.md"), "w", encoding="utf-8") as f:
        f.write("\n".join(captions) + "\n")
    print("pages:", pages)


if __name__ == "__main__":
    main()
