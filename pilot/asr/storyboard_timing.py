"""Build the per-scene storyboard timing table from the approved script and the aligned ASR times.

Input : pilot/asr/reference/script_section3.txt (text of record, 651 words)
        pilot/asr/output/review/ruwaq-full-narration.aligned.json (one entry per script word)
        pilot/asr/reference/chapter_map.json (file joins = chapter starts, from the merged narration)
Output: pilot/asr/output/review/storyboard_timing.json  (scenes with real start/end)

A scene = one or more whole sentences (never split mid-sentence). Sentences are merged
until a scene is at least MIN_SCENE seconds long, and never across a chapter boundary.
"""
import json
import os
import re
import sys

MIN_SCENE = 4.0
HERE = os.path.dirname(os.path.abspath(__file__))
REF = os.path.join(HERE, "reference", "script_section3.txt")
ALIGNED = os.path.join(HERE, "output", "review", "ruwaq-full-narration.aligned.json")
CHAPTERS = os.path.join(HERE, "reference", "chapter_map.json")
OUT = os.path.join(HERE, "output", "review", "storyboard_timing.json")


def sentences_with_words(text):
    """Split the text into sentences; return list of (sentence_text, first_word_idx, last_word_idx)."""
    words = text.split()
    out, start = [], 0
    for i, w in enumerate(words):
        if re.search(r"[.!?؟…]+$", w):
            out.append((" ".join(words[start:i + 1]), start, i))
            start = i + 1
    if start < len(words):
        out.append((" ".join(words[start:]), start, len(words) - 1))
    return out


def main():
    text = open(REF, encoding="utf-8").read()
    aligned = json.load(open(ALIGNED, encoding="utf-8"))
    chapters = json.load(open(CHAPTERS, encoding="utf-8"))
    assert len(aligned) == len(text.split()), (len(aligned), len(text.split()))

    def chapter_of(t):
        for c in chapters:
            if c["start"] <= t < c["end"] + 1e-6:
                return c["part"]
        return chapters[-1]["part"]

    sents = []
    for s_text, a, b in sentences_with_words(text):
        st, en = aligned[a]["start"], aligned[b]["end"]
        # chapter by sentence midpoint: ASR word edges can sit a few hundredths of a second
        # before a file join, so the first word alone is not reliable at a boundary
        sents.append({"text": s_text, "w0": a, "w1": b, "start": st, "end": en,
                      "chapter": chapter_of((st + en) / 2)})

    scenes = []
    cur = None
    for s in sents:
        if cur and cur["chapter"] == s["chapter"] and (cur["end"] - cur["start"]) < MIN_SCENE:
            cur["text"] += " " + s["text"]
            cur["end"] = s["end"]
            cur["w1"] = s["w1"]
        else:
            if cur:
                scenes.append(cur)
            cur = dict(s)
    if cur:
        scenes.append(cur)
    # fold very short fragments (< 2 s) into the previous scene of the same chapter
    merged = []
    for sc in scenes:
        if merged and sc["chapter"] == merged[-1]["chapter"] and (sc["end"] - sc["start"]) < 2.0:
            merged[-1]["text"] += " " + sc["text"]
            merged[-1]["end"] = sc["end"]
            merged[-1]["w1"] = sc["w1"]
        else:
            merged.append(sc)
    scenes = merged
    for i, sc in enumerate(scenes, 1):
        sc["scene"] = i
        sc["duration"] = round(sc["end"] - sc["start"], 2)
        sc["start"] = round(sc["start"], 3)
        sc["end"] = round(sc["end"], 3)
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(scenes, f, ensure_ascii=False, indent=1)
    print("scenes", len(scenes), "sentences", len(sents), "end", scenes[-1]["end"])


if __name__ == "__main__":
    main()
