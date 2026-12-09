# E2 «محاكمة القهوة: مكة 1511» — Rough-cut v2 (REVIEW GATE)

**Status:** READY_FOR_REVIEW — STOP for the owner's verdict before the final 1080p render + music.
**File:** Dropbox `/Riwaq/E2_THE_TRIAL_OF_COFFEE/E2_ROUGHCUT_v2_540p_REVIEW.mp4` (12:25, 960×540, 83 MB). **Deleted 2026-12-09** (Dropbox cleanup; superseded by the v2 final). Recoverable from Dropbox trash for 30 days; the link below is dead.
https://www.dropbox.com/scl/fi/6wiar65k6nttavny4xr0g/E2_ROUGHCUT_v2_540p_REVIEW.mp4?rlkey=mo8aosdr179ex3szv7jres8np&dl=0

## What is in it
- Full picture: `E2Final` composition (197 shots from `phase2/scene_map.json`), final motion, grain/vignette, chapter TornWipes.
- **Audio = review mix:** VO (voice-03) + 68 spot SFX + 11 ambience beds, pre-reveal silences. **No music yet**
  (music source decided at this gate — owner rule: procedural music only on request).
  Built by `phase3/build_rc_mix_plan.py` → `scripts/mix_doc.py`: I −14.4 LUFS, TP −1.0 dBTP (after AAC), 48 kHz.

## Machine QC (`PACING_QC_ROUGHCUT_v2.md`)
| Check | Result |
|---|---|
| RED gaps > 5 s without visual change | **0** |
| WARN gaps 4–5 s | 49 (shots designed 3.8–5.0 s; all carry camera motion) |
| Frozen ≥ 1.5 s | **0** (v1 had 2 on the end screen → slow drift + light sweep added) |
| Technique share | KB 24.8 % max — all ≤ 25 % |
| Chapter (session) cards | ≤ 1.5 s |
| Re-hook max gap | 73 s (scene_map_qc; pacing_qc's old CSV columns don't read E2's rehook flag) |

## Fixed during the self-review (v1 → v2)
1. E2-109 rendered blank paper (the note lived only in the visual column) → Board falls back to the «…» quote; red Ruqaa note + underline.
2. E2-173 petitions stack was empty → animated stack of ruled petition sheets with wax seals (no invented text).
3. E2-142 «أخبار الدولة؟» doubled red «؟» → ink text, red question only.
4. Timeline: full view shows only key years (1450 · 1511 · 1554 · 1633 · 1675); map: coastline wash + larger labels; slips logic for the two names (al-Dhabhani / al-Shadhili).
5. End screen: «رِواق» mark + music only, no next-episode promise, continuous drift.

## Owner decisions needed
1. **Picture:** approve / notes per timestamp.
2. **Music:** (a) you upload tracks to Drive per the 8-mood plan (ney · daf · low strings · percussion · qanun+saz · harpsichord · ney reprise), or (b) I generate the score (score_forge_e2: ney/daf/qanun/harpsichord, same quality bar as E1 v2).
