# E1 Ghost Army — VO v4.2 MASTER (DRAFT_VO) Manifest

- **Status:** DRAFT_VO, READY_FOR_REVIEW. This is the VO the edit is built on.
- **Voice:** `voice-03`, platform AI voice. It is not the official owner voice.
- **Owner instruction (2026-12-06):** «اعمل بأحسن نسخة بالتسجيلين اللي عندك». So this master combines the two v4.1 takes: the natural 15:11 take and the uniform-tempo 14:21 take.
- **Script:** `episode/E1_GHOST_ARMY/SCRIPT_E1_v4_1_humanized.md`, 1,441 words. The text is unchanged.

## Why a hybrid beats both v4.1 takes

| | v4.1 natural | v4.1 tempo 1.06 (uniform) | **v4.2 adaptive (master)** |
|---|---|---|---|
| Length | 15:11 | 14:21 | **14:33** |
| Pace spread across chapters | 90–109 wpm (uneven) | 95–116 wpm, with the climax rushed | **96–109 wpm**, even |
| Viersen reveal (06b) + ending (07) | natural | sped up | **natural, untouched** |
| Processing | none | WSOLA (python) | ffmpeg `atempo` only, on slow chapters |

**Method:**
- Each chapter's tempo is set so it reaches about 100 wpm, capped at 1.07× and never slower than the original.
  - Chapters that already read fast keep their natural delivery: the reveal (06b, 109 wpm) and the ending (07, 103 wpm).
  - The chapters that dragged (01, 02, 03, 06a at about 90 wpm) are lifted by 7%.
- Three stretch engines were tested on chapter 02:
  - `rubberband` (formant-preserved) cost 2 dB of loudness, raised peaks and shifted the spectral centroid by 3–14%. **Rejected.**
  - `atempo` kept loudness (−19.10 vs −19.09 LUFS), peak, centroid (441 vs 439 Hz) and the HF balance practically identical to the original. **Chosen.**

| Stem | Tempo | Start (s) | End (s) | Dur | WPM |
|---|---|---|---|---|---|
| 00_hook | 1.017 | 0.000 | 78.61 | 78.6 | 100 |
| 01_illusion_army | 1.070 | 79.61 | 166.83 | 87.2 | 96 |
| 02_sight | 1.070 | 167.63 | 284.18 | 116.6 | 96 |
| 03_sound | 1.070 | 284.98 | 366.45 | 81.5 | 97 |
| 04_signal | 1.035 | 367.25 | 481.81 | 114.6 | 100 |
| 05_price | 1.059 | 482.61 | 565.37 | 82.8 | 100 |
| 06a_viersen | 1.070 | 566.17 | 685.54 | 119.4 | 98 |
| 06b_viersen_reveal | 1.000 | 686.54 | 770.64 | 84.1 | 109 |
| 07_legacy | 1.000 | 771.44 | 872.67 | 101.2 | 103 |

The exact offsets are in `../phase1/vo_stems_manifest.json`.

**Gaps:**
- 0.8 s between chapters.
- 1.0 s after the hook, and 1.0 s of silence before the Viersen reveal (brief: 0.5–1 s, then a hit).

## QC

- **Master:**
  - 872.67 s (14:33) · 48 kHz / 24-bit mono · −19.15 LUFS integrated;
  - true peak about −1.47 dBTP (4× oversampled);
  - 0 clipped samples.
- **Per chapter:** −19.05 to −19.28 LUFS, a spread of 0.23 LU.
- **8 ms fades** at every stem edge.
- **The final mix** will be normalized to −14 LUFS ±0.5, TP −1.5.

## Files

| File | Location |
|---|---|
| `E1_VO_v4_2_MASTER_DRAFT_VO_48k.flac` | Drive review folder (master) |
| `E1_VO_v4_2_MASTER_DRAFT_VO_preview.mp3` | Drive review folder |
| `E1_VO_v4_2_<stem>_DRAFT_VO.wav` ×9 | `episode/E1_GHOST_ARMY/vo/` (gitignored). These are cut from the master, so they line up sample-for-sample with the cue sheet |

The v4.1 takes (natural, tempo106) are **superseded**. They stay on Drive for reference only.
