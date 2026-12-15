---
name: riwaq-documentary
version: 2.0.0
updated: 2026-12-04
scope: Long-form faceless Arabic history documentary for «رِواق | قصص الأفكار والتحولات الكبرى». The VO is the backbone and the edit is cut to the audio. Length 10–14 min, 1920×1080.
binding_over_this_file: docs/RUWAQ_EDITORIAL_STANDARD.md, data/brand.json, ASSETS_LICENSE.md
---

# Skill: Riwaq Documentary (VO-first edit)

> **Order of precedence:** editorial standard → `data/brand.json` → this skill.
> **Brand 2.0 (owner decision 2026-12-04):** the documentary brief wins over every older or conflicting brand rule, and those rules are now written into `data/brand.json` (see §9 and `docs/BRAND_CHANGELOG.md`). The owner has also authorised the agent to keep evolving the identity on expert judgement. Log every change in the brand changelog, and never change it silently.
>
> **Language:** this playbook is in English so any agent can run it. Everything on screen and everything sent to the owner is in simplified MSA.

---

## 0. TL;DR: the run in 12 lines

1. **Inputs gate.** No timeline work without (1) the final VO (WAV/MP3) and (2) the full script. Optional: title/era, target length, channel images.
2. **Phase 0.** Write a 1–2 page research report and a one-page Style Bible (§3). **STOP for owner approval.**
3. Align: `cue_align.py` → cue sheet + Arabic SRT. Review scene-start rows by ear and pin anchors (§5.1).
4. Build `scene_map.csv`: every sentence gets a technique, an asset with its source, a motion, an SFX and a music note. Run `pacing_qc --scene-map` before rendering anything.
5. Build `assets.csv` → `asset_qc.py` (licence, label, resolution, letterbox).
6. Write `mix_plan.json` → `mix_doc.py` → stems + master at −14 LUFS / −1.5 dBTP / 48 kHz.
7. Make a Remotion composition from `src/components/doc/*` and render the rough cut at scale 0.5.
8. `pacing_qc.py` on the render. RED = 0 and FROZEN = 0, or fix and re-render.
9. Silent review (sound off), then a phone review (small speaker, 6-inch screen).
10. Render the final at 1080p. Run `pacing_qc` again, then `scripts/qc.py`.
11. Deliverables (§11) go to Drive in `READY_FOR_REVIEW`. **Never publish.**
12. Hand off using editorial standard §11.

---

## 1. Inputs and gates

| Gate | Condition | If it is missing |
|---|---|---|
| G-in | VO file + full script present | `BLOCKED: missing VO/script` → ask; do not start |
| G-P0 | Phase 0 report + Style Bible approved by the owner | STOP |
| G-rough | `pacing_qc` RED 0 / FROZEN 0; scene-map shares ≤ 25 % | fix, re-render |
| G-final | Loudness in spec; asset_qc has no FAIL; every AI image labelled in the assets CSV (not on screen) + YouTube synthetic-content flag planned | fix |
| G-out | Owner review | `READY_FOR_REVIEW` only |

- VO that is not the official voice is tagged `DRAFT_VO`.
- File names contain no Arabic and no spaces.
- Episode IDs are named by title, e.g. `WHAT_IF_BAGHDAD_NEVER_FELL`.

---

## 2. Research basis (what the reference styles actually do)

Use these as studied techniques only. Never copy a frame, a logo or a template.

| Style | Mechanism (verified) | Riwaq adaptation |
|---|---|---|
| **Magnates Media / 2.5D parallax** | Cut the photo into FG/MG/BG, inpaint the holes, space the layers in Z and animate **only the camera**: one node, ~28 mm, subtle moves (the multiplane principle). Some editors put the whole act on one big canvas and fly between scenes instead of cutting. | `ParallaxStill` (FG 100→106 %, BG 100→102 % over ~4 s) · `CameraBoard` (one canvas, camera stops) |
| **Vox / Johnny Harris maps** | Google Earth Studio or vector maps, desaturated with a vignette. Graphics are animated "on twos" (10–12 fps inside a 24/30 timeline). Hand-drawn borders and highlighter, one accent colour, paper texture multiplied on top, and every move hits a VO word. | `MapRegion` (desaturated base, drawn borders, red route, focus zoom) · `LeaderLabel` · `HighlightText` |
| **Ken Burns, forensic** | The move **ends on the detail the VO names**, with easing. It is never a random drift. | `ForensicKenBurns` (`focus` = the named detail; reaches it at `tEnd`) + `HandCircle` |
| **Fall of Civilizations** (Paul Cooper) | Slow, contemplative pacing. Primary sources read aloud; licensed stock, with a licence filed for every clip (that is how he clears ContentID claims). | Primary-source quote cards (`TypewriterText`) and **a licence log for every asset** |
| **Kings and Generals** | Custom 2D animated maps carry the whole narrative: fronts, routes, territory change. The usual criticism is a house style that makes every episode look the same. | Use maps where geography *is* the story. Rotate the "signature technique" every episode (§3) |

