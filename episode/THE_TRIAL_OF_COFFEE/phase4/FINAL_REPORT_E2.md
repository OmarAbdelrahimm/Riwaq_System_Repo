# E2 «محاكمة القهوة: مكة 1511» — FINAL (READY_FOR_REVIEW, not published)

> **SUPERSEDED (2026-12-08):** the owner approved **E2 v2 (Focus FX v2 + Cards)** as the official cut — see `E2_V2_REPORT.md`.
> The v1 files moved on Dropbox to `/Riwaq/E2_THE_TRIAL_OF_COFFEE/ARCHIVE_v1_SUPERSEDED/` (the link below still opens them). The v1 merge kit is in `merge_kit/`.


**Status:** READY_FOR_REVIEW. Owner approved picture (rough-cut v2) and asked for an original scene-by-scene score at E1 quality (2026-12-08).

## Deliverables v1 (now Dropbox `/Riwaq/E2_THE_TRIAL_OF_COFFEE/ARCHIVE_v1_SUPERSEDED/`)
https://www.dropbox.com/scl/fo/mso8gr26pjv89c5y20czg/AM3JJttwYFPP5HWIfy2QlGg?rlkey=x3qqhh0jvka5pj3dgar44sjvn&dl=0
| File | Spec |
|---|---|
| `E2_FINAL_720p.mp4` | 12:25 · 1280×720 · H.264 760 kb/s · AAC 128k · 83 MB (single file, review/phone) |
| `1080p_parts/E2_FINAL_1080p_part00…08.mp4` | 1920×1080 · H.264 CRF 18 (~6.6 Mb/s) · AAC 320k 48 kHz · 9 parts ≤ 95 MB, cut on keyframes (stream-copy; join losslessly with `ffmpeg -f concat -c copy`) |
| `E2_subtitles_ar.srt` | 199 cards, Arabic |
| ~~`../E2_FINAL_MIX_AUDIO_PREVIEW.mp3`~~ | full mix, 192k. Deleted 2026-12-09 in the Dropbox cleanup; it can be rebuilt from `mix_master_48k.wav` |
Master (local, not in Git): `/tmp/e2/final/E2_FINAL_1080p.mp4` (745.0 s, 646 MB) + stems `/tmp/e2/mix_final/stem_{vo,music,sfx,amb}.wav`.

## QC (`PACING_QC_FINAL_E2.md`)
| Check | Spec | Result |
|---|---|---|
| Visual change gaps > 5 s | 0 | **0** |
| Frozen ≥ 1.5 s | 0 | **0** |
| Technique share | ≤ 25 % | max KB 24.8 % |
| Loudness | −14 ±0.5 LUFS | **−14.5** |
| True peak | ≤ −1 dBTP | **−1.2** (AAC) / −1.5 (WAV master) |
| Sample rate | 48 kHz | 48 kHz |
| Music bed under VO | −24…−31 LUFS | −26.3…−28.7 (30-s windows) |
| Phone check (mono, 300 Hz–8 kHz) | VO clearly on top | VO/background median +14.4 dB; 5th pct +6.5 dB; closing line fixed (+2.3 → +6.6 dB) by splitting the outro cue |
| End screen | music only, no promise | «رِواق» mark + outro theme, −15.2 LUFS |
| On-screen tags / AI labels / stamps | none | none |

## Score (original, logged in `MUSIC_LOG_E2.csv`)
`scripts/score_forge_e2.py` + `phase3/score_plan_E2.json`: 26 scene cues (27 mix cues incl. end-screen lift), one tonic (D) and one leitmotif (maqam Hijaz on D; London's harpsichord plays it in G harmonic minor, the same notes). Instruments synthesised from scratch (no samples): ney, daf (doum/tek/jingles), qanun (3-string courses, tremolo), saz, oud, harpsichord, low/baroque strings. Bayati with a true quarter-flat E for the Sufi nights. Voice band 2–4 kHz cut −35 %; low end shelved (E1 lesson). Hits on the 5 reveals after 0.8 s silences.

## YouTube (owner action at publish time)
- **Altered/synthetic content:** YES (AI-generated reconstructions of historical scenes). Disclose in YouTube settings.
- **Description block:**
  > بعض المشاهد في هذه الحلقة إعادة تصوّر فنية مولَّدة بالذكاء الاصطناعي لأحداث تاريخية، وليست صورًا أرشيفية. الصور الأرشيفية من الملك العام (Wikimedia Commons): Köhler's Medizinal-Pflanzen (1887) · Antoine-Ignace Melling · John Michael Wright (Charles II) · Cristofano dell'Altissimo (Qansuh al-Ghuri, Uffizi) · *The Coffeehous Mob* (Ned Ward, 1710). الموسيقى والمؤثرات أصلية من إنتاج رِواق. المصادر: Ralph Hattox, *Coffee and Coffeehouses* (1985) وغيرها — القائمة الكاملة في sources.md.

## Single-file master (owner request 2026-12-08)
Connectors cap uploads at 100 MB, so the 646 MB master cannot be uploaded as one file. Delivered a **lossless merge kit**
next to the parts (`FINAL/1080p_parts/merge_windows.bat`, `merge_mac.command`, `README_MERGE_AR.txt`; source in `phase4/merge_kit/`).
Method: concat demuxer, video stream-copied; audio stream-copied with `-itsoffset -0.021333` (the concat demuxer drops the first
part's AAC priming edit → +1024-sample delay otherwise). Verified on a 9-part test split made with the exact E2 segment command:
video decode MD5 identical, audio decode bit-identical, same length. (Re-encoding the audio after concat drifted → rejected.)
