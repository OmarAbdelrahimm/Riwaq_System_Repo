#!/usr/bin/env python3
"""cue_align.py — build the Cue Sheet (sentence | start | end | text) from the
final VO + the final script, WITHOUT a speech-recognition model.

Method (works offline, Arabic-safe):
 1. Split the script into sentences (. ! ? ؟ … ; and line breaks; headings
    starting with '#' and lines in [brackets] are ignored as non-spoken).
 2. silencedetect on the VO → candidate pauses (midpoints + lengths).
 3. Expected speech duration of each sentence = its spoken-length weight ×
    the VO's average rate (silences removed).
 4. Segmental dynamic programming assigns every sentence a span between two
    pauses, minimising log²(actual/expected duration) + a small global-drift
    term, and rewarding long pauses at boundaries. (Validated on the Baghdad VO,
    141 sentences / 9:24: see docs/skills/riwaq-documentary/SKILL.md §Tools.)
 5. Confidence per row: HIGH (duration ratio 0.6–1.6 and both pauses ≥0.35 s),
    MED, LOW → listen to LOW rows and fix by hand.

Outputs in <out_dir>: cue_sheet.csv, cue_sheet.json, subtitles_ar.srt
(SRT lines ≤ 42 chars, ≤ 2 lines, ≤ 6 s per card; long sentences are split
proportionally by characters).

Usage:
  FFMPEG=/tmp/ffmpeg python scripts/cue_align.py VO.wav script.md OUT_DIR [--noise -30] [--min-pause 0.15] [--anchors anchors.csv]

Review loop: listen to the start of every MED/LOW row in the editor; when a row
is wrong, write its true start in anchors.csv (n,start) and re-run — the DP is
re-solved between anchors, which usually fixes the neighbouring rows too.

If the VO has fewer pauses than sentences, rows are split proportionally and
flagged LOW — fix by re-exporting VO with natural sentence pauses, or merge lines.
"""
import argparse
import csv
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(__file__))
from doclib import duration, silences, fmt_ts  # noqa: E402

SPLIT = re.compile(r"(?<=[\.\!\?؟…;؛])\s+|\n+")


def sentences(text):
    out = []
    for line in text.splitlines():
        s = line.strip()
        if not s or s.startswith("#") or (s.startswith("[") and s.endswith("]")):
            continue
        s = re.sub(r"\[[^\]]*\]", "", s)  # inline stage directions
        s = re.sub(r"[*_`>]", "", s).strip()
        for part in SPLIT.split(s):
            part = part.strip(" -—")
            if len(re.sub(r"\W", "", part)) >= 2:
                out.append(part)
    return out


def weight(s):
    # spoken length proxy: letters + small cost per word (pauses between words)
    letters = len(re.sub(r"[\W\d_]", "", s)) + 3 * len(re.findall(r"\d", s))
    return letters + 0.6 * len(s.split())


DUR_W = 12.0    # weight of the per-sentence duration-plausibility term
PAUSE_W = 1.5   # reward per second of pause chosen as a sentence boundary
DRIFT_W = 0.5   # weight of the global drift term (distance to char-proportional estimate)
WINDOW = 45     # max candidate pauses spanned by one sentence


def align(sents, total, sil):
    """Segmental DP: sentence i spans candidate pause k → pause j.
    cost = DUR_W·log²(speech_dur / expected_dur) + DRIFT_W·(Δ/avg)² − PAUSE_W·min(pause,1.2)
    The duration term stops the classic failure (split one long sentence, merge two short ones)."""
    import math
    sil = [(a, b) for a, b in sil if b - a > 0]
    lead = sil[0][1] if sil and sil[0][0] <= 0.05 else 0.0
    tail = sil[-1][0] if sil and sil[-1][1] >= total - 0.05 else total
    inner = [(a, b) for a, b in sil if a > lead and b < tail]
    speech_total = (tail - lead) - sum(b - a for a, b in inner)
    w = [weight(s) for s in sents]
    W = sum(w)
    N = len(sents)
    if N == 1:
        return [(lead, tail, "HIGH")]
    rate = speech_total / W  # seconds of speech per weight unit
    # candidate boundary nodes: 0 = lead, 1..M = pauses, M+1 = tail
    nodes = [(lead, lead, 0.0)] + [(a, b, b - a) for a, b in inner] + [(tail, tail, 0.0)]
    M2 = len(nodes)
    # cumulative speech time at each node (speech before node start)
    sp = [0.0] * M2
    acc, prev_end = 0.0, lead
    for n_i in range(1, M2):
        a, b, _ = nodes[n_i]
        acc += a - prev_end
        sp[n_i] = acc
        prev_end = b
    cumw = [0.0]
    for x in w:
        cumw.append(cumw[-1] + x)
    avg = max(1.0, speech_total / N)
    INF = float("inf")
    if M2 - 2 < N - 1:
        # not enough pauses: proportional split, all LOW
        rows, t = [], lead
        for i in range(N):
            d = (tail - lead) * w[i] / W
            rows.append((t, t + d, "LOW"))
            t += d
        return rows
    dp = [[INF] * M2 for _ in range(N + 1)]
    bp = [[-1] * M2 for _ in range(N + 1)]
    dp[0][0] = 0.0
    for i in range(1, N + 1):
        exp_d = w[i - 1] * rate
        target_sp = cumw[i] * rate
        jlo = i
        jhi = M2 - 1 - (N - i) if i < N else M2 - 1
        for j in range(jlo, jhi + 1):
            if i == N and j != M2 - 1:
                continue
            if i < N and j == M2 - 1:
                continue
            node_cost = DRIFT_W * ((sp[j] - target_sp) / avg) ** 2 - (PAUSE_W * min(nodes[j][2], 1.2) if i < N else 0)
            best, bk = INF, -1
            for k in range(max(i - 1, j - WINDOW), j):
                if dp[i - 1][k] == INF:
                    continue
                d = sp[j] - sp[k]
                if d <= 0.05:
                    continue
                c = dp[i - 1][k] + DUR_W * math.log(d / exp_d) ** 2
                if c < best:
                    best, bk = c, k
            if bk >= 0:
                dp[i][j] = best + node_cost
                bp[i][j] = bk
    # backtrack
    path = [M2 - 1]
    j = M2 - 1
    for i in range(N, 0, -1):
        j = bp[i][j]
        path.append(j)
    path = path[::-1]  # N+1 nodes
    rows = []
    for i in range(N):
        k, j = path[i], path[i + 1]
        s0 = nodes[k][1]  # speech starts at end of pause k
        s1 = nodes[j][0]  # speech ends at start of pause j
        d = sp[j] - sp[k]
        ratio = d / (w[i] * rate)
        pz = nodes[j][2] if i < N - 1 else 1.0
        pz0 = nodes[k][2] if i > 0 else 1.0
        c = "HIGH" if (0.6 < ratio < 1.6 and min(pz, pz0) >= 0.35) else "MED" if (0.45 < ratio < 2.2) else "LOW"
        rows.append((s0, s1, c))
    return rows