**Ref pack on Drive** (analysed with `ref_analyze.py`):
- v01: 3D map fly-through with clouds.
- v03: sepia map with a red year and route.
- v07: Vox borders and a leader line.
- v02: torn paper with a counting year.
- v06: red cut-outs.
- v08: polaroids and a typewriter.
- v04 (parallax) and v05 (timeline) **hold shots too long**. Do not copy their pacing.
- The VOX ref is one continuous 22.8 s camera shot, 28 % static. Map sequences are camera moves, not cuts.

**R03 Abu Simbel pilot (lesson):** ~22 s of one repetitive diagram broke the 3–5 s rule and the "one technique ≤ 25 %" rule. That failure is why `pacing_qc` exists.

---

## 3. Phase 0 deliverables (template)

**Research report (1–2 pages):**
- topic and era;
- 3–5 key sources (each claim in `sources.md`);
- reference analysis: what to adopt and what to avoid;
- the visual risks for this topic (a scarce archive means AI reconstructions must be logged and disclosed via the platform);
- the competitor-watch pass (`competitor_watch.md`): what is working in the niche this month, and what we adopt or avoid.

**Style Bible (1 page):**
1. **Signature technique for this episode.** It must differ from the last 3 episodes; log it in the episode README. Examples:
   - "manuscript-folio camera board";
   - "astrolabe ring wipes";
   - "red-ink route maps on vellum";
   - "museum-glass vitrine inserts".
2. **Palette.** The brand base (ink_deep, gold, parchment, stone) plus **seal_red as the only accent (≤ 3 % of the frame)**. Add 1 episode tint if needed (e.g. lapis for Abbasid, ochre for Egypt), with owner approval.
3. **Type.** Amiri titles · IBM Plex Sans Arabic body · IBM Plex Mono typewriter for dates (`TypewriterText font="mono"`) · Aref Ruqaa hand notes ≤ 4 words (`HandNote`) plus strokes (`HandCircle`, arrows). All fonts are OFL and self-hosted.
4. **3 sample scenes.** Render them as stills with `npx remotion still` and attach the PNGs.

---

## 4. Technique library → component map

All components live in `src/components/doc/` (import from `./components/doc`). The bench composition is `DocToolkitDemo` (24 s), which shows every technique.

