"""Write the storyboard table (per scene: sentence, timing, thumbnail, link, licence).

Thumbnail / link / licence stay empty until a listed Commons or LOC page is opened and logged.
Usage: python pilot/asr/make_storyboard_md.py
"""
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "output", "review", "storyboard_timing.json")
DST = os.path.join(HERE, "output", "review", "STORYBOARD_ruwaq-ep1_timing.md")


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


def main():
    scenes = json.load(open(SRC, encoding="utf-8"))
    lines = [
        "# Riwaq EP1 · قطر ما وصلش مكة · ستوري بورد (توقيت حقيقي من الصوت)",
        "",
        "النص: السكربت المعتمد (القسم [3]). التوقيت: من الصوت الكامل `ruwaq-full-narration_v1_chapter-pauses.wav` (329.99 ث) عن طريق التفريغ بالـ large-v3.",
        "الفرق عن الملف الأصلي: فاصل 0.6 ث بين الفصول 1→2 و2→3 و3→4. الصوت الأصلي ما اتغيرش.",
        "الصور: لم تُختر بعد. الأعمدة (الصورة، الرابط، الترخيص) تبقى فارغة لحد ما تتفتح صفحة Commons أو LOC من القائمة المعتمدة وتتسجل.",
        "",
    ]
    chapter = None
    for s in scenes:
        if s["chapter"] != chapter:
            chapter = s["chapter"]
            lines += ["", f"## {TITLES.get(chapter, chapter)}", "",
                      "| # | التوقيت | المدة | الجملة | الصورة | الرابط | الترخيص |",
                      "|---|---|---|---|---|---|---|"]
        timing = f"{ts(s['start'])} → {ts(s['end'])}"
        text = s["text"].replace("|", "/")
        lines.append(f"| {s['scene']} | {timing} | {s['duration']:.2f} | {text} | — | — | — |")
    lines += ["", f"عدد المشاهد: {len(scenes)}. آخر توقيت: {ts(scenes[-1]['end'])}."]
    with open(DST, "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")
    print("wrote", DST, len(scenes))


if __name__ == "__main__":
    main()