def align_with_anchors(sents, total, sil, anchors):
    """anchors: {sentence_number(1-based): start_seconds} confirmed by ear.
    The DP runs independently between anchors, so one fix repairs a whole region."""
    if not anchors:
        return align(sents, total, sil)
    cuts = sorted((n - 1, t) for n, t in anchors.items() if 1 < n <= len(sents))
    bounds = [(0, 0.0)] + cuts + [(len(sents), total)]
    rows = []
    for (i0, t0), (i1, t1) in zip(bounds[:-1], bounds[1:]):
        if i1 <= i0:
            continue
        sub = [(max(a, t0) - t0, min(b, t1) - t0) for a, b in sil if b > t0 and a < t1]
        if i0 > 0:
            sub = [(0.0, 0.0)] + sub  # anchor = speech starts exactly at t0
        part = align(sents[i0:i1], t1 - t0, sub)
        for k, (a, b, c) in enumerate(part):
            if k == 0 and i0 > 0:
                a, c = 0.0, "HIGH"
            rows.append((a + t0, b + t0, c))
    return rows


def wrap_ar(text, maxc=42):
    words, lines, cur = text.split(), [], ""
    for w in words:
        if len(cur) + len(w) + 1 > maxc and cur:
            lines.append(cur)
            cur = w
        else:
            cur = (cur + " " + w).strip()
    if cur:
        lines.append(cur)
    return lines


def srt_cards(rows, sents, max_dur=6.0, maxc=42):
    cards = []
    for (s0, s1, _), text in zip(rows, sents):
        lines = wrap_ar(text, maxc)
        chunks = [lines[k:k + 2] for k in range(0, len(lines), 2)]
        n_by_time = max(1, int((s1 - s0) // max_dur) + (1 if (s1 - s0) % max_dur > 0.5 else 0))
        if len(chunks) < n_by_time and len(lines) >= n_by_time:
            per = max(1, len(lines) // n_by_time)
            chunks = [lines[k:k + per] for k in range(0, len(lines), per)]
        total_chars = sum(len(" ".join(c)) for c in chunks) or 1
        t = s0
        for c in chunks:
            d = (s1 - s0) * len(" ".join(c)) / total_chars
            cards.append((t, t + d, c))
            t += d
    return cards


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("vo")
    ap.add_argument("script")
    ap.add_argument("out")
    ap.add_argument("--noise", type=float, default=-30)
    ap.add_argument("--min-pause", type=float, default=0.15)
    ap.add_argument("--anchors", help="CSV with columns n,start (sentence starts confirmed by ear)")
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    sents = sentences(open(a.script, encoding="utf-8").read())
    total = duration(a.vo)
    sil = silences(a.vo, a.noise, a.min_pause)
    anchors = {}
    if a.anchors:
        with open(a.anchors, encoding="utf-8-sig") as fh:
            for r in csv.DictReader(fh):
                anchors[int(r["n"])] = float(r["start"])
    rows = align_with_anchors(sents, total, sil, anchors)
    data = []
    for i, ((s0, s1, c), txt) in enumerate(zip(rows, sents), 1):
        data.append({"n": i, "start": round(s0, 3), "end": round(s1, 3), "dur": round(s1 - s0, 3), "text": txt, "confidence": c})
    with open(os.path.join(a.out, "cue_sheet.csv"), "w", newline="", encoding="utf-8-sig") as fh:
        wr = csv.DictWriter(fh, fieldnames=list(data[0].keys()))
        wr.writeheader()
        wr.writerows(data)
    json.dump({"vo": os.path.basename(a.vo), "duration_s": round(total, 3), "pauses": len(sil), "rows": data},
              open(os.path.join(a.out, "cue_sheet.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    with open(os.path.join(a.out, "subtitles_ar.srt"), "w", encoding="utf-8") as fh:
        for k, (t0, t1, lines) in enumerate(srt_cards(rows, sents), 1):
            fh.write(f"{k}\n{fmt_ts(t0)} --> {fmt_ts(t1)}\n" + "\n".join(lines) + "\n\n")
    low = [d["n"] for d in data if d["confidence"] == "LOW"]
    print(f"sentences={len(sents)} pauses={len(sil)} duration={total:.1f}s  LOW rows: {low or 'none'}")


if __name__ == "__main__":
    main()
