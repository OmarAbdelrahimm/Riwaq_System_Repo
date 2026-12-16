#!/usr/bin/env python3
"""Final SRT polish: no block < 1.0 s (merge with neighbour when it fits 2×42 chars, else extend
into the following gap, else borrow from the next block), keep ≤2 lines ≤42 chars, no overlaps.
Usage: python srt_finalize.py IN.srt OUT.srt"""
import sys, textwrap
MIN, MAXL = 1.0, 42
def ts(x):
    h, m, r = x.strip().split(':'); s, ms = r.split(','); return int(h)*3600+int(m)*60+int(s)+int(ms)/1000
def fmt(t):
    ms = int(round(t*1000)); return f"{ms//3600000:02d}:{ms//60000%60:02d}:{ms//1000%60:02d},{ms%1000:03d}"
def wrap(txt):
    words, lines, cur = txt.split(), [], ""
    for w in words:
        if len(cur)+len(w)+(1 if cur else 0) <= MAXL: cur = (cur+" "+w).strip()
        else: lines.append(cur); cur = w
    lines.append(cur); return lines
B = []
for b in open(sys.argv[1], encoding='utf-8').read().strip().split('\n\n'):
    L = b.split('\n'); a, c = L[1].split('-->'); B.append([ts(a), ts(c), " ".join(L[2:])])
changed = True
while changed:
    changed = False
    for i, (a, c, t) in enumerate(B):
        if c-a >= MIN: continue
        for j in ([i+1, i-1] if i+1 < len(B) else [i-1]):
            if 0 <= j < len(B):
                x, y = (B[i], B[j]) if j > i else (B[j], B[i])
                merged = x[2]+" "+y[2]
                if len(wrap(merged)) <= 2 and y[0]-x[1] < 0.6:
                    k = min(i, j); B[k] = [x[0], y[1], merged]; del B[k+1]; changed = True; break
        if changed: break
for i, (a, c, t) in enumerate(B):
    if c-a < MIN:
        nxt = B[i+1][0] if i+1 < len(B) else c+MIN
        B[i][1] = min(a+MIN, nxt-0.04) if nxt-0.04 > c else c
        if B[i][1]-a < MIN and i+1 < len(B):           # borrow from next block
            B[i][1] = a+MIN; B[i+1][0] = max(B[i+1][0], B[i][1]+0.04)
out = [f"{k+1}\n{fmt(a)} --> {fmt(c)}\n" + "\n".join(wrap(t)) for k, (a, c, t) in enumerate(B)]
open(sys.argv[2], 'w', encoding='utf-8').write("\n\n".join(out)+"\n")
d = [c-a for a, c, _ in B]
print(f"{len(B)} blocks · min {min(d):.2f}s · <1s: {sum(x < MIN for x in d)} · max line {max(len(l) for _,_,t in B for l in wrap(t))} · max lines {max(len(wrap(t)) for *_, t in B)}")