| Technique (brief) | Component(s) | Key props / rule |
|---|---|---|
| Parallax 2.5D | `ParallaxStill` | `layers[{src,depth,…}]`, `fgScale=[1,1.06]`, `bgScale=[1,1.02]`, `driftPx`, `dof`. Needs real FG/BG cut-outs (PNG with alpha) |
| Forensic Ken Burns | `ForensicKenBurns` | `focus{x,y}` = the named detail; `tStart/tEnd` aligned to the word. **Continuous push ≤ 1.10** (clamped from `brand.motion.ken_burns.forensic_max`). To reach a small detail, cut to a tighter framing with `crop` (e.g. 1.8, which counts as a new shot) and let the ≤ 1.10 push land on it. Source must be ≥ 1920·crop·zoom px wide |
| One-canvas camera | `CameraBoard` | `stops[{x,y,scale,at}]`, `moveDur` 0.9 s |
| Flat / antique maps | `MapRegion` | `base` image, `borders` (drawn), `regions` (fills), `routes` (red, animated), `focus`, `desaturate` 0.85 |
| Timeline (mandatory if span > 10 y) | `RedTimeline` + `CountUpYear` | `rtl=true`, `events[{year,label,at}]`. Year counter: `digits` latin or arabic |
| Archive insert | `TornPaperInsert`, `StampHit` | `from` side, `tape`, `bw`, `caption`. Stamp = event hit + one SFX |
| Kinetic type | `TypewriterText`, `HighlightText` | `cps` 18; `font="mono"` = IBM Plex Mono for Latin-digit dates (`dir="ltr"`). Highlight sweep 0.4 s, seal_red bar only on dark/parchment, as in the brand |
| Hand annotation | `HandCircle`, `LeaderLabel`, **`HandNote`** | draw 0.45 s, seed-varied loop. `HandNote`: Aref Ruqaa margin note, **≤ 4 words**, optional hand-drawn `arrowTo{x,y}`, `colorKey` parchment/gold/seal_red |
| Look | `FilmLook` | brand 2.0 defaults: grain **0.30 overlay**, vignette 0.22, `sepia` wash (sepia_archive) only on archive sections, `dust`, `scratches` |
| Motivated transitions (A→B) | `CloudPass` (map/sky), `TornWipe` (archive), **`WhipPan`** (jump in place/time; RTL, 0.4–0.5 s, motion blur), **`PageFlip`** (document → document; 2D scaleX/skew hinge, not CSS 3D) | Use only when the text motivates them (`brand.motion.transition_rules`); otherwise hard cut. No default dip-to-black. Pair each with **one** SFX (whoosh / page_flip) |
| Episode-level cover transitions | `components/Transition.tsx` (`whip_pan`, `page_flip`, `torn_wipe`, `map_wipe`, `cloud_pass`, `stamp_cut`, `fade_black_200ms`, `hard_cut`, `match_cut`) | `meta.transitions[{t,type,dur_s?}]`; centred on the cut and hiding it. Bench: `TransitionsBench` |
| Posterized motion (Vox "on twos") | **`PosterizeTime`** | wrap map/graphic layers: `fps={12}` inside a 30 fps timeline |
| Chapter card (signature) | **`ArcadeProgress`** | رِواق = arcade. A row of pointed arches; the current chapter's arch draws in gold, past ones stay lit. Doubles as a progress map (open loop). ≤ 2 s, slow push built in. RTL: chapter 1 = right-most arch |
| Cards | the local `SlowPush` pattern (scale 1→1.04) | **Every static card needs a slow push**, or `pacing_qc` flags FROZEN |

Rules:
- No technique above **25 %** of runtime (`technique` column in `scene_map.csv`).
- Chapter cards ≤ 2 s.
- Visual change every 3–5 s.
- No shot is static for more than 5 s.
- A re-hook every 60–90 s (`rehook=1` rows).
- Motion is always motivated by the line being spoken.

Missing (todo): a GeoJSON vector-map path (D3-geo in Remotion).

## 4b. Focus FX v2 + Cards & Collage kit v2 (owner request 2026-12-08)

Owner: «في الحلقات الجاية طوّر نظام الفوكس أنيميشن للوثائقي بأسلوب احترافي، وزوّد البطاقات والعناصر والصور». Binding for every episode from E3 on. Rule of thumb: **lead the eye, don't just zoom.** Zooming makes the frame bigger; a focus move tells the viewer *where* to look, on the word.

Components live in `src/components/doc/Focus.tsx` and `Cards.tsx`. Bench: `FocusFXBench` (45 s, 9 beats, E2 assets). **Owner approved the bench 2026-12-08 («ممتاز»): this is the house style from E3 on.**

| Move | Component | Use when the VO… | Key props / rule |
|---|---|---|---|
| Rack focus / soft iris | `FocusPull` | names a person or object inside a crowded plate, or moves from one to another ("he… but the other…") | `stops[{at,x,y,rx,ry}]` (0..1 frame coords); `move` 0.9 s; outside: blur 9, dim .5, desat .75; camera leans toward focus; push ≤ 1.10 |
| Loupe | `Loupe` | reads a detail on a document, plate, map or painting ("look closely…") | `path[{at,x,y}]`, `mag` 2–2.4, `r` 180–220. **Needs a high-res source**: source px ≥ 1920·mag/1.0 across the area, or the lens shows mush |
| Detail lift | `DetailLift` | turns a small detail into the subject ("this pot… this seal… this signature") | `region{x,y,w,h}`, `to`, `scale` ~2.1; pencil frame + red thread keep it tied to its origin; plate defocuses behind; optional `note` ≤ 4 words |
| Pencil frame | `PencilFrame` | needs a mark without a HUD | gold/graphite, draw 0.5 s; never with text labels or IDs |
| Raking light | `LightSweep` | reveals or turns ("and then…"), or for a texture beat on a document | 1.4–1.8 s, opacity ≤ .45, `screen` blend |
| Dust in the beam | `DustMotes` | holds on a still plate > 3 s (atmosphere layer) | 25–40 motes; `beam` for window light |

