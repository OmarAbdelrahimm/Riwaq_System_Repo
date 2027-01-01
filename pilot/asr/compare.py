"""Align ASR words with the approved script (the script is the text of record).

Normalisation before matching (both sides, same rules):
  - Arabic-Indic and Western digits -> Arabic number words (num2words, ar)
  - tashkeel, tatweel, punctuation removed; alef/ya/ta-marbuta unified
  - genitive/accusative tens (أربعين / أربعون) unified; conjunction و joined to number words removed

Inputs:
  --main   words.json of the main model (large-v3)         [timing source]
  --alt    words.json of the cross-check model (medium)    [optional]
  --ref    approved script text                            [text of record]
  --out    output directory
  --name   base name for the outputs

Outputs (in --out):
  <name>.compare.md     full report
  <name>.review.md      ONLY the items that need listening
  <name>.compare.json   counts and all flags
  <name>.aligned.json   every script word with start/end and state
  <name>.captions.srt   caption cues built from script words (for the video)
  <name>.aligned.srt    one SRT cue per script word
"""
import argparse
import difflib
import json
import os
import re

from num2words import num2words

LOW_PROB = 0.5        # matched word with lower probability is flagged
CLOSE_RATIO = 0.7     # mismatch at or above this similarity is a spelling/dialect variant
CAP_MAX_WORDS = 8
CAP_GAP_S = 0.8
PUNCT_END = set("،.؟!؛,?")

DIAC = re.compile(r"[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]")
AR_DIGITS = str.maketrans("٠١٢٣٤٥٦٧٨٩", "0123456789")
GENDER = {"اربعون": "اربعين", "ثلاثون": "ثلاثين", "خمسون": "خمسين", "ستون": "ستين",
          "سبعون": "سبعين", "ثمانون": "ثمانين", "تسعون": "تسعين", "عشرون": "عشرين"}


def base(tok: str) -> str:
    t = DIAC.sub("", tok).translate(AR_DIGITS)
    t = re.sub("[إأآ]", "ا", t).replace("ى", "ي").replace("ة", "ه").replace("ؤ", "و").replace("ئ", "ي")
    return re.sub(r"[^\u0621-\u064A0-9a-zA-Z]", "", t)


def _number_words(n: int):
    return [base(w) for w in num2words(n, lang="ar").replace("،", " ").split() if base(w)]


# Every normalised number word from 0..9999 (and its و-less form), used to undo "و" joining.
NUMSET = set()
for _n in range(0, 10000):
    for _w in _number_words(_n):
        NUMSET.add(_w)
        if _w.startswith("و") and len(_w) > 2:
            NUMSET.add(_w[1:])


def norm_tokens(raw: str):
    parts = re.split(r"(\d+)", raw.translate(AR_DIGITS))
    toks = []
    for p in parts:
        if not p:
            continue
        if p.isdigit():
            toks.extend(_number_words(int(p)))
        else:
            b = base(p)
            if b:
                toks.append(b)
    out = []
    for i, t in enumerate(toks):
        t = GENDER.get(t, t)
        if t.startswith("و") and len(t) > 2 and t[1:] in NUMSET:
            t = t[1:]
        out.append(t)
    # drop a lone "و" that sits between number words
    final = []
    for i, t in enumerate(out):
        if t == "و":
            prev_n = i > 0 and out[i - 1] in NUMSET
            next_n = i + 1 < len(out) and out[i + 1] in NUMSET
            if prev_n or next_n:
                continue
        final.append(t)
    return final


def ts(sec: float) -> str:
    m, s = divmod(sec, 60)
    return f"{int(m):02}:{s:06.3f}"


