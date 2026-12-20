"""E4 review SRT (Arabic, UTF-8, no BOM) from lines_edit_v1.json — script words with Whisper word-start times,
already on the edit clock (+1.7 s title gap). Cues break at punctuation, ≤ 2 lines × ≤ 42 chars, min 1.0 s, gap 0.08 s.
Usage: python make_srt_E4.py <out.srt>"""
import json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__))
D = json.load(open(os.path.join(HERE, "lines_edit_v1.json"), encoding="utf-8"))
FIX = {(11, 0): 82.94}  # Whisper put L11's first word in the pause; speech resumes at 81.24 s raw (+1.7)
MAXL, GAP, MIN = 42, 0.08, 1.0
def s2t(x):
    ms = int(round(x * 1000)); h, ms = divmod(ms, 3600000); m, ms = divmod(ms, 60000); s, ms = divmod(ms, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"
cues = []
P = re.compile(r"[.،:؟…!»]$")
def balanced(seg):
    """split a word list into pieces of ≤ 2*MAXL chars, as evenly as possible"""
    txt = " ".join(w for w, _ in seg)
    if len(txt) <= 2 * MAXL: return [seg]
    k = -(-len(txt) // (2 * MAXL)); target = len(txt) / k; out, cur = [], []
    for w in seg:
        cur.append(w)
        if len(" ".join(x for x, _ in cur)) >= target and len(out) < k - 1: out.append(cur); cur = []
    if cur: out.append(cur)
    return out
for l in D["lines"]:
    words = [(w, FIX.get((l["n"], i), t)) for i, (w, t) in enumerate(l["w"])]
    segs, cur = [], []
    for w in words:
        cur.append(w)
        if P.search(w[0]): segs.append(cur); cur = []
    if cur: segs.append(cur)
    merged = []
    for sg in segs:
        if merged and len(" ".join(x for x, _ in merged[-1] + sg)) <= MAXL + 6: merged[-1] = merged[-1] + sg
        else: merged.append(sg)
    for sg in merged:
        for piece in balanced(sg):
            cues.append([piece[0][1], None, " ".join(x for x, _ in piece), l["n"]])
    cues[-1][1] = l["e"]
for i, c in enumerate(cues):
    nxt = cues[i + 1][0] if i + 1 < len(cues) else D["vo_end"] + 1.0
    if c[1] is None or c[1] > nxt - GAP: c[1] = nxt - GAP
    c[1] = max(c[1], min(c[0] + MIN, nxt - GAP))
    if c[1] - c[0] > 7.0: c[1] = c[0] + 7.0
def wrap(t):
    if len(t) <= MAXL: return t
    ws = t.split(); best = None
    for k in range(1, len(ws)):
        a, b = " ".join(ws[:k]), " ".join(ws[k:]); sc = max(len(a), len(b)) - (6 if re.search(r"[،:]$", ws[k - 1]) else 0)
        if best is None or sc < best[0]: best = (sc, a, b)
    return best[1] + "\n" + best[2]
out = "\n".join(f"{i+1}\n{s2t(a)} --> {s2t(b)}\n{wrap(t)}\n" for i, (a, b, t, n) in enumerate(cues))
open(sys.argv[1], "w", encoding="utf-8").write(out)
print(len(cues), "cues")
