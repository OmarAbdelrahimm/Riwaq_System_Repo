# E3 v4 PREMIUM REVIEW: review and fix log (2026-12-15)

**Starting point:** `E3_v3_REVIEW_0.5x.mp4` plus the editable files. No newer version exists: the v3 cut is commit 4053961, and the scene-map rebuild was identical to the repo.
**v3 protection:**
- `v3_snapshot/` holds 17 frozen files.
- `E3Final.tsx` now reads the snapshot.
- `E3_VO_MASTER_v3.mp3` is frozen.
- The v3 stems are in `/tmp/e3/mix_v3` and `/tmp/e3/score_v3`.

**v4 isolation:** a separate composition `E3FinalV4`, outputs in `exports/E3_v4/`, mix in `/tmp/e3/mix_v4`, score in `/tmp/e3/score_v4`.

> ⚠️ **What I cannot do:** I cannot listen. Everything under "listening" below is a **measurement that stands in for listening**, not a listening approval. LUFS / true peak / ratios ≠ speech clarity. The mix needs your ear at 1× on a phone speaker and on headphones before approval.

Severity: **C** critical · **S** significant · **K** cosmetic. Times are v4 (identical to v3 before 08:41; after it, v4 = v3 − 2.87 s, and after 12:49, v3 − 4.64 s).

## 1) Visual (contact sheets of all of v3 at one frame every 2 s, plus frame-accurate stills of the flagged spots)

| Time | What I saw | Likely cause | Fix in v4 | Severity |
|---|---|---|---|---|
| 05:00–05:10 | ٪٦٥ split-flap, then 25/40 dots. Nothing says which version each number belongs to, so it reads as one sample. | The design treated the number as the "famous number" | **One comparison card:** «نسخة الطرق على الحائط · ميلغرام ١٩٦٣ — ٢٦ من ٤٠ · ٦٥٪» then «نسخة الاحتجاجات المسموعة · ميلغرام ١٩٧٤ — ٢٥ من ٤٠ · ٦٢٫٥٪» + «كلُّ نسخة: ٤٠ رجلًا مختلفين». It holds 4.8 s (two shots, no re-animation). The 26/40 dots carry the 1963 label. | C |
| 03:58–04:17 | The 75 → 330 V ladder has no label. These protests exist only in the voice-feedback version. | — | Fixed paper slip «نسخة الاحتجاجات المسموعة — ١٩٧٤» across all 5 shots (enters once, then holds) | S |
| 05:43 | ٪٦٥ again («behind the number») | — | Label under it: «نسخة الطرق على الحائط — ١٩٦٣» | S |
| 06:18 | Versions bars: 5 rows staggered over 3.35 s; the last row is not drawn until +2.1 s | Stagger tied to shot length | All rows drawn in 1.3 s; names unified with the 05:01 card | S |
| 04:36–04:48 | The «واحد من كل ألف» card shows **5–8 s before** the narration says it, over the "150" sentence | Row order inside L30 | Reordered: experts → doorway → card at 04:44.6, 0.7 s before the word | S |
| 09:02 / 09:16 | ٪٢٩ shows 3.6 s early and ٪٦٠ 4.5 s early | Row order inside L54/L55 | Reordered: the number now lands on the word, with the count-up as anticipation | S |
| 12:10 | The red «لا» appears **2.5 s before** it's spoken, with a hero hit on the question → triple emphasis | Words animated in by order, not by voice | «لا» appears on the spoken word (1 frame early); hero hit removed; the 0.8 s beat before it is the emphasis | S |
| 02:25 (+ 2 other R10 cut-ins) | The **ROYAL** logo on the typewriter is legible (trademark), and the frame is cut-in into empty space | The cut-in coordinates were too wide | Reframed onto the papers (z 1.7); the logo is out of frame. Checked with a still. | S |
| 03:32 | Empty steps card (5 faint slots, labels before the narration names them) | `hi=0` | Numbered slots appear one by one (RTL) on «خمس خطوات»; labels come with the narration | K |
| 12:31 | Hand note «يتوقف عند ١٥٠ فولت» floats away from the board | Fixed position | Arrow to the 150 V switch | K |
| 03:58 | «٧٥ — تأوّه» floats in a corner | Fixed position | Arrow to the 75 V switch (kept: it anchors the number to the board) | K |
| Illustrative waveforms / AI scenes | Could be read as an original recording / archive photo | — | Small top-left tag: «رسم توضيحي — ليس التسجيل» on the first waveform of each chapter, and «مشهد تمثيلي — ليس من الأرشيف» on the first re-enactment of each chapter (re-armed after 120 s). ⚠️ This reverses your 12-06 rule ("no AI labels on screen") because the v4 brief asked for it. It's a single flag in the composition if you want it removed. | S |
| 01:08, 01:16, 04:30, 04:50, 06:10, 07:16, 09:30, 09:52, 12:32 | Nearly empty parchment in the 2-s contact sheets | Most likely the entry frames of the animation (paper first, then content), not a held still. **Not checked at 1×.** | **Unchanged.** Needs your eye. | K? |
| 12:34 | 3 outline + 7 red figures, while the narration says 9 of 10 | The sample caught the dots filling (the fill is 2.2 s, then 9/10) | No change; **verified**: the final file at 12:32.9 shows «٩ من ١٠» complete | — |

