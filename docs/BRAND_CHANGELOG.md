# Riwaq brand changelog

Source of truth: `data/brand.json` (`changelog` array mirrors this file). Every identity change gets a date, an owner decision or mandate, and a reason.

## 2.0.0 (2026-12-04)
**Owner decision:** the new documentary production brief wins over every older or conflicting brand rule. The agent is authorised to keep evolving the identity on expert judgement.

| Area | v1 | 2.0 | Why |
|---|---|---|---|
| Accent | none | `seal_red #B23A2E`, ≤ 3 % of frame, never text on ink_deep | single red accent (brief) |
| Archive layer | none | `sepia_archive #8C6A43`, multiply 15–35 % on archive sections only | separates archive from reconstruction |
| Grain / vignette | .12 / .18 | **.30 overlay** / .22 | brief: grain ~30 % overlay |
| Fonts | Amiri, IBM Plex Sans Arabic | + **Aref Ruqaa** (hand notes ≤ 4 words) + **IBM Plex Mono** (typewriter dates). OFL, self-hosted `public/fonts/` | handwritten notes and typewriter dates (brief) |
| Ken Burns | 1.00→1.06 | default 1.00→1.06; forensic push **≤ 1.10**; details reached by crop cut-ins | owner: "up to 1.10" |
| Transitions | hard_cut, fade_black_200ms; whip forbidden | + match_cut, map_wipe, cloud_pass, torn_wipe, page_flip, stamp_cut, **whip_pan**, each with a motive (`transition_rules`); no default dip-to-black | brief: motivated transitions only |
| Opening | sonic logo at the open | no logo or sonic logo before the hook; sonic logo after the hook (≈ 0:20–0:40) or at the end | brief: first frame = strongest image |
| Chapter card | — | **ArcadeProgress** (row of arches; current arch draws in gold), ≤ 2 s | signature identity: رِواق = arcade; doubles as a progress map |
| Sound | — | youtube_vod −14 LUFS ±0.5, TP target −1.5; music bed 24–31 dB under the VO; ducking 6–12 dB; SFX pack v2 (`scripts/sfx_forge.py`) | brief audio spec |

Components:
- `HandNote`, `WhipPan`, `PageFlip` (2D), `PosterizeTime`, `ArcadeProgress`;
- `Transition` (episode-level cover transitions).

Benches: `BrandV2Bench`, `TransitionsBench`.
