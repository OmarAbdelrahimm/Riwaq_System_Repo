# E1 Ghost Army — VO v4.1 (DRAFT_VO) Manifest

- **Status:** DRAFT_VO, READY_FOR_REVIEW.
  - Voice: platform AI voice **`voice-03`**, the second option from the original audition, chosen by the owner 2026-12-06. It replaces voice-02, which was cancelled.
  - Not the official owner voice. Not for publishing until approved.
- **Script:** `episode/E1_GHOST_ARMY/SCRIPT_E1_v4_1_humanized.md`
  - **1,441 narrated words**, down from 1,607 in v4.
  - Original line numbering is kept. Removed lines are tagged `[CUT v4.1]`; facts moved to the screen are tagged `[ON-SCREEN · v4.1]`.
- **Format:** generated at 44.1 kHz, resampled (polyphase) to **48 kHz / 24-bit mono**. An 8 ms fade is applied at every stem edge, so there are no clicks at joins.

## Lessons from v4 (voice-02) and how v4.1 handles them

| v4 problem | What changed in v4.1 |
|---|---|
| Runtime 16:42, far above the 13–14 min target | Cut about 220 words; facts moved to on-screen cards (Fox quote F51, Fort Drum F16, the 3133 correction F38/F39). Result: **15:11 natural**, **14:21 at tempo 1.06** |
| Long gaps between chapters (1.2–1.4 s) slowed the pace | Gaps are now **0.8 s**. The two story beats get **1.0 s**: hook→Ch1, and the 06a→06b silence before the reveal, as the brief asks |
| Bridges broke when lines were removed («الدرس الأقسى», «التسجيلات», «الوحدتان معًا», «اليوم؟») | Each was rewritten so the logic holds: lines 36, 57, 89, 94 |
| Rejected voice | voice-03 |
| Drive upload hit the rate limit | Uploads are done in small batches |

Kept on purpose:
- every accuracy hedge (F36, F42);
- every chapter hook;
- the one comment CTA;
- both open loops (the German map, and "why you").

## Two versions for your ear

| File | Length | Notes |
|---|---|---|
| `E1_VO_v4_1_FULL_DRAFT_VO_preview.mp3` / `_48k.flac` | **15:11** | Natural voice, no processing. **This is the master.** |
| `E1_VO_v4_1_FULL_DRAFT_VO_tempo106_preview.mp3` | **14:21** | WSOLA time-stretch to 1.06× with pitch kept. Hits the target, but compare it for naturalness |

## Cue map (natural master, seconds)

| # | Stem | Script lines | Start | End | Dur | Words | WPM |
|---|---|---|---|---|---|---|---|
| 00 | hook | 1–8 | 0.00 | 79.95 | 79.9 | 131 | 98 |
| 01 | illusion_army | 9–17 | 80.95 | 174.29 | 93.3 | 140 | 90 |
| 02 | sight | 18–30 | 175.09 | 299.82 | 124.7 | 187 | 90 |
| 03 | sound | 31–40 | 300.62 | 387.81 | 87.2 | 132 | 91 |
| 04 | signal | 41–52 | 388.61 | 507.19 | 118.6 | 191 | 97 |
| 05 | price | 53–63 | 507.99 | 595.65 | 87.7 | 138 | 94 |
| 06a | viersen | 64–76 | 596.45 | 724.17 | 127.7 | 195 | 92 |
| 06b | viersen_reveal | 77–84 | 725.17 | 809.27 | 84.1 | 153 | 109 |
| 07 | legacy | 85–95 | 810.07 | 911.30 | 101.2 | 174 | 103 |

The per-chapter stems are `episode/E1_GHOST_ARMY/vo/E1_VO_v4_1_<stem>_DRAFT_VO.wav`. They are gitignored and taken from the natural master.

## Technical QC (VO stem, before the mix)

- **Loudness:**
  - natural master −19.2 LUFS integrated;
  - per chunk −19.0 to −19.3 LUFS, a spread of 0.3 LU, so there are no level jumps between chapters;
  - the final mix will be normalized to −14 LUFS ±0.5, TP −1.5.
- **Sample peak:** −1.5 dBFS. **Clipping:** 0 samples.
- **Internal pauses:**
  - the longest is 0.84 s;
  - there is no dead air over 1.2 s;
  - there are 10–43 natural pauses over 0.3 s per chunk, which gives the breathing and suspense.
- **Text check:** the text sent to the voice was verified against the chunks exported from the script.