### The 7 hand notes (decisions)
| Shot | Text | Decision |
|---|---|---|
| E3-027 01:13 | «لا يشبه الحكاية» | **Deleted.** It repeats L10. |
| E3-084 03:50 | «يضغط — يقرأ الإجابة» | **Deleted.** It repeats L26; the steps card shows it. |
| E3-151 07:08 | «صديقان أو قريبان» | **Deleted.** It repeats L43. |
| E3-206 09:53 | «أرجو أن تستمر» | **Deleted.** It repeats L57. |
| E3-087 03:58 | «٧٥ — تأوّه» | **Kept, with an arrow to the switch.** It's a voltage number, verified (Milgram 1974 / Harper's). |
| E3-091 04:14 | «٣٣٠ — صمت» | **Kept.** Verified. It's on the flat track. |
| E3-261 12:31 | «يتوقف عند ١٥٠ فولت» | **Kept, with an arrow.** Doliński 2017 / Grzyb (150 V cap). |

## 2) Listening (measurement only, see the warning at the top)

| Time | What I measured | Cause | Fix | Severity |
|---|---|---|---|---|
| 08:41 L52 | The old line «وأكثر المخالفات إزعاجًا… والمتعلّم ما زال يصرخ» claims "most disturbing" and "screaming" | Interpretation and exaggeration | **Re-voiced** with voice-03: «وفي بعضِ الجلسات، قرأ المعلّمُ السؤالَ التالي… بينما كان المتعلّمُ لا يزالُ يحتجّ.» Take B of 2. | C |
| 12:49 L74 | «لم تكن طاعةً واعية… انتباهٌ يتآكل… والسلطة تسكت» states an interpretation as fact | — | **Re-voiced:** «استمرَّ بعضُ المشاركين في الضغطِ على المفتاح… حتى عندما تخطَّوا خطواتٍ أخرى. هذا ما سجّلَتْه الأشرطة… لكنها لا تخبرُنا لماذا.» The interpretation is **removed entirely**. L75 that follows attributes the interpretation to the researchers («ويرى الباحثان…»). | C |
| Matching the new takes (re-measured on the v4 VO master: active-speech level / spectral centroid / median F0) | L52: −20.8 dB / 1737 Hz / 85.6 Hz vs neighbours L51 −20.4/1733/92.0 and L53 −21.0/1705/94.9. L74: −20.9 dB / **1855 Hz** / 96.2 Hz vs L73 −21.6/1624/93.6 and L75 −20.6/1451/102.8 | Level is within range. L52's pitch is a bit lower (darker); L74 is brighter than its neighbours. ⚠️ Pace across the whole line: **10.4 and 9.5 chars/s** vs 7.3–8.6 for the neighbours. **The narration is not sped up**; this is the natural pace of the generated take. These are the two points that need your ear first. | S? |
| Splices | Click scan of the whole VO: **0** candidates; 8 ms micro-fades at each splice edge | — | — | ✓ measured |
| Music under the narration | Before the ride: VO−music median 14.0 LU, **min 5.7**, 8 sentences < 10 LU (title hit 01:11, 03:53 accent, 04:27, 07:38, 09:37, 11:57, 13:15…) | Score accents under speech | **Per-sentence ride:** 15 music dips (0.1–5.3 dB, 0.25 s ramps, merged when < 0.9 s apart = no pumping) + 4 VO lifts (+1…+2 dB for very quiet sentences). After: **min 11.0 LU, 0 sentences < 10** | S |
| Sibilance | 5–9 kHz/full band ratio per sentence: median −4.0 dB, no outliers (> +4 dB above the median); the new takes are within range | — | No de-esser applied (no measured reason) | ✓ measured, not listened |
| Score edits | s14 (around L52) and s20 (around L74) shortened by **cutting whole beats** (3 and 2) at the most spectrally similar point (0.985 / 0.979) with a 60 ms crossfade; the music around the cut point measures the same as an untouched beat. Everything else is sample-identical to v3. | — | Omar's music was not regenerated | ✓ measured, not listened |
| 08:17–08:24 | The step-④ switch fell inside «الرابعة» (497.37); the hero hit fell mid «واحدة» (501.44) | Default cut + 0.8 s | Switch moved into the comma pause «الرابعة، ‖ الصعقة» (497.65, quieter, −19 dB); hit moved to the **end of the sentence** (501.95), opening the held 1.4 s silence (room tone only) | S |