| Card | Component | Content (never meta text) |
|---|---|---|
| Photo deal | `PhotoDeal` | 3–6 images dealt on the beat (gap .3–.45 s), then one comes forward and the rest defocus. Use for lists, places, "everywhere" lines |
| Portrait in the arch | `PortraitArch` | Name (Amiri) + years (Plex Mono, Latin digits) beside a portrait in the رِواق pointed-arch window: the series signature for people |
| Figure card | `FigureCard` | One number that counts up (Arabic digits), a unit line, an optional red hand note ≤ 4 words inside the card |
| Quote slip | `QuoteSlip` | A quote typed onto a torn strip; one stressed word gets the marker sweep after typing |
| Compare | `CompareCards` | Two prints and a gold divider; focus alternates on the beats ("in Istanbul… in London…") |
| Building blocks | `PhotoPrint`, `TapeStrip`, `PinHead`, `LaidPaper`, `PhotoBed` | Mounted prints, fasteners, grounds; cards always sit on laid paper or a defocused chapter photo |

**Density targets per episode** (checked at the Scene Map, Phase 2):
- **≥ 1 focus move per 20 s** of runtime (FocusPull / Loupe / DetailLift / ForensicKenBurns + HandCircle). Never two of the same move back-to-back.
- **≥ 1 card per 40 s** (any type above, plus RedTimeline / MapRegion). Rotate card types; the same card type is never adjacent.
- **≥ 8 distinct images per minute** on average (count prints inside PhotoDeal/CompareCards). Plan the AI/archive batch for it in Phase 1.
- **Every shot has ≥ 3 layers**: ground (plate or paper), subject, and one living element (annotation, dust, light, fastener, slow parallax), plus FilmLook.
- Technique cap still applies: none above 25 % of runtime; `FocusPull` ≤ 15 %.
- One soft SFX per focus move at most (paper lift, glass slide, pencil scratch). Many moves get none.
- Still banned: tags, case HUD, evidence numbers, file IDs, meta captions, AI labels in frame.


Bench compositions (not episodes): `DocToolkitDemo` (24 s), `BrandV2Bench` (11 s: hand note + typewriter date → WhipPan → PageFlip → ArcadeProgress), `TransitionsBench` (12 s: every cover transition).

---

## 5. Tools (scripts) and how to use them

Environment:
- Audio tools need `numpy` and an ffmpeg **with audio filters**. Remotion's bundled ffmpeg has none.
- Set `FFMPEG=/path/to/ffmpeg`.
- On the sandbox: `python -m venv /tmp/venv && /tmp/venv/bin/pip install numpy pillow imageio-ffmpeg`, then symlink the imageio binary to `/tmp/ffmpeg`.

| Script | Purpose | Command |
|---|---|---|
| `scripts/audio_profile.py` | Profile a music/SFX folder: LUFS/LRA/TP, BPM ×2, centroid, 2–4 kHz share, vibrato (sung-voice) score, energy curve, category | `FFMPEG=… python scripts/audio_profile.py <folder> <out_prefix>` (skips files > `MAX_MB`=60) |
| `scripts/cue_align.py` | VO + script → cue sheet (n, start, end, text, confidence) + `subtitles_ar.srt`, with no ASR | `FFMPEG=… python scripts/cue_align.py vo.wav script.md OUT [--noise -30] [--min-pause 0.15] [--anchors anchors.csv]` |
| `scripts/cue_merge.py` | Merge per-stem cue_align outputs → one cue sheet mapped to script line + tag + visual_beats, and an Arabic SRT | `python scripts/cue_merge.py SCRIPT.md MANIFEST.json OUT_DIR [--strip-harakat-srt]` |
| `scripts/scene_map_build.py` | Per-line Scene Plan (`TECH | ASSETS | visual | SFX | ON-SCREEN`) + cue sheet → timed Scene Map (shots cut on VO pauses) + QC: shot ≤ 5 s, technique ≤ 25 %, AI label, assets known/not rejected, ≤ 1 SFX per shot from the pack, re-hook ≤ 90 s | `python scripts/scene_map_build.py plan.txt cue_sheet.json assets.csv sfx_pack_v2.csv music_plan.json OUT [--end S]` (E1 example: `episode/E1_GHOST_ARMY/phase2/`) |
| `scripts/mix_doc.py` | 3-layer documentary mix from `mix_plan.json` → stems + master + report | `FFMPEG=… python scripts/mix_doc.py plan.json` |
| `scripts/pacing_qc.py` | Render QC: gaps > 5 s, frozen ≥ 1.5 s, loudness, first-3-s; scene-map rules | `FFMPEG=… python scripts/pacing_qc.py video.mp4 report.md [--scene-map scene_map.csv]` |
| `scripts/asset_qc.py` | Assets CSV pre-flight: licence/source, AI label, effective resolution vs zoom, baked letterbox, file names | `python scripts/asset_qc.py assets.csv ASSET_ROOT [report.md]` |
| `scripts/ref_analyze.py` | Reference video: contact sheet, cuts, shot stats, motion curve | `FFMPEG=… python scripts/ref_analyze.py ref.mp4 OUT` |
| `scripts/doclib.py` | Shared helpers (decode, loudness, silences, scene cuts) | — |

