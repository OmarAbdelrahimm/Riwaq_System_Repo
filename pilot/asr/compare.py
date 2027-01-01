"""Align the ASR words with the approved script (the script is the text of record).

Inputs:
  pilot/asr/output/<name>.words.json   from transcribe.py
  pilot/asr/reference/script_section3.txt  approved script (section [3])

Outputs (pilot/asr/output/):
  <name>.compare.md        flagged items with timestamps (read this first)
  <name>.compare.json      full alignment and counts
  <name>.aligned.json      every script word with a start/end time for captions
  <name>.aligned.srt       caption-ready SRT built from the script words

Usage: python pilot/asr/compare.py <words.json> [reference.txt]
"""
import difflib
import json
import os
import re
import sys

LOW_PROB = 0.6
OUT_DIR = "pilot/asr/output"
DIAC = re.compile(r"[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]")
ARABIC_DIGITS = str.maketrans("٠١٢٣٤٥٦٧٨٩", "0123456789")


def norm(tok: str) -> str:
    t = DIAC.sub("", tok).translate(ARABIC_DIGITS)
    t = re.sub("[إأآ]", "ا", t).replace("ى", "ي").replace("ة", "ه").replace("ؤ", "و").replace("ئ", "ي")
    return re.sub(r"[^\u0621-\u064A0-9a-zA-Z]", "", t)


def srt_time(sec: float) -> str:
    ms = int(round(sec * 1000))
    h, ms = divmod(ms, 3600000)
    m, ms = divmod(ms, 60000)
    s, ms = divmod(ms, 1000)
    return f"{h:02}:{m:02}:{s:02},{ms:03}"