## 3) Measurement
| Item | v3 | v4 |
|---|---|---|
| Integrated loudness (AAC) | −14.0 LUFS | **−13.9 LUFS** |
| True peak (AAC) | −2.0 | **−1.2 dBTP** (≤ −1 ✓) |
| LRA | 3.1 LU | 3.3 LU |
| Limiter | — | GR > 1 dB on 10% of 10-ms blocks, > 3 dB on 3.2%, max 5.3 dB (ceiling −1.8 dBFS instead of −2.6, i.e. less limiting) |
| Mono fold-down | −17.0 (= −3.0 LU, fully correlated narration) | −16.9 (= −3.0 LU) ✓; correlation measured, **not heard** |
| Sync word ↔ card (median per third) | — | start −0.54 s · middle −0.14 s · end −0.36 s → **no growing drift**; the early cards above were real errors and were fixed |
| SFX after the cut | — | median 0.8 / 0.55 / 0.8 s, no SFX in the 0.5 s before a word (except designed hits) |
| SRT | 218 cards | 217 cards; 31 short cards extended to ≥ 1.0 s without overlap; 3 one-word cards stay < 1 s because the next line follows immediately («لا.» 0.57 s) |

## 4) Numbers verified (Kaposi & Sumeghy 2026, doi:10.1111/pops.70112, Tables 1, 3, 4)
- 48.4% vs 30.6% (Table 3) ✓
- 0 of 75 ✓
- Step 4 never omitted ✓
- 7 refusers committed no violation ✓
- Reading over a protest: .287 vs .094 (Table 4) → «نحو ٢٩٪» and «أقلّ من ١٠٪» ✓. ⚠️ The body text of the paper says 28.4%, so I added «نحو» to the card, as in the narration.
- Phase 3: "never below 60%" → card «٦٠٪ أو أكثر» ✓. The narration says «أكثر من ستين», which is slightly stronger than "never below 60" (K, unchanged).
- 62.5% = 25/40 (Table 1, Cond. 2) ✓
- 26/40 (Milgram 1963) ✓

## 5) Delivery and decode test (on the final file)
- `E3_v4_PREMIUM_REVIEW.mp4`: 960×540, 30 fps, 13:56.93, 97.8 MB, AAC 192k. Full decode with `-xerror`: **no errors**.
- Short test render first: `TEST_0440-0550.mp4` (L30 + the 05:01 card + 05:43), checked with stills before the full render.
- A/V: the plain mux (no `-itsoffset`) gives an audio offset of **0.00 ms** vs the master at 15 points (first 30 s, all 6 chapter boundaries, the click at 08:17, the hit at 08:21, both VO splices, both score cuts, the end and the end screen). Gain 1.00; AAC/master match 19–35 dB.
- Stills from the final file: first 30 s, chapter cards 01:22 / 02:34 / 05:50 / 07:50 / 10:43 / 12:06, the edits, and the end screen. All checked.
- Dropbox: the file's content hash matches the local copy.
- Two comparisons: `E3_v4_compare_1_0501_versions_card.jpg`, `E3_v4_compare_2_1210_la_on_the_word.jpg`.