Templates are in `templates/`: `assets.csv`, `scene_map.csv`, `anchors.csv`, `mix_plan.json`.

### 5.1 cue_align: the review loop
1. Run without anchors. Open `cue_sheet.csv` and listen to every **scene-start** row (±1 s).
2. Where a start is wrong, write `n,start` into `anchors.csv` with the start you heard.
3. Re-run with `--anchors`. Anchored rows become HIGH, and the DP re-solves only between anchors.
4. **Re-listen after every re-run.** One anchor can push the error into the next region.

**Validation** (Baghdad VO, 141 sentences, 9:24; truth = hand-timed scene starts):

| method | scene starts within 0.6 s | median err | max err |
|---|---|---|---|
| old greedy | 13/26 | — | — |
| segmental DP (default) | **20/26** | 0.28 s | 2.45 s |
| DP + 3 anchors | **23/26** | — | — |

- Runtime ≈ 0.5 s.
- Defaults: −30 dB, 0.15 s. Tested and worse: −35 dB with 0.25 s, and min-pause 0.3.

### 5.2 mix_doc: what it guarantees
- VO is normalised to −16 LUFS.
- Each bed is level-matched on a 30-s excerpt so it sits at `bed_lufs` (−27; allowed −24…−31) **under** the voice.
- Ducking is deterministic from VO silences (120 ms attack, 450 ms release). The bed rises by `duck_db` (6–12) only in gaps longer than `gap_min_s`.
- 3 kHz EQ dip (−3.5 dB, Q1) on the music bus.
- Pre-reveal holes (`silences`) cut the music and ambience; the reveal hit is a separate SFX cue.
- Whoosh starts `lead_ms` (15) before the cut.
- Warns on more than one SFX per event.
- Two-pass loudnorm to −14 / −1.5 dBTP, 48 kHz 24-bit.

Validation (120 s VO, 2 beds, ambience, whoosh + impact, one 0.8 s hole):
- integrated −14.0 LUFS, TP −1.5, LRA 1.7;
- bed under VO in 30-s windows: −27.1 / −27.1 / −27.6 / −25.1;
- all checks PASS; ≈ 15 s runtime.

Guard: the bed is measured **on VO-active samples after the master gain**. v1 measured the whole stem and was 2 dB too loud. Do not revert.

### 5.3 pacing_qc: validation
On `DocToolkitDemo`:
- 5 hard cuts + 11 soft events, average 1.71 s between visual changes;
- RED 0 · WARN 0 · FROZEN 0 (after `SlowPush` on the end card; before: 1);
- I −13.8 / TP −1.5 / 48 kHz PASS;
- 6 techniques at 16.7 % each;
- it correctly flagged an unlabelled AI row.

### 5.4 asset_qc: validation
On Baghdad assets:
- it caught `img10` (12 % baked letterbox top and bottom), an AI image without the label, and the 1376 px AI images (FAIL at zoom 1.06: they need ≈ 2035 px effective);
- the 1969 px manuscript at zoom 1.10 → WARN (soft upscale 1.07×).

**Lesson:** generate or upscale AI stills to ≥ 2048 px on the long side, and crop letterbox bars before use.

---

## 6. Music rules + library verdicts

