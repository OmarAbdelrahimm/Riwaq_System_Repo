# E1 Ghost Army — VO v4 (DRAFT_VO) Manifest

> **CANCELLED 2026-12-06:** The owner rejected the voice-02 recording. It was replaced by v4.1 with voice-03; see `E1_VO_v4_1_MANIFEST.md`. The Drive files have been moved to the trash.

- **Status:** DRAFT_VO, READY_FOR_REVIEW. Platform AI voice `voice-02` (Arabic, masculine, narration). This is not the official owner voice and is not for publishing until approved.
- **Script source:** `episode/E1_GHOST_ARMY/SCRIPT_E1_v4_humanized.md`
  - 95 tagged lines. ON-SCREEN lines are not voiced.
  - 1,607 narrated words.
- **Generated:** 2026-12-06. 9 chunks, split at chapter boundaries so the intonation stays consistent within each chapter.
- **Format:**
  - Native output is 44.1 kHz, resampled to **48 kHz / 24-bit** with polyphase resampling.
  - Mono.
- **Gaps added in assembly:**
  - 1.2–1.4 s between chapters, which leaves room for the chapter card and a music change;
  - 0.9 s inside Ch6 before the reveal (lines 76→77).

## Files

| File | Where | Notes |
|---|---|---|
| `E1_VO_FULL_DRAFT_VO_v4_48k.flac` | Drive review folder | Full lossless VO (16:42) |
| `E1_VO_FULL_DRAFT_VO_v4_preview.mp3` | Drive review folder | Listening copy |
| `E1_VO_<NN>_<chapter>_DRAFT_VO.wav` ×9 | `episode/E1_GHOST_ARMY/vo/` (gitignored `*.wav`) | Per-chapter stems for the edit |

## Cue map (full file, seconds)

| # | Stem | Script lines | Start | End | Dur | Words | WPM |
|---|---|---|---|---|---|---|---|
| 00 | hook | 1–8 | 0.00 | 78.60 | 78.6 | 131 | 100 |
| 01 | illusion_army | 9–17 | 80.00 | 189.15 | 109.2 | 160 | 88 |
| 02 | sight | 18–30 | 190.35 | 328.99 | 138.6 | 229 | 99 |
| 03 | sound | 31–40 | 330.19 | 436.48 | 106.3 | 166 | 94 |
| 04 | signal | 41–52 | 437.68 | 554.88 | 117.2 | 191 | 98 |
| 05 | price | 53–63 | 556.08 | 658.61 | 102.5 | 165 | 97 |
| 06a | viersen | 64–76 | 660.01 | 796.41 | 136.4 | 207 | 91 |
| 06b | viersen_reveal | 77–84 | 797.31 | 880.66 | 83.4 | 153 | 110 |
| 07 | legacy | 85–95 | 882.06 | 1002.06 | 120.0 | 205 | 102 |

**Total length:** 1,002.1 s (**16:42**). Average pace is about 97 wpm.

## Technical QC (VO stem only, before the mix)

- **Integrated loudness:** −19.1 LUFS.
  - This is consistent across all 9 chunks (±0.1 LU), so no level jumps between chapters.
  - −19 is a normal level for a dialogue stem. The final mix will be normalized to −14 LUFS ±0.5, TP −1.5 per the brief.
- **Sample peak:** −1.5 dBFS on every chunk.
- **Edge silence:** 0.04–0.18 s per chunk, so no trimming is needed.
- **Verification:** the text sent to the voice was checked against the chunks exported from the script.

## ⚠️ Length vs. brief

The target is 13–14 min, but the VO runs **16:42**. The voice reads more slowly than the 105 wpm estimate. That slower pace suits the documentary mood, but the episode runs long.

**Proposed v4.1 cut: −221 words.** This brings it to about 1,386 words, or roughly 14:15 with gaps. Trimming the inter-chapter gaps to about 0.8 s and closing pauses in the edit should get it to about 14:00.

| Line | Words | Type | Why it is safe to cut |
|---|---|---|---|
| 14 | 11 | NARRATIVE | Repeats the "artists" idea from line 13 |
| 16 | 28 | NARRATIVE | Replace with a 6-word bridge: «لكنّ الوهمَ يجب أن يخدعَ ثلاثةَ خصوم.» |
| 23 | 22 | FACT F51 | Fox quote. Nice to have; move it to an on-screen quote card |
| 29 | 20 | NARRATIVE | The visual (an aerial photo) already says it |
| 35 | 22 | FACT F16,F18 | Fort Drum training. Becomes an on-screen caption |
| 38 | 20 | FACT F17,F18 | Duplicates line 36–37 |
| 53 | 16 | FACT | Chapter preface. Line 54 opens strongly on its own |
| 56 | 11 | FACT | The moral is implied by line 55 |
| 71 | 11 | NARRATIVE | Bridge, with no information |
| 72 | 12 | FACT F32 | Shown by the visual (rows of inflatables) |
| 85 | 33 | FACT F38,F39 | 3133 correction. Moves to a 4 s ON-SCREEN card (accuracy is kept) |
| 93 | 15 | NARRATIVE | Line 94 carries the payoff alone |

Kept on purpose:
- line 78, the F36 hedge, because accuracy guards are never cut;
- line 63, the chapter hook;
- line 43, the logic of the triad;
- line 48, the third channel.

Regenerating v4.1 means re-voicing chunks 01, 02, 03, 05, 06a and 07 with the same `voice-02`. That is 6 calls, and the pacing stays consistent.
