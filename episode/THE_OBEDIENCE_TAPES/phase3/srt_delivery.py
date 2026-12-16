#!/usr/bin/env python3
"""Delivery SRT from the raw aligned SRT (phase1/subtitles_ar.srt): cards shorter than MIN_S are extended toward MIN_S,
never past the next card's start − GAP_S (no overlaps). UTF-8, no BOM, CRLF-free.
v4.1 (2026-12-16): re-written into the repo (the v4 version lived in /tmp and was lost).
Usage: srt_delivery.py <in.srt> <out.srt> [<copy.srt> ...]"""
import re, sys
MIN_S, GAP_S = 1.0, 0.08
def t2s(t):
    h, m, s = t.replace(",", ".").split(":"); return int(h) * 3600 + int(m) * 60 + float(s)
def s2t(x):
    ms = int(round(x * 1000)); h, ms = divmod(ms, 3600000); m, ms = divmod(ms, 60000); s, ms = divmod(ms, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"
blocks = [b for b in re.split(r"\n\s*\n", open(sys.argv[1], encoding="utf-8-sig").read().strip()) if b.strip()]
cards = []
for b in blocks:
    ls = b.strip().splitlines()
    a, z = [t2s(x.strip()) for x in ls[1].split("-->")]
    cards.append([a, z, ls[2:]])
# v4.1: only the cards of the re-voiced lines (L52, L55, L74) — whole clauses per card, line breaks on the comma.
MERGE_WITH_NEXT = {"بينما كان المتعلم…", "هذا…"}
REWRAP = {"وفي بعض الجلسات، قرأ المعلم السؤال التالي.": ["وفي بعض الجلسات،", "قرأ المعلم السؤال التالي."],
          "في كل دورة بعد الصمت، كان ما لا يقل عن ستين بالمئة ممن أكملوا…": ["في كل دورة بعد الصمت،", "كان ما لا يقل عن ستين بالمئة ممن أكملوا…"],
          "استمر بعض المشاركين، في الضغط على المفتاح…": ["استمر بعض المشاركين،", "في الضغط على المفتاح…"]}
merged, i = [], 0
while i < len(cards):
    c = cards[i]
    if " ".join(c[2]) in MERGE_WITH_NEXT and i + 1 < len(cards):
        n = cards[i + 1]; merged.append([c[0], n[1], [" ".join(c[2] + n[2])]]); i += 2; continue
    merged.append(c); i += 1
cards = merged
for c in cards:
    c[2] = REWRAP.get(" ".join(c[2]), c[2])
ext, short = 0, []
for i, c in enumerate(cards):
    if c[1] - c[0] < MIN_S:
        lim = cards[i + 1][0] - GAP_S if i + 1 < len(cards) else c[0] + MIN_S
        new = min(c[0] + MIN_S, max(c[1], lim))
        if new > c[1] + 1e-6:
            c[1] = new; ext += 1
        if c[1] - c[0] < MIN_S - 1e-6:
            short.append((i + 1, " ".join(c[2]), round(c[1] - c[0], 2)))
for i in range(len(cards) - 1):
    assert cards[i][1] <= cards[i + 1][0] + 1e-6, f"overlap at card {i + 1}"
out = "\n\n".join(f"{i + 1}\n{s2t(a)} --> {s2t(z)}\n" + "\n".join(t) for i, (a, z, t) in enumerate(cards)) + "\n"
for p in sys.argv[2:]:
    open(p, "w", encoding="utf-8", newline="\n").write(out)
print(f"{len(cards)} cards, {ext} extended to ≥ {MIN_S} s where possible; still < {MIN_S} s (next line follows at once): {short}")