**Spec:**
- Energy curve: immediate tension at the open → narrative → reveal → reflective outro.
- Change the bed per chapter.
- BPM guide: 60–80 reflective · 90–110 narrative · 120–140 tension (check half-time).
- Bed −24…−31 LUFS under voice (30-s measurement), duck 6–12 dB, 2–4 kHz dip.
- Silence 0.5–1 s before reveals, then a hit.
- Raise the bed only in VO gaps.
- The outro reprises the opening theme quieter, with a clean fade.
- **Instrumental only under VO.**
- Every track is logged with its licence link (`MUSIC_LICENSE_REGISTER` on Drive).

Full measured catalogue: `audio_library.csv` (36 files: metrics + `role`, `verdict`, `use_for`, `license_note`). BPM is a heuristic; confirm by ear.

| Verdict | Tracks |
|---|---|
| **USE** | Sinister Cathedral (cold open / theme; almost no 2–4 kHz) · A Hand In The Dark (investigation) · Dark Tranquility (reflective-dark; pick a steady section, LRA 15) · Medieval Astrology (steady narrative) · Humoresque (reflective outro) · 12 Mornings (warm; **CC BY 4.0, credit «Music by Audionautix.com»**) |
| **USE WITH CARE** | Sinister (heavy beat) · Warzone (battle, loudest, short doses) |
| **GAPS ONLY** | Eternal Frozen Echo (highest 2–4 kHz share → masks the voice) |
| **REJECT UNDER VO (sung)** | Down East Ives · Ich Stand In Dunklen Traumen · Laue Sommernacht · Morgen! · Porgi Amor (Mozart aria) · Warun wilst · Was will die einsame Thrane |
| **AVOID (tone)** | Sloppy Clav (funk) · Street Rhapsody (hip-hop; modern episodes only) |

Licence status for every YouTube Audio Library track is `NOT_VERIFIED` until the owner logs each track's attribution type and link.

## 7. SFX rules + library verdicts

**Spec:**
- 3 layers: music · spot SFX · ambience.
- Whoosh: starts 10–20 ms before the cut, 400–500 ms long, −18…−12 dBFS peak.
- Risers 1–3 s into reveals; impact/stamp on hits.
- Material sounds: paper, typewriter, ink, quill.
- At most **1 SFX per event**.
- The brand forbids loud or cartoon effects.

| Verdict | Files |
|---|---|
| USE (ambience) | Daytime Forest Bonfire ×4 (camps, sieges, hearths; −38…−44 LUFS) · Factory Background (industrial era) |
| NICHE | Woodpecker ×3 (forest detail; very quiet, needs +25 dB) |
| AVOID | Car Drive By ×2, Truck ×2 (modern) |
| REJECT | Cartoon Metal Thunk · Straw Squeak ×3 · Wooden Train Whistle · Xylophone Tip Toe |

**Gap → now covered by `scripts/sfx_forge.py` (SFX pack v2, procedural, original work, no licence limits).**

```bash
/tmp/venv/bin/python scripts/sfx_forge.py OUT_DIR            # all 35 sounds + sfx_pack_v2.csv (~12 s)
/tmp/venv/bin/python scripts/sfx_forge.py OUT_DIR --only whoosh_air_01,riser_2s
/tmp/venv/bin/python scripts/sfx_forge.py --list
```

| Family | Files | Notes |
|---|---|---|
| Whoosh | whoosh_air_01–03, whoosh_deep_01–02 (0.64–0.72 s) | start 10–20 ms before the cut, place at −18…−12 dB |
| Riser / swell | riser_1s/2s/3s, reverse_swell_1s | ends exactly at the file end → align the end to the reveal |
| Impact | impact_soft_low, impact_soft_bright, impact_distant_boom | after the 0.5–1 s silence before a reveal |
| Stamp | stamp_hit_01–03 (0.6 s) | with `StampHit` / `stamp_cut` |
| Paper | paper_rustle_short/long, paper_tear_01–02, page_flip_01–02 | with `TornPaperInsert`, `PageFlip` |
| Typewriter / quill | typewriter_short/long/line_bell, carriage_return_bell, quill_scratch_01–02 | with `TypewriterText`, `HandNote` |
| Tension | heartbeat_62bpm, bell_toll_low, drone_tension_low (≈ −21 LUFS) | sparingly; never under dense VO |
| Ambience loops | amb_projector, amb_wind_desert, amb_wind_mountain, amb_river, amb_night_crickets (≈ −27…−29 LUFS, seamless) | the third layer, −30…−40 dB under the VO |

