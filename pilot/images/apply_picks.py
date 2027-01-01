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


def cell(text):
    return (text or "—").replace("|", "/").replace("\n", " ")


def main():
    picks = json.load(open(PICKS, encoding="utf-8"))
    cands = {c["id"]: c for c in json.load(open(CANDS, encoding="utf-8"))}
    scenes = json.load(open(SCENES, encoding="utf-8"))
    assert len(scenes) == 47, f"expected 47 scenes, got {len(scenes)}"

    rows, md_cells = [], {}
    for sc_key, items in picks["picks"].items():
        sc = int(sc_key)
        parts = []
        for it in items:
            cid = it.get("id")
            label = it.get("label", "")
            note = it.get("note", "")
            if cid is None:
                rows.append({"scene": sc, "id": "", "filename": "", "link": "", "licence": "",
                             "photographer": "", "label": label, "small": "", "note": note,
                             "status": "بدون صورة مرخصة: " + label})
                parts.append(f"{label}: {note}")
                continue
            if cid not in cands:
                raise SystemExit(f"scene {sc}: id {cid} not in candidates.json")
            c = cands[cid]
            if c["licence"] not in ("Public domain",) and not c["licence"].startswith("CC BY"):
                raise SystemExit(f"scene {sc}: licence not allowed: {c['licence']}")
            if not c.get("photographer"):
                raise SystemExit(f"scene {sc}: no photographer on {cid}")
            small = c.get("small", "")
            rows.append({"scene": sc, "id": cid, "filename": c["file"], "link": c["link"],
                         "licence": c["licence"], "photographer": c["photographer"],
                         "label": label, "small": small, "note": note,
                         "status": "مرشحة - تنتظر مراجعتك"})
            short = c["file"].replace("File:", "")[:38]
            tag = f" [{label}]" if label else ""
            sm = " [صغيرة]" if small else ""
            parts.append(f"#{cid} {short}{tag}{sm}: {note}")
            md_cells.setdefault(sc, {"img": [], "link": [], "lic": []})
            md_cells[sc]["img"].append(f"#{cid} {short}{tag}{sm}")
            md_cells[sc]["link"].append(c["link"])
            md_cells[sc]["lic"].append(f"{c['licence']} · {c['photographer']}")
        if sc in md_cells:
            md_cells[sc]["note"] = " / ".join(parts)
        else:
            md_cells[sc] = {"img": [], "link": [], "lic": [], "note": " / ".join(parts)}

    for p in picks["pending_or_rejected"]:
        rows.append({"scene": "", "id": p["id"], "filename": p["file"], "link": cands.get(p["id"], {}).get("link", ""),
                     "licence": cands.get(p["id"], {}).get("licence", ""),
                     "photographer": cands.get(p["id"], {}).get("photographer", ""),
                     "label": "", "small": "", "note": p["reason"], "status": p["status"]})

    with open(SHEET_CSV, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=["scene", "id", "filename", "link", "licence", "photographer",
                                          "label", "small", "note", "status"])
        w.writeheader()
        for r in sorted(rows, key=lambda r: (0 if r["scene"] != "" else 1, int(r["scene"] or 0), r["id"])):
            w.writerow(r)

    lines = [
        "# Riwaq EP1 · قطر ما وصلش مكة · ستوري بورد (توقيت حقيقي من الصوت)",
        "",
        "النص: السكربت المعتمد (القسم [3]). التوقيت: من الصوت الكامل `ruwaq-full-narration_v1_chapter-pauses.wav` (329.99 ث).",
        "الصور: مرشحات من Wikimedia Commons (تشغيل GitHub Actions `commons-images`)، مختارة من الوصف والمصور والرخصة والفترة. الصور نفسها مش في Git. الـcontact sheet في الـartifact `riwaq-ep1-commons-candidates`.",
        "الوسوم: بدون وسم = صورة تاريخية مطابقة لفترة الوصف. «صورة حديثة» = صورة من زمن حالي. «مقترح» = اقتراح. «تخيلي» = لا توجد صورة مرخصة ومطابقة، والبديل كارت أو رسم مكتوب عليه تخيلي. [صغيرة] = أقل من 1080 بكسل في أصغر ضلع.",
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
        text = cell(s["text"])
        m = md_cells.get(s["scene"], {})
        img = "<br>".join(m.get("img", [])) or "تخيلي"
        link = "<br>".join(m.get("link", [])) or "—"
        lic = "<br>".join(m.get("lic", [])) or "—"
        note = cell(m.get("note", ""))
        lines.append(f"| {s['scene']} | {timing} | {s['duration']:.2f} | {text} | {cell(img)} | {cell(link)} | {cell(lic)} | {note} |")
    lines += ["", f"عدد المشاهد: {len(scenes)}. آخر توقيت: {ts(scenes[-1]['end'])}.", "",
              "## صور مستبعدة أو معلّقة (مش في الستوري بورد)", ""]
    for p in picks["pending_or_rejected"]:
        lines.append(f"- #{p['id']} · {p['file']} · **{p['status']}**: {p['reason']}")
    with open(MD, "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")
    print("wrote", SHEET_CSV, len(rows), "rows;", "wrote", MD)


if __name__ == "__main__":
    main()
