#!/usr/bin/env python3
"""
script_stats.py — G2 word count + duration estimate for Riwaq scripts.

Counts ONLY spoken words: numbered lines ("12. ...") after stripping tags such as
`[FACT · C01]`, `[NARRATIVE]`, the pause marker ⏸, {ON-SCREEN ...} notes and
markdown emphasis. Lines struck out (~~...~~) or tagged [CUT] are ignored.
Sections are the "## " headings. Duration = words / wpm*60 + pauses.

Usage:
  python3 scripts/script_stats.py SCRIPT.md [--wpm 96 --wpm-fast 100] [--out stats.md]
Calibration (E1, voice-03): natural take ≈ 95 wpm; tempo-matched master ≈ 100 wpm.
"""
import argparse
import re
import sys

TAG = re.compile(r"`[^`]*`|\{[^}]*\}|\*\*|__|⏸")
NUM = re.compile(r"^\s*(\d+)\.\s+(.*)$")


def spoken(line: str) -> str:
    return TAG.sub(" ", line).strip()


def words(text: str) -> int:
    return len([w for w in re.split(r"\s+", text) if re.search(r"[\u0600-\u06FFA-Za-z0-9]", w)])


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("script")
    ap.add_argument("--wpm", type=float, default=95.0, help="natural pace")
    ap.add_argument("--wpm-fast", type=float, default=100.0, help="tempo-matched pace")
    ap.add_argument("--pause", type=float, default=0.8, help="seconds per ⏸ marker")
    ap.add_argument("--gap", type=float, default=0.8, help="seconds between sections")
    ap.add_argument("--out")
    a = ap.parse_args()

    sections, cur = [], None
    for raw in open(a.script, encoding="utf-8"):
        if raw.startswith("## "):
            cur = {"name": raw[3:].strip(), "lines": 0, "words": 0, "pauses": 0}
            sections.append(cur)
            continue
        m = NUM.match(raw)
        if not m or cur is None or "~~" in raw or "[CUT" in raw:
            continue
        body = m.group(2)
        cur["lines"] += 1
        cur["pauses"] += body.count("⏸")
        cur["words"] += words(spoken(body))
    sections = [s for s in sections if s["lines"]]
    tw = sum(s["words"] for s in sections)
    tp = sum(s["pauses"] for s in sections) * a.pause + max(0, len(sections) - 1) * a.gap

    def fmt(sec):
        return f"{int(sec // 60)}:{int(round(sec % 60)):02d}"

    out = [f"# Script stats — `{a.script}`", "",
           f"Spoken words only (tags, ⏸, {{ON-SCREEN}} excluded). Pace assumption: {a.wpm:.0f} wpm natural / {a.wpm_fast:.0f} wpm tempo-matched (E1 voice-03 calibration). Pauses {a.pause}s each + {a.gap}s between sections.", "",
           "| Section | Lines | Words | ⏸ | Est. @natural | Est. @fast |", "|---|---|---|---|---|---|"]
    for s in sections:
        n = s["words"] / a.wpm * 60 + s["pauses"] * a.pause
        f = s["words"] / a.wpm_fast * 60 + s["pauses"] * a.pause
        out.append(f"| {s['name']} | {s['lines']} | {s['words']} | {s['pauses']} | {fmt(n)} | {fmt(f)} |")
    out.append(f"| **Total** | **{sum(s['lines'] for s in sections)}** | **{tw}** | **{sum(s['pauses'] for s in sections)}** | **{fmt(tw / a.wpm * 60 + tp)}** | **{fmt(tw / a.wpm_fast * 60 + tp)}** |")
    out.append("")
    out.append("The estimate is checked against the real VO length after recording (G2: confirm with a performance sample, not the header).")
    text = "\n".join(out) + "\n"
    if a.out:
        open(a.out, "w", encoding="utf-8").write(text)
    sys.stdout.write(text)


if __name__ == "__main__":
    main()
