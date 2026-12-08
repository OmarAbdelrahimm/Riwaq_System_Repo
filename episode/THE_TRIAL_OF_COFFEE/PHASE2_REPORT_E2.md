# [المرحلة 2] Scene Map — E2 «محاكمة القهوة: مكة 1511»

**Status:** the scene map is built and passes the builder QC. First batch of AI images (10/19) generated, QC'd and upscaled. Rough cut not started yet.
**Date:** 2026-12-08 · **VO master:** 729.95 s · **runtime with end screen:** 745.0 s (~15 s music-only end screen, no next-episode promise)

## Outputs (`episode/THE_TRIAL_OF_COFFEE/phase2/`)
| File | Contents |
|---|---|
| `scene_plan_E2.txt` | Source plan: 89 lines → 197 shots (TECH · assets · visual · SFX · on-screen) |
| `scene_map.csv/json` | Shot by shot, timed to the cue sheet (E2-001 … E2-197) |
| `scene_map_qc.json` | Builder QC: 0 errors / 0 warnings |
| `assets_E2.csv` | 15 archive (A) · 19 AI (R, «إعادة تصور» in docs only) · 14 built (B) |
| `asset_qc_E2.md` | Resolution / licence / file-name check |
| `sfx_pack_E2.csv` | 35 from the v2 pack + 12 TO_FORGE (cup on wood = sonic signature) |
| `music_plan_E2.json` | Music per city (ney/daf → low strings → percussion → qanun/saz → harpsichord → ney reprise) |

## Builder numbers
- 197 shots · mean 3.78 s · **longest 4.98 s** (nothing static over 5 s)
- Technique shares: KB 24.8 % · PX 17.7 % · KT 16.5 % · HL 13.1 % · ARC 8.0 % · PC 6.9 % · MAP 6.2 % · TL 6.2 % · LOG 0.4 %. Nothing above 25 % (KB was 28.2 % in the first draft; 7 shots converted).
- Re-hooks: longest gap 73 s (target 60–90 s).
- 79 SFX events (≈1 every 9.4 s, at most 1 per event).
- First frame = R01 (night circle, cup mid-pass) · no logo, title or greeting.
- Coffee-ring stains land on: the mahdar (L38), the decree «الهيئة» (L45), Abu al-Su'ud's fatwa (L67), the 1675 proclamation (L80) + title card L8 + match cut L88.
- Legends are narrated only and marked visually as paper (Kaldi L15 · Murad IV in disguise L69 + «رواية» in handwriting).
- No Kaaba, Haram interior or holy landmark anywhere in the plan; every AI prompt explicitly forbids them.

## Tool changes
- `scene_map_build.py`: `--prefix E2`; `--ai-label docs` (the AI label lives in the assets CSV and is **rejected** if it appears on screen, per the 2026-12-06 decision); HOOK_RE ignores diacritics and gains E2 phrasings (توقّف عند / لاحظ ما / أما المؤكد / برأيك …); status counter shows READY / NEEDS_FIX. E1 regression run passes.
- `asset_qc.py`: reads the assets_E* schema (asset_id/title_or_file/status) alongside the old one.
- New `ai_upscale.py`: Lanczos + light unsharp to 2560 px (SKILL §5.4).

## Assets
| State | IDs |
|---|---|
| READY (AI, upscaled 2560×1429) | R01 R02 R03 R07 R08 R09 R11 R15 R16 R23 |
| NEEDS_FIX | R25 — glass lantern in the background (anachronism) → edit to an open brass oil lamp. Hit the 10-images-per-turn limit; done next turn |
| TO_GENERATE (next batch, 10) | R04 R05 R10 R12 R13 R14 R17 R19 R20 + R25 fix (R06 optional; not in the plan) |
| VERIFIED (archive, PD) | A01 Köhler 1887 (1572×2168) · A02 Melling (960 px only → used as inserts/ARC) · A05 Charles II, J. M. Wright (2400×3060) |
| CANDIDATE (pending source page + full-res) | A03 A04 A06–A15 |

## Problems / blockers
1. **Full-res archive:** curl to Wikimedia fails (SSL); image_search returns thumbnails or vendor copies (abebooks / meisterdrucke → rejected as sources). **Alternative:** (a) you upload the files from the Commons links in `assets_E2.csv`, or (b) use A03/A04/A09/A10 as torn-paper inserts (≤40 % of the frame) instead of full-frame, which a 960 px copy can carry.
2. **A04 (British Museum London coffee-house interior):** licence NOT VERIFIED. Fallback: generate R21 (London coffee-house interior, 1670s, AI).
3. **A14 (1675 proclamation):** if no PD scan exists → B09 rebuilds the text on laid paper (the text is in the public domain).

## Next step
1. Batch 2 of the AI images (10) + fix R25 → upscale → assets QC.
2. Forge the 12 TO_FORGE SFX, then score_forge by city.
3. Build the `E2Final` composition in Remotion from `scene_map.json`, then a silent rough cut at scale 0.5 + `pacing_qc --scene-map`.
4. Then review gate (rough cut) before the final mix.
