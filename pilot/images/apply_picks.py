#!/usr/bin/env python3
"""Apply reviewed scene picks (picks.json) to the Commons candidate list.

Inputs : pilot/images/picks.json, pilot/images/output/candidates.json (from the workflow run),
         pilot/asr/output/review/storyboard_timing.json (final 329.99 s timings)
Outputs: pilot/images/sources.csv (one row per scene-image pair, plus rejected/pending rows)
         pilot/asr/output/review/STORYBOARD_ruwaq-ep1_timing.md (image columns filled)

Nothing is downloaded here and no image file is written into Git.
"""
import csv
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
PICKS = os.path.join(HERE, "picks.json")
CANDS = os.path.join(HERE, "output", "candidates.json")
SCENES = os.path.join(ROOT, "pilot", "asr", "output", "review", "storyboard_timing.json")
SHEET_CSV = os.path.join(HERE, "sources.csv")
MD = os.path.join(ROOT, "pilot", "asr", "output", "review", "STORYBOARD_ruwaq-ep1_timing.md")

TITLES = {
    "ch1": "ch1 · خمس أيام بدل أربعين",
    "ch2": "ch2 · حديد في الرمل",
    "ch3": "ch3 · ليه ما وصلش؟",
    "ch4": "ch4 · ديناميت وحصار",
    "ch5": "ch5 · خط اتقطّع",
}


def ts(sec):
    m, s = divmod(sec, 60)
    return f"{int(m):02d}:{s:06.3f}"


def cell_text(text):
    return (text or "—").replace("|", "/").replace("\n", " ")


def main():
    data = json.load(open(PICKS, encoding="utf-8"))
    picks = data["picks"]
    cands = {c["file"]: c for c in json.load(open(CANDS, encoding="utf-8"))}
    scenes = json.load(open(SCENES, encoding="utf-8"))
    assert len(scenes) == 47, f"expected 47 scenes, got {len(scenes)}"

    rows, md_cells = [], {}
    for sc_key, items in picks.items():
        sc = int(sc_key)
        cell = md_cells.setdefault(sc, {"img": [], "link": [], "lic": [], "note": []})
        for it in items:
            label = it.get("label", "")
            note = it.get("note", "")
            if "visual" in it:
                kind = {"map": "خريطة متحركة", "card": "كارت نصي", "timeline": "خط زمني",
                        "counter": "عداد", "drawing": "رسم تخيلي"}[it["visual"]]
                cell["img"].append(f"{kind}" + (f" [{label}]" if label and label != kind else ""))
                cell["link"].append("—")
                cell["lic"].append("— (رسم أو عنصر داخلي)" if it["visual"] == "drawing" else "— (عنصر داخلي)")
                cell["note"].append(note)
                rows.append({"scene": sc, "id": "", "filename": "", "link": "", "licence": "",
                             "photographer": "", "label": label, "small": "", "note": note,
                             "status": kind})
                continue
            f = it["file"]
            c = cands.get(f)
            if c is None:
                raise SystemExit(f"scene {sc}: {f} not in candidates.json (not downloaded)")
            attribution = c.get("attribution") or ""
            if not attribution:
                raise SystemExit(f"scene {sc}: no attribution for {f}")
            short = f.replace("File:", "")[:38]
            small = c.get("small", "")
            tag = f" [{label}]" if label else ""
            sm = " [صغيرة]" if small else ""
            cell["img"].append(f"#{c['id']} {short}{tag}{sm}")
            cell["link"].append(c["link"])
            cell["lic"].append(f"{c['licence']} · {c['photographer']}")
            cell["note"].append(note)
            rows.append({"scene": sc, "id": c["id"], "filename": f, "link": c["link"],
                         "licence": c["licence"], "photographer": c["photographer"],
                         "label": label, "small": small, "note": note,
                         "status": "مرشحة - تنتظر مراجعتك (" + attribution + ")"})

    with open(SHEET_CSV, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=["scene", "id", "filename", "link", "licence", "photographer",
                                          "label", "small", "note", "status"])
        w.writeheader()
        for r in sorted(rows, key=lambda r: (int(r["scene"]), r["id"])):
            w.writerow(r)

    lines = [
        "# Riwaq EP1 · قطر ما وصلش مكة · ستوري بورد (توقيت حقيقي من الصوت)",
        "",
        "النص: السكربت المعتمد (القسم [3]). التوقيت: من الصوت الكامل `ruwaq-full-narration_v1_chapter-pauses.wav` (329.99 ث).",
        "الصور: من Wikimedia Commons عبر GitHub Actions (`commons-images`). قواعد الرخصة: Public Domain (مع سبب الصفحة) أو CC BY / CC BY-SA بنسبة المصور. الصور الأصلية مش في Git. الـsheets المراجعة في `pilot/images/review/`.",
        "الوسوم: «صورة حديثة» = صورة من زمن حالي. «مقترح» = اقتراح. «مصور غير معروف» = PD بدون مصور مُسمّى. «صغيرة» = أقل من 1080 بكسل. «خريطة متحركة» و«كارت نصي» مش صور، ومش بيتعلّموا «تخيلي».",
        "",
    ]
    chapter = None
    for s in scenes:
        if s["chapter"] != chapter:
            chapter = s["chapter"]
            lines += ["", f"## {TITLES.get(chapter, chapter)}", "",
                      "| # | التوقيت | المدة | الجملة | الصورة | الرابط | الترخيص | ملاحظة |",
                      "|---|---|---|---|---|---|---|---|"]
        timing = f"{ts(s['start'])} → {ts(s['end'])}"
        text = cell_text(s["text"])
        m = md_cells.get(s["scene"], {"img": [], "link": [], "lic": [], "note": []})
        img = "<br>".join(m["img"]) or "—"
        link = "<br>".join(m["link"]) or "—"
        lic = "<br>".join(m["lic"]) or "—"
        note = cell_text(" / ".join(m["note"]))
        lines.append(f"| {s['scene']} | {timing} | {s['duration']:.2f} | {text} | {cell_text(img)} | {cell_text(link)} | {cell_text(lic)} | {note} |")
    lines += ["", f"عدد المشاهد: {len(scenes)}. آخر توقيت: {ts(scenes[-1]['end'])}."]
    with open(MD, "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")
    print("wrote", SHEET_CSV, len(rows), "rows; wrote", MD)


if __name__ == "__main__":
    main()
