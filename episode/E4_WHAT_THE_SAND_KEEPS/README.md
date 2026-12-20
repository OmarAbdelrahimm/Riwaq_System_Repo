# E4 — «ما الذي تحفظه الرمال؟»

- **Status:** Script V2.2 and the voice-03 opening sample approved by the owner. **Full VO v2.2 recorded** (voice-03, raw, 11:15) and delivered for review on Google Drive (private, owner only). No editing, render or publishing (2026-12-20).
  - V1 was **not** approved for recording and is superseded.
  - Nothing recorded, generated, rendered or published. No credits spent.
- **Origin:** the owner asked for a study of a third-party documentary on the same topic. Riwaq takes structural lessons only; none of its footage, voice, music or text is used.

| File | What it is |
|---|---|
| `SCRIPT_E4_v2.md` | **Current script.** One question, four pieces of evidence, a context map, and an ending on what the evidence proves and what it doesn't |
| `SCRIPT_E4_v2_stats.md` | Spoken words per section (1,117), speech time at 95/100 wpm, and pauses listed separately |
| `vo/` | Full VO v2.2: `stems/` (c00 = approved sample, c01–c09 = lines 9–55), `build_vo_E4.py` (concatenation + exact silences only), `E4_VO_FULL_v2.2_TEXT_TIMECODED.md` (verbatim text, timecodes, QC). The full MP3 is gitignored and kept on Drive: `رواق/E4_WHAT_THE_SAND_KEEPS_REVIEW_VO_v2.2/` |
| `vo_sample/` | Opening voice sample (voice-03, lines 1–8, raw) + the exact text sent to TTS and its measurements |
| `V2_CHANGES.md` | What was removed or corrected from V1, and why |
| `FACT_CHECK_v1.csv` | V1 table (C01–C34), kept for history |
| `FACT_CHECK.csv` | V2 claims C01–C19 (no claim pending), V1 corrections/removals, and R01–R09 errors in the reference |
| `sources.md` | S01–S22 with links; marks which sources are used in V2 |
| `REF_ANALYSIS.md` | Analysis of the reference documentary |
| `G0_BRIEF.md` | Episode brief (GO with conditions) |
| `PRODUCTION_PLAN_G4.md` | Production phases: maps, graphics and licensed images only, no generated scenes |
| `SCRIPT_E4_v1.md`, `SCRIPT_E4_v1_stats.md` | V1, **superseded** (history only) |
| `reference_private/` | **Git-ignored.** Internal transcript of the reference. Third-party text: never share publicly |

Reference study rerun: `bash scripts/ref_study.sh <video.mp4> /tmp/study/<name> ar`.