## 6) Not done / your decision
- No real 1× listening by a human. Ear approval is yours.
- The empty-parchment moments in the list above were not changed.
- Disclosure tags: keep them or remove them (one flag).
- The «لم تكن طاعةً واعية» sentence was removed entirely. If you want an interpretation there, it has to be attributed («يرى الباحثان…»), and L75 already does that.
- **Stop:** no 1080p, no publishing, v3 not deleted.

---

# v4.1: limited correction pass (owner, 2026-12-16)

**Base:** v4 (commit e8aae30, frozen in `v4_snapshot/`). The Dropbox copy of v4 is untouched. Composition `E3FinalV4` updated in place. Mix in `/tmp/e3/mix_v41`, score in `/tmp/e3/score_v41`.

**Environment rebuilt:** the sandbox was reset, and everything outside git (tools, `/tmp`, `exports/`) was lost.
- **Score:** regenerated from the v3 plan (`score_forge`, seed 23). Re-running `retime_v4.py` on it reproduces the committed v4 score plan exactly (cut point + similarity 0.985/0.979), which is evidence the files are identical.
- **v4 VO:** rebuilt with no diff in the cue sheet.
- **SFX:** regenerated (seeded, pack CSVs unchanged).
- **Lost scripts rewritten into the repo:** `ride_measure.py`, `master_v41.sh`, `srt_delivery.py`.
  - `ride_measure.py` reproduces the v4 pre-ride numbers (min 5.7 at 233.00; median 14.0).
  - `srt_delivery.py` reproduces the v4 delivery SRT byte for byte.