def srt_time(sec: float) -> str:
    ms = int(round(sec * 1000))
    h, ms = divmod(ms, 3600000)
    m, ms = divmod(ms, 60000)
    s, ms = divmod(ms, 1000)
    return f"{h:02}:{m:02}:{s:02},{ms:03}"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--main", required=True)
    ap.add_argument("--alt")
    ap.add_argument("--ref", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--name", required=True)
    a_ = ap.parse_args()
    os.makedirs(a_.out, exist_ok=True)

    data = json.load(open(a_.main, encoding="utf-8"))
    words = data["words"]
    duration = data.get("duration") or (words[-1]["end"] if words else 0.0)
    disp = open(a_.ref, encoding="utf-8").read().split()   # display tokens of the script

    # units: normalised tokens, each tied to its display token (script) or ASR word (audio)
    ref_units, disp_units = [], [[] for _ in disp]
    for d, raw in enumerate(disp):
        for t in norm_tokens(raw):
            disp_units[d].append(len(ref_units))
            ref_units.append((t, d))
    asr_units = []
    for wi, w in enumerate(words):
        for t in norm_tokens(w["word"]):
            asr_units.append((t, wi))

    a = [t for t, _ in asr_units]
    K = min(len(ref_units), len(a) + 25)
    r = [t for t, _ in ref_units[:K]]
    sm = difflib.SequenceMatcher(None, a, r, autojunk=False)

    N = len(ref_units)
    u_state = ["missing"] * N    # units beyond the compared window stay missing -> after_audio below
    u_time = [None] * N
    u_note = [None] * N          # asr text for matched units
    u_ratio = [None] * N
    extra_wi = set()
    matched_wi = set()

    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        if tag == "equal":
            for k in range(i2 - i1):
                wi = asr_units[i1 + k][1]
                w = words[wi]
                u_time[j1 + k] = (w["start"], w["end"])
                u_state[j1 + k] = "low" if w["prob"] < LOW_PROB else "ok"
                u_note[j1 + k] = w["word"]
                matched_wi.add(wi)
        elif tag == "replace":
            n = min(i2 - i1, j2 - j1)
            for k in range(n):
                wi = asr_units[i1 + k][1]
                w = words[wi]
                ratio = difflib.SequenceMatcher(None, r[j1 + k], a[i1 + k]).ratio()
                u_time[j1 + k] = (w["start"], w["end"])
                u_state[j1 + k] = "mismatch"
                u_note[j1 + k] = w["word"]
                u_ratio[j1 + k] = round(ratio, 2)
                matched_wi.add(wi)
            for k in range(n, i2 - i1):
                extra_wi.add(asr_units[i1 + k][1])
        elif tag == "delete":
            for k in range(i1, i2):
                extra_wi.add(asr_units[k][1])
        # "insert": script units with no audio match stay "missing"
    extra_wi -= matched_wi

    matched_units = [j for j in range(K) if u_state[j] in ("ok", "low", "mismatch")]
    last = matched_units[-1] if matched_units else -1
    for j in range(last + 1, N):
        if u_state[j] == "missing":
            u_state[j] = "after_audio"

    # interpolate times for units with no audio match (between neighbours)
    j = 0
    while j < N:
        if u_time[j] is None:
            s = j
            while j < N and u_time[j] is None:
                j += 1
            prev_end = u_time[s - 1][1] if s > 0 else 0.0
            next_start = u_time[j][0] if j < N else duration
            span = max(next_start - prev_end, 0.0)
            cnt = j - s
            for k in range(cnt):
                u_time[s + k] = (round(prev_end + span * k / cnt, 3), round(prev_end + span * (k + 1) / cnt, 3))
        else:
            j += 1

    # ---- display-level (one entry per script token) ----
    entries = []
    for d, raw in enumerate(disp):
        units = disp_units[d]
        if not units:
            prev_end = entries[-1]["end"] if entries else 0.0
            entries.append({"i": d, "word": raw, "start": prev_end, "end": prev_end, "state": "punct", "source": "punct"})
            continue
        sts = [u_state[u] for u in units]
        if all(s == "after_audio" for s in sts):
            state = "after_audio"
        elif "mismatch" in sts:
            state = "mismatch"
        elif all(s in ("ok", "low") for s in sts):
            state = "low" if "low" in sts else "ok"
        elif all(s == "missing" for s in sts):
            state = "missing"
        else:
            state = "partial"
        start = min(u_time[u][0] for u in units)
        end = max(u_time[u][1] for u in units)
        source = "asr" if any(s in ("ok", "low", "mismatch") for s in sts) else "interpolated"
        entries.append({"i": d, "word": raw, "start": round(start, 3), "end": round(end, 3),
                        "state": state, "source": source})

    # ---- flags ----
    flags = []   # dicts with kind, listen(bool), ...

    def ctx(d):
        return " ".join(disp[max(0, d - 3): d + 4])

    for j in range(K):
        if u_state[j] == "mismatch":
            d = ref_units[j][1]
            close = u_ratio[j] is not None and u_ratio[j] >= CLOSE_RATIO
            flags.append({"kind": "mismatch", "listen": not close, "d": d, "script": ref_units[j][0],
                          "asr": u_note[j], "ratio": u_ratio[j], "time": list(u_time[j]), "context": ctx(d)})
        elif u_state[j] == "low":
            d = ref_units[j][1]
            flags.append({"kind": "low_prob", "listen": True, "d": d, "script": ref_units[j][0],
                          "asr": u_note[j], "time": list(u_time[j]), "context": ctx(d)})
    for e in entries:
        if e["state"] in ("missing", "partial"):
            flags.append({"kind": "missing", "listen": True, "d": e["i"], "script": e["word"],
                          "time": [e["start"], e["end"]], "context": ctx(e["i"])})
    for wi in sorted(extra_wi):
        w = words[wi]
        flags.append({"kind": "extra", "listen": True, "asr": w["word"], "prob": w["prob"],
                      "time": [w["start"], w["end"]]})

    # cross-check with the second model on words that are not a clean script match
    agree_total = 0
    if a_.alt:
        alt = json.load(open(a_.alt, encoding="utf-8"))["words"]
        for wi, w in enumerate(words):
            mid = (w["start"] + w["end"]) / 2
            cands = [x for x in alt if x["start"] - 0.2 <= mid <= x["end"] + 0.2]
            if not cands:
                continue
            x = min(cands, key=lambda c: abs((c["start"] + c["end"]) / 2 - mid))
            na, nb = " ".join(norm_tokens(w["word"])), " ".join(norm_tokens(x["word"]))
            if not na or not nb:
                continue
            agree_total += 1
            ratio = difflib.SequenceMatcher(None, na, nb).ratio()
            if ratio < CLOSE_RATIO and wi not in matched_wi:
                flags.append({"kind": "model_disagree", "listen": True, "main": w["word"], "alt": x["word"],
                              "time": [w["start"], w["end"]]})
            elif ratio < CLOSE_RATIO and wi in matched_wi:
                flags.append({"kind": "model_disagree_matched", "listen": True, "main": w["word"],
                              "alt": x["word"], "time": [w["start"], w["end"]]})

    counts = {
        "script_units_compared": K,
        "script_units_total": N,
        "audio_units": len(a),
        "script_words_total": len(disp),
        "ok": sum(1 for e in entries if e["state"] == "ok"),
        "low_prob": sum(1 for e in entries if e["state"] == "low"),
        "mismatch_words": sum(1 for e in entries if e["state"] == "mismatch"),
        "missing_words": sum(1 for e in entries if e["state"] in ("missing", "partial")),
        "after_audio_words": sum(1 for e in entries if e["state"] == "after_audio"),
        "extra_in_audio": len(extra_wi),
        "audio_duration_s": round(duration, 3),
        "listen_items": sum(1 for f in flags if f.get("listen")),
        "close_variants_not_listed": sum(1 for f in flags if f["kind"] == "mismatch" and not f["listen"]),
    }

    name = a_.name
    json.dump({"counts": counts, "flags": flags}, open(os.path.join(a_.out, f"{name}.compare.json"), "w", encoding="utf-8"),
              ensure_ascii=False, indent=2)
    json.dump(entries, open(os.path.join(a_.out, f"{name}.aligned.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=2)

    # aligned word SRT
    with open(os.path.join(a_.out, f"{name}.aligned.srt"), "w", encoding="utf-8") as f:
        n = 0
        for e in entries:
            if e["state"] == "punct":
                continue
            n += 1
            f.write(f"{n}\n{srt_time(e['start'])} --> {srt_time(max(e['end'], e['start'] + 0.05))}\n{e['word']}\n\n")

    # caption cues from script words
    cues, cur = [], []
    def flush():
        if cur:
            toks = [c for c in cur]
            cues.append((toks[0]["start"], max(toks[-1]["end"], toks[0]["start"] + 0.05), " ".join(t["word"] for t in toks)))
    prev = None
    for e in entries:
        if e["state"] == "punct":
            if cur:
                cur[-1] = dict(cur[-1], word=cur[-1]["word"] + " " + e["word"])
            continue
        if cur and (prev is not None and (cur[-1]["word"][-1:] in PUNCT_END or len(cur) >= CAP_MAX_WORDS
                                          or e["start"] - prev > CAP_GAP_S)):
            flush(); cur = []
        cur.append(e)
        prev = e["end"]
    flush()
    with open(os.path.join(a_.out, f"{name}.captions.srt"), "w", encoding="utf-8") as f:
        for n, (s, en, t) in enumerate(cues, 1):
            f.write(f"{n}\n{srt_time(s)} --> {srt_time(en)}\n{t}\n\n")

    # reports
    def line(f):
        k = f["kind"]
        if k in ("mismatch",):
            return f"- [{ts(f['time'][0])} → {ts(f['time'][1])}] كلمة مختلفة: السكربت «{f['script']}» | التفريغ «{f['asr']}» | السياق: {f['context']}"
        if k == "low_prob":
            return f"- [{ts(f['time'][0])} → {ts(f['time'][1])}] ثقة منخفضة في التفريغ: «{f['script']}» | السياق: {f['context']}"
        if k == "missing":
            return f"- [{ts(f['time'][0])} → {ts(f['time'][1])}] (توقيت مقدّر) مش ملقاها في الصوت: «{f['script']}» | السياق: {f['context']}"
        if k == "extra":
            return f"- [{ts(f['time'][0])} → {ts(f['time'][1])}] زيادة في الصوت مش في السكربت: «{f['asr']}» (ثقة {f['prob']})"
        if k == "model_disagree":
            return f"- [{ts(f['time'][0])} → {ts(f['time'][1])}] الموديلين مختلفين: large-v3 «{f['main']}» | medium «{f['alt']}»"
        if k == "model_disagree_matched":
            return f"- [{ts(f['time'][0])} → {ts(f['time'][1])}] الموديلين مختلفين (الكلمة متطابقة مع السكربت): large-v3 «{f['main']}» | medium «{f['alt']}»"
        return str(f)

    with open(os.path.join(a_.out, f"{name}.compare.md"), "w", encoding="utf-8") as f:
        f.write(f"# مقارنة التفريغ بالسكربت: {name}\n\nالنص المعتمد هو السكربت. التفريغ للتوقيت بس.\n\n")
        f.write("| البند | العدد |\n|---|---|\n")
        for k, v in counts.items():
            f.write(f"| {k} | {v} |\n")
        f.write("\n## كل البنود\n\n")
        for x in flags:
            f.write(line(x) + "\n")
    with open(os.path.join(a_.out, f"{name}.review.md"), "w", encoding="utf-8") as f:
        f.write(f"# بنود تحتاج سماع: {name}\n\n")
        f.write(f"عدد البنود: {counts['listen_items']}. الفروق الكتابية أو اللهجية البسيطة اتشالت من القائمة (عددها {counts['close_variants_not_listed']}).\n\n")
        for x in flags:
            if x.get("listen"):
                f.write(line(x) + "\n")
    print(json.dumps(counts, ensure_ascii=False))


if __name__ == "__main__":
    main()