def main(words_path, ref_path):
    data = json.load(open(words_path, encoding="utf-8"))
    name = data["file"].rsplit(".", 1)[0]
    words = data["words"]
    duration = data.get("duration") or (words[-1]["end"] if words else 0.0)

    ref_items = [(tok, norm(tok)) for tok in open(ref_path, encoding="utf-8").read().split()]
    ref_items = [(tok, n) for tok, n in ref_items if n]

    asr_items = [(i, norm(w["word"])) for i, w in enumerate(words)]
    asr_items = [(i, n) for i, n in asr_items if n]
    a = [n for _, n in asr_items]

    # Only compare against the part of the script the audio can cover (+ margin).
    K = min(len(ref_items), len(a) + 25)
    r = [n for _, n in ref_items[:K]]

    sm = difflib.SequenceMatcher(None, a, r, autojunk=False)
    ref_time = [None] * K      # (start, end) for each script word
    ref_state = ["missing"] * K  # ok | low_prob | mismatch | missing
    extra = []                 # ASR words that are not in the script

    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        if tag == "equal":
            for k in range(i2 - i1):
                wi = asr_items[i1 + k][0]
                w = words[wi]
                ref_time[j1 + k] = (w["start"], w["end"])
                ref_state[j1 + k] = "low_prob" if w["prob"] < LOW_PROB else "ok"
        elif tag == "replace":
            n = min(i2 - i1, j2 - j1)
            for k in range(n):
                wi = asr_items[i1 + k][0]
                w = words[wi]
                ref_time[j1 + k] = (w["start"], w["end"])
                ref_state[j1 + k] = "mismatch"
            for k in range(n, i2 - i1):
                wi = asr_items[i1 + k][0]
                extra.append(wi)
        elif tag == "delete":
            # SequenceMatcher(a=audio, b=script): these are audio words with no script match
            for k in range(i1, i2):
                extra.append(asr_items[k][0])
        # "insert": script words with no audio match stay "missing" (handled below)

    # Script words after the last matched audio word fall outside the clip: not errors.
    matched = [j for j in range(K) if ref_state[j] in ("ok", "low_prob", "mismatch")]
    last_matched = matched[-1] if matched else -1
    for j in range(last_matched + 1, K):
        if ref_state[j] == "missing":
            ref_state[j] = "after_audio"

    # Interpolate times for missing words between known neighbours.
    j = 0
    while j < K:
        if ref_time[j] is None:
            s = j
            while j < K and ref_time[j] is None:
                j += 1
            prev_end = ref_time[s - 1][1] if s > 0 else 0.0
            next_start = ref_time[j][0] if j < K else duration
            span = max(next_start - prev_end, 0.0)
            count = j - s
            for k in range(count):
                st = prev_end + span * k / count
                en = prev_end + span * (k + 1) / count
                ref_time[s + k] = (round(st, 3), round(en, 3))
        else:
            j += 1

    ref_tokens = [tok for tok, _ in ref_items[:K]]

    def context(idx):
        lo, hi = max(0, idx - 3), min(K, idx + 4)
        return " ".join(ref_tokens[lo:hi])

    flagged = []
    for j in range(K):
        if ref_state[j] not in ("ok", "after_audio"):
            flagged.append({
                "type": {"low_prob": "تفريغ بثقة منخفضة", "mismatch": "كلمة مختلفة في التفريغ",
                         "missing": "كلمة من السكربت مش ملقاها في الصوت"}[ref_state[j]],
                "script_word": ref_tokens[j],
                "asr_time": None if ref_state[j] == "missing" else [round(ref_time[j][0], 3), round(ref_time[j][1], 3)],
                "context": context(j),
            })
    for wi in extra:
        w = words[wi]
        flagged.append({"type": "كلمة في الصوت مش في السكربت", "asr_word": w["word"],
                        "asr_time": [w["start"], w["end"]], "context": ""})

    counts = {
        "script_words_compared": K,
        "audio_words": len(a),
        "ok": ref_state.count("ok"),
        "low_prob": ref_state.count("low_prob"),
        "mismatch": ref_state.count("mismatch"),
        "missing": ref_state.count("missing"),
        "after_audio_script_words": ref_state.count("after_audio"),
        "extra_in_audio": len(extra),
        "audio_duration_s": round(duration, 3),
    }

    os.makedirs(OUT_DIR, exist_ok=True)
    json.dump({"counts": counts, "flagged": flagged}, open(os.path.join(OUT_DIR, f"{name}.compare.json"), "w", encoding="utf-8"),
              ensure_ascii=False, indent=2)

    aligned = []
    for j in range(K):
        st, en = ref_time[j]
        aligned.append({"i": j, "word": ref_tokens[j], "start": round(st, 3), "end": round(en, 3),
                        "source": "asr" if ref_state[j] in ("ok", "low_prob", "mismatch") else "interpolated",
                        "state": ref_state[j]})
    json.dump(aligned, open(os.path.join(OUT_DIR, f"{name}.aligned.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    with open(os.path.join(OUT_DIR, f"{name}.aligned.srt"), "w", encoding="utf-8") as f:
        for n, w in enumerate(aligned, 1):
            f.write(f"{n}\n{srt_time(w['start'])} --> {srt_time(max(w['end'], w['start'] + 0.05))}\n{w['word']}\n\n")

    with open(os.path.join(OUT_DIR, f"{name}.compare.md"), "w", encoding="utf-8") as f:
        f.write(f"# مقارنة التفريغ بالسكربت: {name}\n\n")
        f.write("النص المعتمد هو السكربت. التفريغ بيستخدم للتوقيت بس.\n\n")
        f.write("| البند | العدد |\n|---|---|\n")
        for k, v in counts.items():
            f.write(f"| {k} | {v} |\n")
        f.write("\n## بنود تحتاج مراجعة\n\n")
        if not flagged:
            f.write("ما فيش بنود مشكوك فيها.\n")
        for item in flagged:
            if "asr_word" in item:
                s, e = item["asr_time"]
                f.write(f"- [{srt_time(s)} → {srt_time(e)}] {item['type']}: «{item['asr_word']}»\n")
            else:
                t = item["asr_time"]
                when = f"{srt_time(t[0])} → {srt_time(t[1])}" if t else "توقيت مقدّر"
                f.write(f"- [{when}] {item['type']}: السكربت «{item['script_word']}» | السياق: {item['context']}\n")
    print(json.dumps(counts, ensure_ascii=False))


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit("usage: compare.py <words.json> [reference.txt]")
    main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else "pilot/asr/reference/script_section3.txt")