Output: 48 kHz / 24-bit stereo; spot SFX peak −3 dBFS. Every file starts and ends at zero (DC removed by a 20 Hz high-pass, then re-faded). Loops are filtered circularly so the seam stays seamless. QC: `sfx_forge` writes `sfx_pack_v2.csv` (file, category, duration, peak, use, format, licence). The catalogue is mirrored in `docs/skills/riwaq-documentary/sfx_pack_v2.csv` (WAVs are gitignored: regenerate them, or take them from Drive `SFX_PACK_V2`).

**Still needs recorded sources** (procedural synthesis cannot sound real here): crowds and walla, horses, battle and metal, market, real weather. Use **CC0 or royalty-free sources only** and log each file in `assets.csv` with its URL and licence. The curated list is in `docs/skills/riwaq-documentary/free_sfx_sources.md`. curl is blocked in the sandbox, so the owner downloads the files and uploads them to Drive.

## 8. Pacing, opening, text

- **Frame 0** = the strongest image. **Line 1** = the strongest fact. No logo, title or greeting before it.
- Visual change every 3–5 s; vary the rhythm (2.5 s cut sequences, 5 s holds on a revelation, which still move).
- Re-hook every 60–90 s: a question, a counter-fact, a "but…".
- **A cut is only a visual change if it *looks* different** (E1 rough cut v1, 2026-12-06: 22 RED gaps despite a cut every 3.8 s). Two adjacent dark designs (ink kinetic type → ink timeline → ink slate) read as one shot to the eye *and* to `pacing_qc`. Rules:
  - alternate the ground (paper ↔ ink) between adjacent graphic shots;
  - any designed shot > 4.2 s gets an internal beat: a mid-shot punch-in (×1.14), a zoom onto the lit element, or a new annotation;
  - repeated layouts (signature lanes, placeholders) must change framing, not just colour.
  - Reference implementation: `src/compositions/E1RoughCut.tsx` (`alt`, `punch`). Scene Map → video: `scripts/scene_map_build.py` → `E1RoughCut` (reads `scene_map.json` directly).
- On-screen text stays short: ≤ 6 words for a title, ≤ 12 for a quote line. Keep it inside the caption safe area (y 880–980) and away from the top-centre watermark.
- AI images always carry «إعادة تصوّر» on screen and `kind=ai` in the assets CSV. They are never presented as archive.

- **No next-episode promise (owner decision 2026-12-08: «لا توعد بأي حلقة»).** Never tease, name or promise a next episode in the VO, the on-screen text or the end screen. Close on the episode's own last line, then run a music-only end screen (opening-theme reprise, 5–20 s) with the channel mark only. Mentioning a future topic is allowed only in the YouTube description, if the owner asks for it.

## 9. Brand 2.0: conflicts resolved (owner decision 2026-12-04)

| Brief | Old brand v1 | **Brand 2.0 (in `data/brand.json`)** |
|---|---|---|
| Film grain ~30 % overlay | grain .12, vignette .18 | **grain 0.30 overlay**, vignette 0.22, sepia archive layer (multiply 15–35 %) |
| Motivated transitions | hard_cut / fade_black only; whip forbidden | hard_cut, match_cut, map_wipe, cloud_pass, torn_wipe, page_flip, stamp_cut, **whip_pan**; each needs a motive (`transition_rules`); no default dip-to-black |
| No logo at start | sonic logo at open | sonic logo **after the hook** (≈ 0:20–0:40) or end only |
| Red accent | none | seal_red #B23A2E, ≤ 3 % of frame, never text on ink_deep |
| Ken Burns to the detail | 1.00→1.06 | 1.00→1.06 default; **forensic push ≤ 1.10**; reach details by a crop cut-in |
| Handwritten notes / typewriter | Amiri + Plex Sans only | + **Aref Ruqaa** (hand, ≤ 4 words) + **IBM Plex Mono** (dates), OFL, self-hosted in `public/fonts/` |
| Chapter cards | — | **ArcadeProgress** signature card, ≤ 2 s |

Further evolution: the agent may propose and apply identity changes on expert judgement (owner mandate). Record each change in `docs/BRAND_CHANGELOG.md` with a reason, and show a still or bench before rolling it into an episode.

## 9b. Competitor and technique watch (standing duty)

