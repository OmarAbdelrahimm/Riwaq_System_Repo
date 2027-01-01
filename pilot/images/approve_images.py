#!/usr/bin/env python3
"""Riwaq EP1: download the approved scene photos, downsize them, write a manifest.

Rules:
- Only titles from picks.json (scene entries with 'file').
- Licence and creator checked by fetch_commons.classify (PD, CC BY, CC BY-SA only).
- Titles listed in EXCLUDE are left out until their licence or creator is verified.
- Originals go to RUNNER_TEMP, outside the repo. Only downsized copies are written to
  pilot/images/approved/ (max width 1920, never upscaled), plus MANIFEST.csv and README.md.
"""
import csv
import hashlib
import io
import json
import os
import re
import sys
import time
import urllib.request

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import fetch_commons as fc  # noqa: E402  (API, retries, licence classifier)

PICKS = os.path.join(HERE, "picks.json")
OUT_DIR = os.path.join(HERE, "approved")
TMP_DL = os.path.join(os.environ.get("RUNNER_TEMP") or "/tmp", "riwaq_originals")
MAX_W = 1920
MAX_BYTES = 1_500_000
JPEG_Q = 88

# Not approved until verified (earlier review flagged these). Reason is shown in README.md.
EXCLUDE = {
    "File:FeisalPartyAtVersaillesCopy.jpg": "PD-EU-no (#039): licence not verified",
    "File:Ömer Fahreddin Paşa.jpg": "creator not verified (#030)",
    "File:Sharif Husayn cropped.JPG": "creator unknown (#012): not verified",
    "File:Medina Railroad Museum - 20220720 - 02 - restored station office.jpg": "Medina, New York (not Hejaz): removed",
}


def slug(title):
    base = title.split(":", 1)[-1].rsplit(".", 1)[0]
    return re.sub(r"[^A-Za-z0-9]+", "_", base).strip("_")[:60]


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    os.makedirs(TMP_DL, exist_ok=True)
    for old in os.listdir(OUT_DIR):
        if old.endswith(".jpg"):
            os.remove(os.path.join(OUT_DIR, old))

    picks = json.load(open(PICKS, encoding="utf-8"))["picks"]
    scenes_of = {}
    for scene, entries in picks.items():
        for e in entries:
            if e.get("file"):
                scenes_of.setdefault(e["file"].replace("_", " "), []).append(int(scene))
    titles = sorted(scenes_of)
    print("photo titles in picks:", len(titles), flush=True)

    infos, missing = fc.imageinfo(titles)
    wikitext = fc.fetch_wikitext(titles)

    rows, rejected = [], []
    for t in titles:
        if t in EXCLUDE:
            rejected.append((t, EXCLUDE[t]))
            continue
        if t not in infos:
            rejected.append((t, "not found on Commons"))
            continue
        page, ii = infos[t]
        meta = ii.get("extmetadata", {})
        reasons, lic, photographer, attribution = fc.classify(ii, meta, wikitext.get(t, ""))
        if reasons:
            rejected.append((t, "; ".join(reasons)))
            continue
        url = ii.get("thumburl") or ii.get("url")
        data = fc._open(urllib.request.Request(url, headers={"User-Agent": fc.UA}), timeout=180)
        time.sleep(1.0)
        im = Image.open(io.BytesIO(data))
        ow, oh = im.size
        im = im.convert("RGB")
        if im.size[0] > MAX_W:
            im = im.resize((MAX_W, round(im.size[1] * MAX_W / im.size[0])), Image.LANCZOS)
        name = f"{slug(t)}.jpg"
        path = os.path.join(OUT_DIR, name)
        im.save(path, "JPEG", quality=JPEG_Q, optimize=True, progressive=True)
        size = os.path.getsize(path)
        if size > MAX_BYTES:
            raise SystemExit(f"{name} is {size} bytes, over the limit")
        sha = hashlib.sha256(open(path, "rb").read()).hexdigest()
        rows.append({
            "file": f"pilot/images/approved/{name}",
            "commons_title": t,
            "scenes": " ".join(str(s) for s in sorted(set(scenes_of[t]))),
            "licence": lic,
            "photographer": photographer,
            "attribution": attribution,
            "source_page": page.get("descriptionurl", "") or f"https://commons.wikimedia.org/wiki/{t.replace(' ', '_')}",
            "original_px": f"{ow}x{oh}",
            "output_px": f"{im.size[0]}x{im.size[1]}",
            "bytes": size,
            "sha256": sha,
        })
        print("ok", name, lic, im.size, flush=True)

    for t, why in rejected:
        print("rejected", t, "|", why, flush=True)

    fields = ["file", "commons_title", "scenes", "licence", "photographer", "attribution",
              "source_page", "original_px", "output_px", "bytes", "sha256"]
    with open(os.path.join(OUT_DIR, "MANIFEST.csv"), "w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=fields)
        w.writeheader()
        w.writerows(rows)

    lines = [
        "# صور معتمدة (مصغّرة) — Riwaq EP1",
        "",
        "- الشروط: رخص PD و CC BY و CC BY-SA فقط، مع مصور مُسمّى لـ CC، وسبب PD موضح في صفحة الملف.",
        "- النسخ هنا مصغّرة: العرض الأقصى 1920 بكسل، من غير تكبير. الأصل محفوظ على Commons.",
        "- الأصول الكاملة مش في المستودع. ملف MANIFEST.csv فيه المصور والرخصة والرابط لكل صورة.",
        "",
        f"## مقبولة ({len(rows)})",
    ]
    for r in rows:
        lines.append(f"- `{os.path.basename(r['file'])}` — المشاهد {r['scenes']} — {r['attribution']} — {r['source_page']}")
    lines += ["", f"## مستبعدة ({len(rejected)})"]
    for t, why in rejected:
        lines.append(f"- {t} — {why}")
    with open(os.path.join(OUT_DIR, "README.md"), "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")

    print(f"accepted {len(rows)}, rejected {len(rejected)}", flush=True)


if __name__ == "__main__":
    main()