| # | Request | What was done | Verified |
|---|---|---|---|
| 1 | Remove years from version names (1974 = the book's publication year) | `VER_LABEL` (04:01 + the 26/40 dots), the 05:43 label, the bars labels: no years. The comparison card: title «مَن وصلوا إلى نهاية التجربة؟» + «طرق على الحائط: ٢٦ من ٤٠» + «احتجاجات مسموعة: ٢٥ من ٤٠» (no %, no years; «كلُّ نسخة: ٤٠ رجلًا مختلفين» kept). The timeline's ١٩٦٣ stays: the narration says «في الورقة التي نشرها سنة ١٩٦٣» (a publication year, stated as such). | Remotion stills 04:01, 04:51 dots, 05:01 ×3, 05:43, the bars ×3 |
| 2 | «أكثر من ستين» → as the reference says | The paper's exact wording (S03, Temporal characteristics): "at no sequence was the percentage … below 60%". L55 re-voiced: «ما لا يقلُّ عن ستين بالمئة». SRT updated; the card «٦٠٪ أو أكثر» already matched. FACT_CHECK C40 corrected (it said >60%). | Script + SRT + VO + C40 |
| 3 | «مشهد تمثيلي» only on the first appearance | Was 9 tags (per chapter, re-armed after 120 s, including images already seen). Now 6: the first appearance of each realistic historical setting (Yale lab 00:00 · Jerusalem courtroom 01:20 · Nuremberg 01:52 · the psychiatrists 04:34 · Bridgeport 06:03 · Buenos Aires 10:57). Object macros and present-day desks get no tag. «رسم توضيحي» unchanged. | Stills of all 6 |
| 4 | 08:35–08:55 and 12:42–13:02: a calmer take if it sounds like a splice | **I can't listen.** The measurement showed the v4 takes faster than their neighbours, so both lines were re-recorded calmer (same voice, same words, more pauses on the punctuation), 2 takes each; the closest to the neighbours was chosen. See the table below. The v4 takes are still in `vo/fix/` and can be swapped back with one line in `build_vo.py`. | Measurement only |
| 5 | 12:10 «لا»: starts on the word, holds a moment after | It still appears on the word. The next cut (L71) was delayed 0.45 s (`L71 +0.45` in the scene plan, a new option in `scene_map_build.py`, default = old behaviour) → «لا» holds **1.09 s** after the word starts (it was 0.65). | Stills on the word + just before the cut |

**Correction to the v4 report:** I wrote that the new takes run at "10.4 and 9.5 chars/s vs 7.3–8.6". That count included diacritics, and the new lines carry far more diacritics than the original stems. Without diacritics, v4 was **8.8 / 8.2** chars/s overall vs **6.5–7.7** for the neighbours. Faster, but by less than I said.

**Pace (final VO, letters without diacritics; overall / without pauses):**

| Line | v4 | v4.1 | Neighbours |
|---|---|---|---|
| L52 | 8.8 / 9.0 | **6.9 / 8.8** | L51 7.1 / 7.9 · L53 6.6 / 7.3 |
| L55 | 8.5 / 9.8 (original) | **7.5 / 9.2** | L54 10.1 / 11.6 · L56 7.0 / 9.7 |
| L74 | 8.2 / 10.0 | **7.7 / 9.2** | L73 7.3 / 7.6 · L75 7.6 / 8.3 |

Without pauses, L52 and L74 are still a little faster than their direct neighbours, but within the chapter's range. This is a measurement, not a hearing.

**Knock-on changes (each with a reason):**
- **Score:** s14 holds L52 (−1.08 s) and L55 (+2.26 s) → net +1.18 s → **one beat repeated** inside L55 (similarity 0.984). s20 → **one beat cut** (v4 cut two; similarity 0.986). The rest is sample-identical. `retime_v41.py`.
- **SFX:** the same 49 sounds as v4, shifted only. The calmer L52 put E3-184's tape-start outside the 30-s window, so the greedy pass would have dropped the room drop on «وحين صمت المتعلّم تمامًا». Pinned to the v4 set (`MUTE`, documented).
- **٪٦٠ card:** the calmer take moved «ستين» ~1 s later; the cut is on the pause after «الصمت،». The tiles now settle on the word (`at=0.8` → 563.28 vs the word ≈563.65; they used to settle 1.0 s early). Checked on stills.
- **SRT:** 217 cards. Fragments merged («بينما كان المتعلم… لا يزال يحتج.» and «هذا… ما سجلته الأشرطة.»); line breaks on the comma for 3 cards. Only the re-voiced lines' cards were touched.
- **Ride:** 16 music dips + 8 VO lifts (v4: 15 + 4; the measurement was rewritten, see above). After: VO−music min **11.0 LU**, 0 sentences < 10. **AAC: −13.9 LUFS, TP −1.2 dBTP, LRA 3.3, mono −16.9.**

**Noted, not changed:** the «نسخة الطرق على الحائط» label under ٪٦٥ at 05:43 only finishes fading in shortly before the splice into the next shot, so it barely gets reading time. Same as v4.

### v4.1 — delivery (2026-12-16)

| | |
|---|---|
| File | `E3_v4.1_PREMIUM_REVIEW.mp4` — 960×540, 30 fps, 14:01.67, 98.2 MB, H.264 + AAC (audio stream-copied from the measured master, not re-encoded) |
| Loudness (measured on the delivered file) | −13.9 LUFS integrated, LRA 3.3, −1.2 dBTP; mono fold-down −16.9 LUFS |
| Integrity | full decode with `-xerror`: 0 errors; 25,250 frames; c02 checked separately (2,100 frames) because an orphaned process had touched it |
| Sync | delivered audio cross-correlated with the master at 15 points (chapter starts, the 3 splices, the 2 score edits, the «لا», the end): lag 0.00 ms everywhere |
| Upload | Dropbox `/riwaq/e3_the_obedience_tapes/REVIEW_v4.1/`; Dropbox content_hash matches the local file for mp4, srt and log |
| Untouched | `REVIEW_v4/`, `FINAL_v3/`, `E3Final.tsx` (v3) |

**Listening windows in v4.1 time** (the timeline moved, so these are not v4's times):
L52 08:30–08:52 · L55 09:12–09:30 · L74 12:40–13:00 · the «لا» card 12:13–12:16.
Not tested by ear. Takes were chosen by measurement only (pace + splice levels).

---

## v4.2: two splice joints (owner listening notes, 2026-12-16)

**Owner:** 08:51–08:52 has an unclear word. At 09:28–09:30 a word or more seems repeated, and the joint after it needs review. Fix only the affected part. If the word is unclear in the original recording, re-record the whole sentence with the same voice instead of patching one word. Send both clips; no 1080p export.

### What was wrong: one cause, two places

The v3–v4.1 splice **end** points came from `cue_align` (a text-duration DP with no speech recognition). In stem `04_tapes` they fell one word short, so the old take's last sounds stayed after the new take. v4 had the L52 part of this too, because it used the same cut. I missed it in both reviews.

| Spot | What was heard | Evidence |
|---|---|---|
| 08:50.05 | the last 40 ms of the old L52 take's «…يصرخ» (cut inside the word) right after the new «يحتجّ» | Whisper read «يحتجوق»; the speech map shows the cut inside the speech span 58.87–59.85 of the original stem |
| 08:50.5–08:51.3 | «فكّر فيها», original v3 recording: fast (2 words in 0.8 s, in 3 pieces); «فكّر» is the lowest-confidence word in the passage | Whisper 0.60–0.81 |
| 09:28.9–09:29.4 | the old L55 take's «أو أكثر», repeated after the new take's «أو أكثر» | Whisper: «يُسقطون خطوةً أو أكثر **أو أكثر** والمفارقة» |

**Audit of all 8 splice edges.** Only the L52 end and the L55 end had real remnants. The L30 and L74 ends cut 5–8 ms inside speech, but that falls inside the 8 ms fade and no blip shows in the master. The start edges have no isolated transient. L30 and L74 stay untouched.

**Tool.** Whisper-small (CTranslate2 int8, MIT; weights from the npm packages `@skillninja/shortmovie-telop-model-p0…p3`, sha256 verified) used through `faster-whisper`. It is used as a second "ear" for words and timestamps. It does not replace listening. On untouched narration it was accurate, proper names included.

### Fix (`phase1/build_vo.py`, `assemble_v42`: explicit, measured cut points)

- **L52 → L53.** The scrap is removed. L53's first sentence «فكِّرْ فيها: سؤالٌ عن الذاكرة، فوقَ صوتِ رجلٍ يطلبُ أن يخرج.» is re-recorded in full with voice-03, as the owner's rule asks. «فكِّرْ» is fully voweled so it can only be read as the imperative.
  - Four takes were measured:

    | Take | Result |
    |---|---|
    | A | 5.97 s, with a 0.35 s pause between «فوقَ» and «صوتِ» |
    | B | Whisper «فكّر» 0.56, below the original's 0.69 |
    | C | 7.8 c/s, faster than the original's 7.2 |
    | **D** | 7.4 / 9.6 c/s against the original's 7.2 / 9.8; centroid 491 Hz against 490 |

  - **D was chosen.** Its colon pause was widened by 0.30 s, from 0.20 to the original's ≈0.50 (inserted into silence; no word touched).
  - Pauses are 0.57 | 0.55 | 0.56, against the original's 0.63 | 0.54 | 0.66.
  - «لن يسمعه» onward is the original recording, at the same sample position.
- **L55 → L56.** The old «أو أكثر» is removed. Removing it alone would leave a 1.64 s pause, the longest undesigned pause in the film (the other 58 have median 0.48 and max 1.02). So the freed time is shared out at L55's own boundaries:
  - before L55: 0.92 → 1.15 s;
  - its full stop «…نصابها.»: 0.41 → 0.70 s;
  - after L55: 1.09 s.
- **The stem keeps its exact length.**

### Proof that the change is local

| Layer | v4.2 against v4.1 (rebuilt as a reference; its ride log is byte-identical to the committed v4.1 log) |
|---|---|
| VO master | sample-identical except 530.06–536.47 and 554.47–569.69 |
| Final mix master | sample-identical except 530.03–536.88 and 554.45–570.10 |
| Music | the score plan is identical: the music clock is frozen at v4.1 (`v41_snapshot/cue_sheet.json`, read by `retime_v41.py`). The ridden music stem differs only where the ducking follows the voice: 554.46–554.83 and 568.78–569.86 |
| Ambience and room tone | identical |
| SFX | same 49 effects; E3-194's room drop moved +0.25 s with «وحين صمت المتعلّم» |
| Picture | 16 of 284 shots between 524.3 and 577.5 s moved with their words; QC errors [] and warnings []; E3-196 ٪٦٠ still settles on «ستين» (still at 09:24.3) |
| SRT | 6 cards re-timed, no text changed; «والمفارقة…» now starts on the word (v4.1 showed it 0.98 s early, on the repeat) |
| Loudness and ride | −13.9 LUFS, −1.2 dBTP, LRA 3.3; 16 dips and 8 lifts; VO − music min 11.0 LU; 0 sentences under 10 LU |

In the new pause before «والمفارقة» the music lifts once, from −41 to −30 LUFS momentary, and settles back to −34 at the word. VO − music at the onset is 16–18 LU.

### Delivered: clips only (no full render, no 1080p)

- `E3_v4.2_clip1_08m45-08m59.mp4`: 14 s, the fix with the re-recorded sentence.
- `E3_v4.2_clip1_ALT_original_sentence.mp4`: same picture. The audio uses the original «فكّر فيها…» with only the scrap removed, for an A/B by ear.
- `E3_v4.2_clip2_09m12-09m33.mp4`: 21 s.
- All three are 960×540 at 30 fps with AAC 192k, rendered from the v4.2 bundle.
- Each clip's audio matches the master with 0.00 ms lag.
- Whisper on the clips reads «…لا يزال يحتجّ / فكّر فيها / سؤالٌ…» and «…خطوةً أو أكثر / والمفارقة…».
- `E3_v4.2_PREMIUM_REVIEW_ar.srt` is the full delivery SRT.

**Not tested by ear.** I cannot listen. Every check above is a measurement or a speech-recognition proxy. Whisper scores «فكّر» about the same in every version (0.56–0.74), so whether take D is clearer than the original is for the owner's ear to judge.

## v4.2 full review version (owner decision after the A/B clips, 2026-12-16)

**Owner decision:**
- Spot 1 uses the **original recording** of «فكّر فيها: سؤالٌ عن الذاكرة…» (the ALT clip). Only the old take's «يصرخ» scrap is removed. Take D is not used; it stays in `vo/fix/`.
- Spot 2 (the duplicate «أو أكثر» removed, L55 pauses re-spaced) stays as delivered in the clips.
- Full v4.2 for review only. No 1080p export, no publishing.

**Build.** `build_vo.py` now has `L53S1_MODE = "original_cleaned"`:
- between L52 and «لن يسمعه» it keeps exactly the v4.1 material;
- it zeroes the scrap (530.022–530.208 s) with 8 ms sine fades outside the window;
- L55 is handled as in the clips.

**Proof it is the approved ALT:**

| Layer | Full v4.2 against the approved ALT clip build |
|---|---|
| VO master | same length; differs only inside 530.02–530.21 s, by at most −105.8 dBFS (rounding in the fade curve, below the 16-bit floor) |
| Final mix master | differs only inside 530.01–530.22 s, by at most −95.7 dBFS |
| Music, SFX, ambience | sample-identical |
| Ride log | byte-identical (`ride_log_v42.json`: 16 dips, 8 lifts) |
| Mix plan | identical apart from file paths |

**Against v4.1:**
- **VO** differs only at 530.02–530.21 (scrap removed) and 554.47–569.69 (spot 2).
- **Cue sheet:** only cues 127–130 change (L55/L56), and «فكّر» (cue 120) keeps its v4.1 timing.
- **Picture:** 10 of 284 shots changed (E3-190…E3-200, spot 2 only); scene-map QC shows errors [] and warnings [].
- **SRT:** 217 cards, and only cards 147–151 are re-timed. No text changed.
- **Loudness:** −13.9 LUFS, LRA 3.3, −1.2 dBTP (AAC); VO − music min 11.0 LU after the ride.

### Delivered: full v4.2 review (`REVIEW_v4.2/`; no 1080p, not published)

**`E3_v4.2_PREMIUM_REVIEW.mp4`:**
- Format: 960×540 at 30 fps, 25,250 frames (14:01.67), AAC 192k.
- Size: 93.70 MiB (98,255,597 bytes).
- Decode: 0 errors.
- Loudness: −13.9 LUFS, LRA 3.3, −1.2 dBTP.
- Picture: a 30 s frame sheet looks normal; frames from spots 1 and 2 match the clips (only spot 1's shots are back on their v4.1 timing).

**`E3_v4.2_PREMIUM_REVIEW_ar.srt`:** 217 cards, UTF-8.

**Whisper on the final file:**
- Spot 1: «…لا يزال يحتجّ / فكّر فيها / سؤال عن الذاكرة / فوق صوت رجل يطلب أن يخرج / لن يسمعه ولن يجيب».
- Spot 2: «…ما لا يقل عن 60% ممن أكملوا / يسقطون خطوة أو أكثر / والمفارقة…» (no repeat).
- Depending on the window, Whisper reads «يحتجّ» or «يحتجوا». The approved ALT master gives exactly the same two readings, so this is Whisper variance, not a new sound.

**Not tested by ear.** I cannot listen; every check here is a measurement or a speech-recognition proxy.

## v4.2 approved: 1080p export (owner, 2026-12-16; not published)

**Owner:** «اعتمدت v4.2. صدّر 1080p بنفس المكس، وسلّم الـSRT منفصل. من غير نشر».

**Same mix:**
- The sandbox had been reset, so the whole audio chain was rebuilt from the committed sources: build_vo → score_forge (v3 plan) → retime_v41 → sfx_forge → mix plan → mix_doc → ride → `master_v41.sh … 3.6`.
- The cue sheet, SRT, silence plan, score plan and mix plan are unchanged from the commit, and the ride log is **byte-identical** to `ride_log_v42.json`.
- Loudness is the same as the v4.2 review file: −13.9 LUFS, LRA 3.3, −1.2 dBTP.
- The delivered review mp4 cannot be downloaded into the sandbox (Dropbox downloads are blocked), so the audio was not compared against that file directly.

**Picture:**
- Same composition (`E3FinalV4`) and the same v4.2 scene map, rendered at full scale.
- 1920×1080, 30 fps, 25,250 frames (14:01.67), H.264 at **CRF 20**.
- E2 used CRF 18, but at CRF 18 E3 would be about 850 MiB, which leaves no room in Dropbox even after the cleanup. CRF 20 is about 36 % smaller, at 4.6 Mb/s on average.
- 0 decode errors. A frame sheet and 1080p stills of the ٪٦٠ and «كذبة؟ لا» cards look clean.

**Files:**
- `E3_v4.2_1080p_MASTER.mp4`: 503,897,534 bytes. It is local only; it is too big to upload in one piece.
- Delivered as 6 video-only parts (`split_parts.py`, cuts on keyframes): 92.0 / 93.0 / 89.7 / 93.2 / 91.8 / 22.1 MB.
- `E3_v4.2_MIX_master.m4a`: the mix, AAC 192k, 21.5 MB.
- The merge kit in `phase4/merge_kit_1080p/`.
- `E3_v4.2_ar.srt` as a separate file (byte-identical to `E3_v4.2_PREMIUM_REVIEW_ar.srt`).

**Why video-only parts:**
- When the parts carry AAC, the concat demuxer shifts the video by the AAC priming (21.3 ms); that is why E2's kit needed `-itsoffset`.
- The concat demuxer also re-inserts SPS/PPS into keyframes (+44 bytes) unless `-auto_convert 0` is set.
- With video-only parts and the audio taken whole from the m4a, the merge is the original mux.

**Merge test:**
- Running the kit's Mac script here gives **every packet of both streams identical to the master** (data and timestamps; framecrc and stream MD5), the same duration, and the same size.
- The whole-file MD5 differs only in container metadata.
- The Windows `.bat` runs the same ffmpeg command but was not executed (no Windows here).

**Dropbox space:** with the owner's approval, `/Riwaq/E2_THE_TRIAL_OF_COFFEE/ARCHIVE_v1_SUPERSEDED` (E2 v1: 720p, 9 × 1080p parts, kit, srt; ≈730 MB) was deleted. It went to the Dropbox trash. Free space rose from 188 MB to 919 MB.

**Not tested by ear.** No new listening was possible; the audio is the approved v4.2 mix.