Run `docs/skills/riwaq-documentary/competitor_watch.md` at **every Phase 0** and **monthly**. Log the findings and move what's learned into this skill, the brand or the components.

## 10. Render recipe (sandbox)

```bash
npm ci
# Chromium (remotion browser ensure fails on TLS here)
mkdir -p /tmp/chr && cd /tmp/chr && npm i @sparticuz/chromium
node -e "import('@sparticuz/chromium').then(async c=>console.log(await c.default.executablePath()))"  # -> /tmp/chromium
# unpack al2023.tar.br libs to /tmp/al, then:
export LD_LIBRARY_PATH=/tmp/al/lib:/tmp
npx remotion still  src/index.ts <Comp> out.png --frame=N --browser-executable=/tmp/chromium
npx remotion render src/index.ts <Comp> out.mp4 --browser-executable=/tmp/chromium --scale=0.5 --concurrency=2   # rough cut
# mux the master mix
$FFMPEG -i out.mp4 -i mix/mix_master_48k.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 320k -ar 48000 final.mp4
```

- Benchmark: 24 s at scale 0.5 renders in ≈ 54 s with 2 workers.
- Remotion writes yuvj420p; re-encode to yuv420p for delivery if needed.

## 11. Deliverables checklist

1. Final video, 1920×1080, `READY_FOR_REVIEW`.
2. Editable project: composition + props JSON + stems.
3. Cue sheet (csv/json).
4. `assets.csv` (asset_qc clean).
5. `subtitles_ar.srt`.
6. Phase 0 report + Style Bible.
7. 3 thumbnail candidates.
8. `mix_report.json` + `pacing_qc.md`.
9. Music and SFX licence log.

**Delivery rule (owner, 2026-12-14):** every reply that hands over work must, in the **same reply**:
- upload the deliverables to Dropbox (`/Riwaq/<EP>/…`) or Drive;
- list **every uploaded file with its link** as an inventory/checklist (path · size · link), plus a storage summary, so the owner knows what is in his space;
- name what is shown in the reply (stills, clips, sources) by link, not just by repo path.
Keep an `UPLOAD_INVENTORY` file in the episode folder up to date and upload it too.

**Reject if:**
- any shot is static for more than 5 s;
- a logo or title comes first;
- a scene does not match its sentence;
- there is sung music under the VO;
- levels are out of spec;
- an AI image is presented as archive;
- an asset is unlicensed;
- a reference is copied;
- the episode reuses the template of a previous one.


### §9 Phase 4 lessons (E1, 2026-12-06)
- **No flat grounds, ever.** Designed shots sit on a chapter photo backdrop (blur 6, sepia .55, brightness ~.42) or on an evidence board/desk with a torn paper sheet; gradients only as an overlay. The owner rejected text on a solid ink fill.
- **Music per scene, not per chapter.** Map 15–25 segments to dramatic beats; one leitmotif across hook → payoff → outro. `scripts/score_forge.py` (original, no licence risk) + library only where a track fits the scene better. Run a phone check: mono, 300 Hz–8 kHz, VO-over-bed on speech windows (target median ≥ 15 dB; trim bright piano moods −3 dB).
- **Series device: «تحقيق مستمر» is FELT, not shown** (owner correction). Never take a mood brief literally. The final carries NO explanatory labels: no case HUD, evidence numbers, file IDs, meta stamps («قيد التحقيق»), open-question scraps, or meta captions («ليست وثيقة أرشيفية», «نص مقتبس»). Build the feeling through texture: evidence board/desk world, folder chapter cards (≤1.5 s, «الفصل n» only), red string, pinned chips, illegible pencil scraps, clipped torn photos, forensic push-ins, the score. Diegetic stamps that belong to the story («خطأ», DECLASSIFIED, dates) are fine. Tags that only prove the work belong in review previews, never in the final. Rotate 5 collage variants so no two adjacent shots share one.
- **AI disclosure lives on the platform, not in the frame.** No «إعادة تصور · AI» tags in the final video or thumbnails: set YouTube's "altered or synthetic content" and add a description line; log every AI image as «إعادة تصور» in the assets CSV.
- **Fixes after the master render:** re-render only the affected frame ranges (`--frames=a-b --muted`), splice with a concat filter, keep the audio stream (`-c:a copy`).
- **Delivery:** the connector upload cap is 100 MB and uploads.github.com is blocked → 720p review copy (~760 kbps) + stream-copied 1080p parts (`-f segment -segment_time 115`).
