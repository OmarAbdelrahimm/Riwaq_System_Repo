import React from "react";
import { AbsoluteFill, Audio, Img, Sequence, interpolate, random, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThemeProvider, useTheme } from "../engine/theme";
import type { Brand } from "../engine/types";
import {
  FilmLook, ForensicKenBurns, HandCircle, HandNote, TypewriterText, RedTimeline, prog, DOC_EASE, src, jit,
  FocusPull, Loupe, DetailLift, DustMotes, PhotoDeal, PhotoPrint, FigureCard, QuoteSlip, CompareCards, PhotoBed, LaidPaper,
  ShockBoard, DotGrid, RadialSessions, ReelDeck, BigStat,
} from "../components/doc";
import { TwoTracks, StepsCard, VersionsBars, TranscriptPages, AdSlip, TapeSplice, type TrackMode } from "../components/doc/Tape";
import shotsJson from "../../episode/THE_OBEDIENCE_TAPES/phase2/scene_map.json";
import cuesJson from "../../episode/THE_OBEDIENCE_TAPES/phase1/cue_sheet.json";

/**
 * E3 v4 PREMIUM REVIEW (2026-12-15) — independent copy of E3Final.tsx (v3 stays frozen on v3_snapshot/scene_map.json).
 * v4.1 (2026-12-16): no years / no % on the versions card, «مشهد تمثيلي» on first appearance only, L52/L55/L74 re-voiced.
 * v4 changes: L52 + L74 re-voiced (voice-03) → new clock (VO 821.933 s); 05:01 versions card (wall-pounding 1963 vs
 * audible protests 1974); version label on the 75→330 V ladder; KT «لا» revealed on the spoken word; empty steps card →
 * numbered slots; versions bars drawn fast; anchored hand notes; minimal disclosure tags (illustrative graphics /
 * re-enacted scenes) — owner brief v4 §4 «label re-enactments and illustrative waveforms where they could mislead».
 * E3 «ماذا تقول الأشرطة؟ ميلغرام بعد 65 عامًا» — rough cut → final composition.
 * Driven 1:1 by episode/THE_OBEDIENCE_TAPES/phase2/scene_map.json (scene_plan_E3.txt → scripts/scene_map_build.py).
 * Every shot's `visual` starts with a directive «[kind key=value … flags]»; this file only dispatches on it.
 * House style (owner 2026-12-08): Focus FX v2 + Cards kit; laid paper or a blurred photo bed behind every text
 * (never a flat dark fill); signature «المساران» (TwoTracks) + TapeSplice as the only motivated transition.
 * Owner rules: no tags/HUD/stamps/AI labels on screen; no next-episode promise; end screen = music only.
 * Never: Eichmann's face/voice, Yale audio, re-enacted screams, Nazi symbols, AI likeness of real people.
 */

export interface Shot {
  shot_id: string; chapter: string; script_line: number; tag: string; start: number; end: number; dur: number;
  technique: string; assets: string; visual: string; sfx: string; on_screen: string; music: string; vo_text: string;
  i?: number;
}
const SHOTS_RAW = shotsJson as unknown as Shot[];
export const E3V4_VO_END_S = 826.651; // VO v4.1 (L30 + L52 + L55 + L74 re-voiced, voice-03)
export const E3V4_DURATION_S = E3V4_VO_END_S + 15; // + music-only end screen
const E3_VO_END_S = E3V4_VO_END_S, E3_DURATION_S = E3V4_DURATION_S;
const CUES = cuesJson as unknown as { start: number; end: number; text: string; script_line: number }[];

const P = "projects/THE_OBEDIENCE_TAPES/";
/** AI reconstructions (2560 px upscales). ready=false → not generated yet; the fallback renders until it exists. */
const AI: Record<string, { f: string; ready: boolean; fb?: string }> = {
  R01: { f: "R01_lab_1961_teacher_hand", ready: true }, R02: { f: "R02_yale_gothic_hall_1961_dusk", ready: true },
  R03: { f: "R03_learner_chair_straps_1961", ready: true }, R04: { f: "R04_experimenter_grey_coat_back", ready: true },
  R05: { f: "R05_rigged_lottery_slips_hands", ready: true }, R07: { f: "R07_bridgeport_rented_office_1962", ready: true },
  R08: { f: "R08_archive_boxes_tape_reels", ready: true }, R09: { f: "R09_buenos_aires_1957_living_room_recorder", ready: true },
  R10: { f: "R10_typed_report_1962_desk", ready: true }, R11: { f: "R11_participant_letters_pile", ready: true },
  R14: { f: "R14_2026_listening_desk", ready: true },
  R15: { f: "R15_empty_glass_booth_courtroom_1961", ready: true }, R16: { f: "R16_courtroom_press_gallery_1961", ready: true },
  R17: { f: "R17_trial_transcripts_headphones", ready: true }, R18: { f: "R18_shock_generator_switch_row_macro", ready: true },
  R19: { f: "R19_experimenter_clipboard_stopwatch", ready: true }, R20: { f: "R20_newspaper_classifieds_pen_1961", ready: true },
  R21: { f: "R21_wall_intercom_speaker_lab", ready: true }, R22: { f: "R22_historian_desk_transcripts_2011", ready: true },
  R23: { f: "R23_empty_lab_spring_1962_covered_machine", ready: true }, R24: { f: "R24_waiting_corridor_volunteers_1961", ready: true },
  // batch 2 (density) — generated 2026-12-14
  R25: { f: "R25_nuremberg_dock_headphones_1945", ready: true }, R26: { f: "R26_interpreters_booth_1961", ready: true }, R27: { f: "R27_lab_greeting_hands_1961", ready: true }, R28: { f: "R28_teacher_reading_word_list_mic", ready: true }, R29: { f: "R29_psychiatrists_questionnaires_table_1960s", ready: true }, R30: { f: "R30_coding_sheet_headphones_2026", ready: true }, R31: { f: "R31_learner_room_door_window_light", ready: true }, R32: { f: "R32_hand_gripping_desk_tension", ready: true }, R33: { f: "R33_box_of_tape_reels_1957", ready: true }, R34: { f: "R34_modern_lab_replica_box", ready: true },
};
/** Pexels thumbnails (≈500–1125 px): prints / deal / compare only — never full-frame, never under a Loupe */
const STOCK: Record<string, { f: string; aspect: number }> = {
  P01: { f: "P01_pexels_35269028_reel_recorder_wood", aspect: 500 / 334 }, P02: { f: "P02_pexels_10899731_audio_reels_close", aspect: 1000 / 750 },
  P03: { f: "P03_pexels_8197364_tape_recorder_studio", aspect: 1125 / 750 }, P04: { f: "P04_pexels_14543171_reel_recorder_controls", aspect: 500 / 333 },
  P05: { f: "P05_pexels_92066_reel_recorder_portrait", aspect: 500 / 750 }, P06: { f: "P06_pexels_3587496_headphones_mic", aspect: 500 / 811 },
  P07: { f: "P07_pexels_8872667_archive_shelves", aspect: 500 / 750 }, P08: { f: "P08_pexels_1186851_pocket_stopwatch_dark", aspect: 500 / 333 },
  P09: { f: "P09_pexels_5505718_newspaper_stack", aspect: 1125 / 750 },
};
const aiId = (id: string) => (AI[id] && !AI[id].ready && AI[id].fb ? AI[id].fb! : id);
const fileOf = (id: string) => {
  if (STOCK[id]) return `${P}stock/${STOCK[id].f}.jpg`;
  const a = AI[aiId(id)] ?? AI.R01;
  return `${P}ai/${a.f}_up.jpg`;
};
const isStock = (id: string) => !!STOCK[id];
const isImg = (id: string) => !!AI[id] || !!STOCK[id];
/** chapter photo beds (blurred + graded) for text / graphics shots */
const BED: Record<string, string[]> = {
  "00_intro": ["R01", "R04", "R14"], "01_jerusalem": ["R15", "R16", "R17"], "02_yale": ["R01", "R03", "R04"], "03_archive": ["R08", "R10", "R22"],
  "04_tapes": ["R14", "R08", "R18"], "05_sassen": ["R09", "R15", "R22"], "06_verdict": ["R23", "R01", "R14"],
};
const SHOTS: Shot[] = SHOTS_RAW.map((s, i) => ({ ...s, i }));

/* ───────── directive parsing ───────── */
type Dir = { kind: string; a: Record<string, string>; flags: Set<string> };
const dirOf = (s: Shot): Dir => {
  const m = s.visual.match(/^\[([^\]]+)\]/);
  const toks = (m ? m[1] : "kt").trim().split(/\s+/);
  const a: Record<string, string> = {}, flags = new Set<string>();
  for (const t of toks.slice(1)) { const k = t.indexOf("="); if (k > 0) a[t.slice(0, k)] = t.slice(k + 1); else flags.add(t); }
  return { kind: toks[0], a, flags };
};
const num = (d: Dir, k: string, def: number) => (d.a[k] !== undefined ? Number(d.a[k]) : def);
const clean = (t: string) => (t === "-" ? "" : t.replace(/«?إعادة تصور»?/g, "").trim());
const assetsOf = (s: Shot) => s.assets.split("+").filter(Boolean);
const imgsOf = (s: Shot) => assetsOf(s).filter(isImg);
const has = (s: Shot, ...k: string[]) => k.some((w) => s.visual.includes(w));
const bedOf = (s: Shot) => {
  const m = s.visual.match(/\((R\d\d)\)/);
  if (m) return fileOf(m[1]);
  const l = BED[s.chapter] ?? ["R01"];
  return fileOf(l[(s.i ?? 0) % l.length]);
};
const paperFirst = (s: Shot) => has(s, "laid paper") || (!/\(R\d\d\)/.test(s.visual) && (s.i ?? 0) % 2 === 0);

/* ───────── grounds ───────── */
const Bed: React.FC<{ s: Shot; light?: number }> = ({ s, light = 0.42 }) => <PhotoBed image={bedOf(s)} dur={s.dur} light={light} seed={"bed" + s.shot_id} />;
const Paper: React.FC<{ s: Shot; tone?: number; children?: React.ReactNode }> = ({ s, tone = 0, children }) => (
  <LaidPaper seed={"lp" + s.shot_id} dur={s.dur} tone={tone}>{children}</LaidPaper>
);
const Living: React.FC<{ s: Shot; beam?: boolean }> = ({ s, beam = false }) => <DustMotes seed={"dm" + s.shot_id} count={beam ? 34 : 18} opacity={beam ? 0.5 : 0.3} beam={beam} />;

/** paper strip with typed text (dates, places, names) — part of the collage, never a HUD */
const PaperSlip: React.FC<{ text: string; x?: number; y?: number; at?: number; size?: number; rot?: number }> = ({ text, x = 90, y = 830, at = 0.5, size = 38, rot = -1.5 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const a = prog(frame, fps, at, at + 0.35, DOC_EASE);
  if (!text) return null;
  return (
    <div style={{ position: "absolute", right: x, top: y, transform: `rotate(${rot}deg) translateY(${(1 - a) * 30}px)`, opacity: a, padding: "12px 26px", background: "linear-gradient(175deg,#f5ecd8,#e9dcbf)", boxShadow: "0 10px 22px rgba(0,0,0,.45)", direction: "rtl" }}>
      <TypewriterText text={text} at={at + 0.1} cps={24} size={size} font="body" cursor={false} />
    </div>
  );
};

/* ───────── image shots ───────── */
const KBShot: React.FC<{ s: Shot; d: Dir }> = ({ s, d }) => {
  const id = imgsOf(s)[0] ?? "R01";
  return (
    <AbsoluteFill>
      <ForensicKenBurns image={fileOf(id)} dur={s.dur} focus={{ x: num(d, "fx", 0.5), y: num(d, "fy", 0.5) }} zoom={Math.min(1.2, num(d, "z", 1.1))} startZoom={1.0} />
      <Living s={s} />
      <PaperSlip text={clean(s.on_screen)} />
    </AbsoluteFill>
  );
};
/** pseudo-2.5D plate: a foreground slice moves faster than the plate, a shadow band drifts against it */
const PXShot: React.FC<{ s: Shot; d: Dir }> = ({ s, d }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = prog(frame, fps, 0, Math.max(1, s.dur), (t) => t);
  const dir = d.a.dir === "r" ? -1 : 1;
  const f = fileOf(imgsOf(s)[0] ?? "R01");
  const base: React.CSSProperties = { position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", transformOrigin: "50% 45%" };
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: "#120f0c" }}>
      <Img src={src(f)} style={{ ...base, transform: `scale(${1.03 + 0.04 * p}) translateX(${dir * (p - 0.5) * 26}px)`, filter: "contrast(1.04) saturate(.9)" }} />
      <Img src={src(f)} style={{ ...base, clipPath: "inset(66% 0 0 0)", transform: `scale(${1.08 + 0.06 * p}) translateX(${dir * (p - 0.5) * 74}px)`, filter: "contrast(1.04) saturate(.9) blur(.6px)" }} />
      <AbsoluteFill style={{ background: "linear-gradient(0deg, rgba(18,14,10,.55) 0%, rgba(18,14,10,0) 34%)", transform: `translateX(${-dir * (p - 0.5) * 110}px) scale(1.2)` }} />
      <Living s={s} beam={s.chapter === "06_verdict" || s.chapter === "03_archive"} />
      <PaperSlip text={clean(s.on_screen)} />
    </AbsoluteFill>
  );
};
const FPShot: React.FC<{ s: Shot; d: Dir }> = ({ s, d }) => {
  const id = imgsOf(s)[0] ?? "R01";
  const stops = [{ at: 0.35, x: num(d, "x", 0.5), y: num(d, "y", 0.5), rx: 0.15, ry: 0.24 }];
  if (d.a.x2) stops.push({ at: Math.max(1.4, s.dur * 0.55), x: num(d, "x2", 0.5), y: num(d, "y2", 0.5), rx: 0.15, ry: 0.24 });
  return (
    <AbsoluteFill>
      <FocusPull image={fileOf(id)} dur={s.dur} stops={stops} dim={0.45} blur={8} />
      <Living s={s} />
      <PaperSlip text={clean(s.on_screen)} />
    </AbsoluteFill>
  );
};
const LoupeShot: React.FC<{ s: Shot; d: Dir }> = ({ s, d }) => {
  const id = imgsOf(s)[0] ?? "R01";
  if (isStock(id)) return <FPShot s={s} d={d} />; // never magnify a thumbnail
  return (
    <AbsoluteFill>
      <Loupe image={fileOf(id)} dur={s.dur} mag={1.7} r={190} path={[{ at: 0.3, x: num(d, "x", 0.45), y: num(d, "y", 0.5) }, { at: Math.max(0.8, s.dur - 0.4), x: num(d, "x2", 0.55), y: num(d, "y2", 0.5) }]} />
      <PaperSlip text={clean(s.on_screen)} />
    </AbsoluteFill>
  );
};
const LiftShot: React.FC<{ s: Shot; d: Dir }> = ({ s, d }) => {
  const id = imgsOf(s)[0] ?? "R01";
  const on = clean(s.on_screen);
  return (
    <AbsoluteFill>
      <DetailLift image={fileOf(id)} dur={s.dur} region={{ x: num(d, "x", 0.3), y: num(d, "y", 0.3), w: num(d, "w", 0.35), h: num(d, "h", 0.35) }} at={0.5} note={on && on.split(/\s+/).length <= 4 ? on : undefined} seed={"dl" + s.shot_id} />
      <Living s={s} />
    </AbsoluteFill>
  );
};
const HandShot: React.FC<{ s: Shot; d: Dir }> = ({ s, d }) => {
  const id = imgsOf(s)[0];
  const on = clean(s.on_screen);
  const x = num(d, "x", 1450), y = num(d, "y", 300);
  const inner = id ? (
    <ForensicKenBurns image={fileOf(id)} dur={s.dur} focus={{ x: 0.5, y: 0.5 }} zoom={1.06} startZoom={1.0} />
  ) : null;
  return (
    <AbsoluteFill>
      {inner ?? (assetsOf(s).includes("B06") ? <Paper s={s}><StepsCard hi={5} mode="hold" dur={s.dur} /></Paper> : <Paper s={s}><TwoTracks mode="overlap" dur={s.dur} /></Paper>)}
      {id && <AbsoluteFill style={{ background: "radial-gradient(ellipse at 75% 30%, rgba(20,16,12,.45) 0%, rgba(20,16,12,0) 55%)" }} />}
      {on && <HandNote text={on} x={x} y={y} at={0.45} size={on.length > 14 ? 54 : 66} rotate={-4} colorKey={id ? "gold_light" : "seal_red"} seed={"hn" + s.shot_id} />}
    </AbsoluteFill>
  );
};
const CircleShot: React.FC<{ s: Shot; d: Dir }> = ({ s, d }) => {
  const id = imgsOf(s)[0] ?? "R01";
  const on = clean(s.on_screen);
  const cx = num(d, "x", 960), cy = num(d, "y", 540), r = num(d, "r", 240);
  return (
    <AbsoluteFill>
      <ForensicKenBurns image={fileOf(id)} dur={s.dur} focus={{ x: cx / 1920, y: cy / 1080 }} zoom={1.05} startZoom={1.0} />
      <HandCircle cx={cx} cy={cy} rx={r} ry={r * 0.7} at={0.4} stroke={8} colorKey="seal_red" seed={"hc" + s.shot_id} />
      {on && <HandNote text={on} x={Math.min(1800, cx + r + 380)} y={Math.max(160, cy - r * 0.7 - 30)} at={0.9} size={60} colorKey="seal_red" seed={"hcn" + s.shot_id} />}
    </AbsoluteFill>
  );
};
const DealShot: React.FC<{ s: Shot }> = ({ s }) => (
  <PhotoDeal dur={s.dur} images={imgsOf(s).map(fileOf)} gap={0.35} focusIndex={imgsOf(s).length - 1} focusAt={Math.max(1.6, s.dur * 0.6)} seed={"pd" + s.shot_id} ground={<Paper s={s} tone={0.4} />} />
);
const PrintsShot: React.FC<{ s: Shot }> = ({ s }) => {
  const ids = imgsOf(s);
  const on = clean(s.on_screen);
  const fit = (id: string, maxW: number, maxH: number) => {
    const ar = STOCK[id]?.aspect ?? 1.79;
    let w = maxW, h = w / ar;
    if (h > maxH) { h = maxH; w = h * ar; }
    return { w: Math.round(w), h: Math.round(h) };
  };
  return (
    <Paper s={s} tone={0.3}>
      {ids.length === 1 ? (
        (() => { const z = fit(ids[0], 760, 600); return <PhotoPrint image={fileOf(ids[0])} x={960} y={500} w={z.w} h={z.h} rot={-2.5} at={0.15} filter="sepia(.25) contrast(1.03)" />; })()
      ) : (
        ids.slice(0, 2).map((id, k) => { const z = fit(id, k ? 460 : 620, 560); return <PhotoPrint key={id} image={fileOf(id)} x={k ? 1340 : 700} y={500 + k * 40} w={z.w} h={z.h} rot={k ? 4 : -3} at={0.15 + k * 0.45} from={k ? "right" : "drop"} filter="sepia(.25) contrast(1.03)" />; })
      )}
      {on && <HandNote text={on} x={1500} y={960} at={1.0} size={58} colorKey="seal_red" seed={"pn" + s.shot_id} />}
    </Paper>
  );
};
const CompareShot: React.FC<{ s: Shot }> = ({ s }) => {
  const ids = imgsOf(s);
  const [na, nb] = clean(s.on_screen).split("/").map((x) => x.trim());
  return (
    <CompareCards slip dur={s.dur} seed={"cc" + s.shot_id} beats={[{ at: 0.6, on: "a" }, { at: Math.max(1.5, s.dur * 0.55), on: "b" }]}
      a={{ image: fileOf(ids[0] ?? "R01"), note: na || undefined, filter: "sepia(.15)" }}
      b={{ image: fileOf(ids[1] ?? "R14"), note: nb || undefined, filter: "sepia(.15)" }}
      ground={<Bed s={s} />} />
  );
};

/** v3 director pass: a CUT-IN to the subject the VO names (tighter frame, slow creep) — or, with to<z, a pull-out
 *  that reveals the room. Coordinates come from the per-image subject table (phase3/subject_points_E3.json).
 *  Never on Pexels prints (low-res). Replaces every freehand circle / floating hand note of v2. */
const CutShot: React.FC<{ s: Shot; d: Dir }> = ({ s, d }) => {
  const id = imgsOf(s)[0] ?? "R01";
  const f = { x: num(d, "fx", 0.5), y: num(d, "fy", 0.5) };
  const z = num(d, "z", 1.32), to = num(d, "to", 0);
  return (
    <AbsoluteFill>
      {to > 0 && to < z
        ? <ForensicKenBurns image={fileOf(id)} dur={s.dur} focus={{ x: 0.5, y: 0.5 }} start={f} startZoom={z} zoom={to} />
        : <ForensicKenBurns image={fileOf(id)} dur={s.dur} focus={f} crop={z} startZoom={1} zoom={1.045} />}
      <Living s={s} />
    </AbsoluteFill>
  );
};

/* ───────── text shots ───────── */
const KTShot: React.FC<{ s: Shot }> = ({ s }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { color, headlineFont } = useTheme();
  const text = clean(s.on_screen);
  const paper = paperFirst(s);
  const strike = has(s, "struck");
  const words = text.split(/\s+/);
  const big = text.length < 8 ? 190 : text.length < 16 ? 140 : text.length < 30 ? 100 : 76;
  const push = 1 + 0.05 * prog(frame, fps, 0, s.dur, (t) => t);
  const ls = prog(frame, fps, 0.9, 1.25);
  const ink = paper ? color("ink_deep") : color("parchment");
  const body = (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", padding: "0 160px", transform: `scale(${push})`, textShadow: paper ? "none" : "0 4px 26px rgba(0,0,0,.7)" }}>
      <div style={{ direction: "rtl", textAlign: "center", fontFamily: headlineFont, fontWeight: 700, fontSize: big, lineHeight: 1.25, color: ink, position: "relative" }}>
        {words.map((w, i) => {
          // v4 reveal=vo: the red «لا» appears on the spoken «لا» (1 frame early), not 2–3 s before it
          const vo = has(s, "reveal=vo") && w === "لا" ? CUES.find((c) => c.start >= s.start && c.start < s.start + s.dur && c.text.replace(/[.،!]/g, "").trim() === "لا") : undefined;
          const t0 = vo ? vo.start - s.start - 1 / fps : 0.06 + i * 0.09;
          const k = prog(frame, fps, t0, t0 + (vo ? 0.18 : 0.3));
          const red = /؟/.test(w) || w === "لا" || w === "XXX";
          return <span key={i} style={{ display: "inline-block", opacity: k, transform: `translateY(${(1 - k) * 26}px)`, marginLeft: big * 0.22, color: red ? color("seal_red") : undefined }}>{w}</span>;
        })}
        {strike && <div style={{ position: "absolute", left: -20, right: -20, top: "52%", height: Math.max(8, big * 0.08), background: color("seal_red"), transformOrigin: "right", transform: `scaleX(${ls})` }} />}
      </div>
    </AbsoluteFill>
  );
  return paper ? <Paper s={s}>{body}</Paper> : <AbsoluteFill><Bed s={s} />{body}</AbsoluteFill>;
};
const QuoteShot: React.FC<{ s: Shot; d: Dir }> = ({ s, d }) => {
  const text = clean(s.on_screen);
  const n = Array.from(text).length;
  return <QuoteSlip dur={s.dur} text={text} stress={d.a.stress} cps={Math.max(14, Math.min(26, n / Math.max(0.8, s.dur * 0.45)))} seed={"qs" + s.shot_id} ground={<Bed s={s} />} />;
};
/** section card ≤1.5 s on laid paper, then the chapter bed with the title as a slip */
const SectionShot: React.FC<{ s: Shot }> = ({ s }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { color, headlineFont } = useTheme();
  const t = clean(s.on_screen);
  const cardDur = Math.min(1.5, s.dur * 0.45);
  const a = prog(frame, fps, 0, 0.35, DOC_EASE);
  const out = prog(frame, fps, cardDur - 0.25, cardDur);
  const l = BED[s.chapter] ?? ["R01"];
  return (
    <AbsoluteFill>
      <Sequence from={Math.round(cardDur * fps)} layout="none">
        <ForensicKenBurns image={fileOf(l[0])} dur={s.dur - cardDur} focus={{ x: 0.5, y: 0.5 }} zoom={1.08} startZoom={1.0} />
        <Living s={s} />
      </Sequence>
      {frame < cardDur * fps && (
        <AbsoluteFill style={{ opacity: 1 - out }}>
          <Paper s={s}>
            <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 20, direction: "rtl" }}>
              <div style={{ width: 420 * a, height: 2, background: color("gold") }} />
              <div style={{ fontFamily: headlineFont, fontWeight: 700, fontSize: 140, color: color("ink_deep"), opacity: a, transform: `translateY(${(1 - a) * 24}px)` }}>{t}</div>
              <div style={{ width: 420 * a, height: 2, background: color("gold") }} />
            </AbsoluteFill>
          </Paper>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
const EVENTS = [
  { year: 1945, label: "نورنبيرغ" }, { year: 1957, label: "بوينس آيرس" }, { year: 1961, label: "القدس — نيو هيفن" },
  { year: 1962, label: "تقرير موراتا" }, { year: 1963, label: "الورقة" }, { year: 2020, label: "بيري وزملاؤها" }, { year: 2026, label: "الأشرطة" },
];
const TLShot: React.FC<{ s: Shot; d: Dir }> = ({ s, d }) => {
  const hi = num(d, "hi", 1961);
  const vis = EVENTS.filter((e) => e.year <= hi).slice(-num(d, "n", 1)); // only what the VO has already introduced
  const ev = (vis.length ? vis : [EVENTS[2]]).map((e, k, arr) => ({ ...e, t: k === arr.length - 1 ? 0.35 : 0 }));
  return (
    <Paper s={s} tone={1}>
      <RedTimeline events={ev} y={600} bg="none" lineKey="seal_red" textKey="ink_deep" />
      <PaperSlip text={clean(s.on_screen)} y={170} at={0.6} />
    </Paper>
  );
};

/* ───────── motion graphics ───────── */
/** slow camera drift over designed graphics so nothing holds still after its animation (pacing_qc frozen ≥1.5 s) */
const Drift: React.FC<{ s: Shot; children: React.ReactNode }> = ({ s, children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = prog(frame, fps, 0, Math.max(1, s.dur), (t) => t);
  const dir = (s.i ?? 0) % 2 ? 1 : -1;
  return <AbsoluteFill style={{ transform: `scale(${1 + 0.045 * p}) translateX(${dir * (p - 0.5) * 22}px)` }}>{children}</AbsoluteFill>;
};
const ShockShot: React.FC<{ s: Shot; d: Dir }> = ({ s, d }) => {
  const on = clean(s.on_screen);
  const lit = num(d, "lit", 30);
  return (
    <AbsoluteFill>
      <Bed s={s} light={0.36} />
      <ShockBoard lit={lit} at={0.3} dur={Math.max(0.6, Math.min(3, s.dur * 0.55))} focus={d.a.focus ? num(d, "focus", lit) : undefined} y={300} cap={d.a.cap ? Math.round(num(d, "cap", 150) / 15) : undefined} />
      {on && (() => {
        // v4: the note points at the switch it names (board x=160 w=1600 → 53.3 px per switch; switches at y≈440–500)
        const sw = d.a.cap ? Math.round(num(d, "cap", 150) / 15) : num(d, "focus", lit);
        const cx = 160 + (1600 / 30) * (sw - 0.5);
        return <HandNote text={on} x={Math.min(1800, cx + 260)} y={800} at={Math.min(2.2, s.dur * 0.55)} size={60} colorKey="gold_light" arrowTo={{ x: cx, y: 670 }} seed={"sb" + s.shot_id} />;
      })()}
    </AbsoluteFill>
  );
};
const DotsShot: React.FC<{ s: Shot; d: Dir }> = ({ s, d }) => {
  const total = num(d, "total", 40), cols = num(d, "cols", 10);
  const rows = Math.ceil(total / cols);
  const gap = Math.min(80, 1500 / cols, 620 / Math.max(1, rows - 1 || 1));
  return (
    <Paper s={s}>
      <DotGrid total={total} lit={num(d, "lit", 0)} cols={cols} gap={gap} r={gap * 0.36} cy={480} litKey={d.a.key === "gold" ? "gold" : "seal_red"} caption={clean(s.on_screen) || undefined} dur={Math.min(2.2, s.dur * 0.5)} />
    </Paper>
  );
};
const StatShot: React.FC<{ s: Shot; d: Dir }> = ({ s, d }) => (
  <AbsoluteFill>
    <Bed s={s} light={0.38} />
    <BigStat value={d.a.v ?? "0"} at={num(d, "at", 0.2)} label={clean(s.on_screen) || undefined} size={300} accent />
  </AbsoluteFill>
);
const RadialShot: React.FC<{ s: Shot; d: Dir }> = ({ s, d }) => (
  <AbsoluteFill>
    <Bed s={s} light={0.34} />
    <RadialSessions showArcs={d.a.arcs !== "0"} at={d.a.arcs === "0" ? 0.2 : -2.0} />
  </AbsoluteFill>
);
const DeckShot: React.FC<{ s: Shot; d: Dir }> = ({ s }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const stop = has(s, "slow to a stop", "stop");
  const speed = stop ? Math.max(0, 1 - prog(frame, fps, 0.5, Math.max(1, s.dur - 0.5))) : 1;
  return <Paper s={s} tone={0.2}><ReelDeck scale={0.95} y={520} speed={speed} vu={stop ? 0.6 * speed : 0.6} /></Paper>;
};
const TracksShot: React.FC<{ s: Shot; d: Dir }> = ({ s, d }) => {
  const on = clean(s.on_screen);
  const split = d.a.mode === "split";
  const labels = split && on.includes("/") ? (on.split("/").map((x) => x.trim()) as [string, string]) : undefined;
  return (
    <Paper s={s}>
      <TwoTracks mode={(d.a.mode ?? "plain") as TrackMode} dur={s.dur} labels={labels} seed={11 + ((s.i ?? 0) % 5)} />
      {on && !split && <HandNote text={on} x={1500} y={960} at={Math.min(2.4, s.dur * 0.6)} size={58} colorKey="seal_red" seed={"tt" + s.shot_id} />}
    </Paper>
  );
};
const StepsShot: React.FC<{ s: Shot; d: Dir }> = ({ s, d }) => {
  const on = clean(s.on_screen);
  const skip = (d.a.skip ?? "").split(",").filter(Boolean).map(Number);
  return (
    <Paper s={s}>
      <StepsCard hi={num(d, "hi", 5)} skip={skip} mode={(d.a.mode ?? "list") as "list"} dur={s.dur} slotsAt={d.a.mode === "slots" ? Math.max(0.3, s.dur - 1.6) : undefined} />
      {on && <HandNote text={on} x={1500} y={930} at={0.8} size={56} colorKey="seal_red" seed={"st" + s.shot_id} />}
    </Paper>
  );
};
const FigureShot: React.FC<{ s: Shot; d: Dir }> = ({ s, d }) => (
  <FigureCard dur={s.dur} value={num(d, "v", 0)} unit={d.a.unit} note={clean(s.on_screen) || undefined} seed={"fc" + s.shot_id} ground={<Bed s={s} />} />
);
/** source card for a book: a library catalogue card on laid paper — typography only, never the publisher's cover art (cover = third-party copyright) */
const BookShot: React.FC<{ s: Shot; d: Dir }> = ({ s, d }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { color, monoFont } = useTheme();
  const a = prog(frame, fps, 0.15, 0.7, DOC_EASE);
  const lines = [(d.a.author ?? "").replace(/_/g, " "), (d.a.title ?? "").replace(/_/g, " "), d.a.pub ? `${d.a.pub.replace(/_/g, " ")} \u00b7 ${d.a.year ?? ""}` : d.a.year ?? ""];
  return (
    <Paper s={s} tone={0.3}>
      <div style={{ position: "absolute", left: 960 - 520, top: 300, width: 1040, height: 420, transform: `rotate(-1.2deg) translateY(${(1 - a) * 40}px)`, opacity: a,
        background: "linear-gradient(178deg,#fbf6ea,#efe5cf)", boxShadow: "0 18px 40px rgba(0,0,0,.35)", borderRadius: 6, overflow: "hidden" }}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 96, height: 2, background: color("seal_red"), opacity: 0.55 }} />
        {Array.from({ length: 7 }).map((_, i) => <div key={i} style={{ position: "absolute", left: 0, right: 0, top: 150 + i * 40, height: 1, background: "rgba(60,90,140,.22)" }} />)}
        <div style={{ position: "absolute", left: 512, top: 382, width: 16, height: 16, borderRadius: 8, background: "#d8ccb2", boxShadow: "inset 0 2px 3px rgba(0,0,0,.35)" }} />
        {lines.map((t, i) => (
          <div key={i} style={{ position: "absolute", left: 70, top: i === 0 ? 40 : 112 + (i - 1) * 80, direction: "ltr", fontFamily: monoFont, color: color("ink_deep"), fontSize: i === 1 ? 58 : 36, letterSpacing: 0.5,
            opacity: prog(frame, fps, 0.5 + i * 0.35, 0.8 + i * 0.35) }}>{t}</div>
        ))}
      </div>
      <PaperSlip text={clean(s.on_screen)} y={790} at={1.4} />
    </Paper>
  );
};
const BarsShot: React.FC<{ s: Shot; d: Dir }> = ({ s, d }) => (
  <Paper s={s}>
    <VersionsBars hi={d.a.hi} dur={s.dur} fast labels={{ baseline: "الطرق على الحائط", voice: "الاحتجاجات المسموعة" }} />
    <PaperSlip text={clean(s.on_screen)} y={120} at={1.2} />
  </Paper>
);
const AdShot: React.FC<{ s: Shot }> = ({ s }) => (
  <Paper s={s} tone={0.5}>
    <PhotoPrint image={fileOf("P09")} x={1450} y={700} w={420} h={280} rot={5} at={0.05} filter="sepia(.35) blur(1px)" />
    <AdSlip at={0.25} />
  </Paper>
);
const PagesShot: React.FC<{ s: Shot }> = ({ s }) => (
  <Paper s={s} tone={0.6}>
    <TranscriptPages dur={s.dur} seed={(s.i ?? 0) % 7} lift={has(s, "lifts")} />
  </Paper>
);


/** v4 05:01 — one comparison card, two named versions, each its own 40 men (never «the tape sample»).
 *  Sources: Milgram 1963 (26 of 40, wall-pounding at 300/315 V) · Milgram 1974 Cond. 2 «voice feedback» 62.5 % = 25 of 40
 *  (also Kaposi & Sumeghy 2026, Table 1). show=1 → row 1 only (VO: «٦٥٪»); show=2 → row 2 joins (VO: «٢٥ من ٤٠»).
 *  cont → continuation of the previous versus shot: same frame, no re-animation (reading time on a phone). */
// v4.1 (owner 2026-12-16): no years on screen (1974 is the book's publication year, not when the sessions ran), no %,
// one question as the title. Counts only: the wall-pounding version 26/40 · the audible-protest version 25/40.
const VERSUS_TITLE = "مَن وصلوا إلى نهاية التجربة؟";
const VERSUS_ROWS = [
  { name: "طرق على الحائط", n: 26 },
  { name: "احتجاجات مسموعة", n: 25 },
];
const VersusShot: React.FC<{ s: Shot; d: Dir }> = ({ s, d }) => {
  const frame0 = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { color, headlineFont, bodyFont } = useTheme();
  const show = num(d, "show", 2);
  const prev = SHOTS[(s.i ?? 0) - 1];
  const cont = d.flags.has("cont") && prev ? Math.round((s.start - prev.start) * fps) : 0;
  const frame = frame0 + cont;
  const row2At = show === 2 && !d.flags.has("cont") ? 0.0 : -10; // row 1 is already there when row 2 enters
  const titleAt = show === 1 && !d.flags.has("cont") ? 0.0 : -10;
  const ta = prog(frame, fps, titleAt, titleAt + 0.4, DOC_EASE);
  return (
    <Paper s={s} tone={0.2}>
      <AbsoluteFill style={{ direction: "rtl" }}>
        <div style={{ position: "absolute", right: 150, left: 150, top: 92, textAlign: "center", fontFamily: headlineFont, fontWeight: 700, fontSize: 72, color: color("ink_deep"), opacity: ta }}>
          {VERSUS_TITLE}
        </div>
        {VERSUS_ROWS.slice(0, show).map((r, i) => {
          const at = i === 0 ? (show === 1 && !d.flags.has("cont") ? 0.15 : -10) : row2At + 0.15;
          const a = prog(frame, fps, at, at + 0.45, DOC_EASE);
          const dots = prog(frame, fps, at + 0.25, at + 1.25, DOC_EASE);
          const y = show === 1 ? 360 : 300 + i * 320;
          const dim = show === 2 && i === 0 ? 0.8 : 1;
          return (
            <div key={i} style={{ position: "absolute", right: 150, left: 150, top: y, height: 300, opacity: a * dim, transform: `translateY(${(1 - a) * 28}px)` }}>
              <div style={{ fontFamily: headlineFont, fontWeight: 700, fontSize: 66, color: color("ink_deep") }}>{r.name}:</div>
              <div style={{ display: "flex", alignItems: "center", gap: 50, marginTop: 18 }}>
                <div style={{ fontFamily: headlineFont, fontWeight: 700, fontSize: 104, color: color("seal_red"), whiteSpace: "nowrap" }}>{toAr(r.n)} من ٤٠</div>
                <svg width={40 * 26} height={64} style={{ direction: "ltr" }}>
                  {Array.from({ length: 40 }).map((_, k) => {
                    const idx = 39 - k; // fill right → left
                    const on = idx < r.n * dots;
                    return <rect key={k} x={k * 26} y={6} width={18} height={52} rx={4} fill={on ? color("seal_red") : "none"} stroke={color("ink_deep")} strokeOpacity={0.45} strokeWidth={2} />;
                  })}
                </svg>
              </div>
            </div>
          );
        })}
        {show === 2 && <div style={{ position: "absolute", right: 150, bottom: 70, fontFamily: bodyFont, fontSize: 36, color: color("ink_deep"), opacity: 0.75 * prog(frame, fps, 0.9, 1.3) }}>
          كلُّ نسخة: ٤٠ رجلًا مختلفين
        </div>}
      </AbsoluteFill>
    </Paper>
  );
};
const toAr = (n: number) => String(n).replace(/\d/g, (c) => "٠١٢٣٤٥٦٧٨٩"[Number(c)]);

/** v4 — which version of the experiment a number/ladder belongs to (owner brief: never present it as the tape sample) */
const VER_LABEL: Record<string, string> = { voice: "نسخة الاحتجاجات المسموعة", wall: "نسخة الطرق على الحائط" }; // v4.1: no years
const VersionTag: React.FC<{ text: string; enter: boolean }> = ({ text, enter }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { color, bodyFont } = useTheme();
  const a = enter ? prog(frame, fps, 0.3, 0.65, DOC_EASE) : 1;
  return (
    <div style={{ position: "absolute", right: 70, top: 56, opacity: a, transform: `translateY(${(1 - a) * -16}px) rotate(-1deg)`, padding: "10px 24px", background: "linear-gradient(175deg,#f5ecd8,#e9dcbf)", boxShadow: "0 8px 18px rgba(0,0,0,.4)", direction: "rtl", fontFamily: bodyFont, fontWeight: 600, fontSize: 40, color: color("ink_deep") }}>{text}</div>
  );
};
/** v4 — minimal disclosure (top-left, small, never over the subject): illustrative graphics / re-enacted scenes.
 *  v4.1 (owner 2026-12-16): «مشهد تمثيلي» only on the FIRST appearance of each realistic historical setting that could be
 *  read as archive (not per chapter, not on repeats, not on object macros or present-day desks). Waveforms unchanged. */
const DisclosureTag: React.FC<{ text: string }> = ({ text }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { bodyFont } = useTheme();
  const a = prog(frame, fps, 0.5, 0.9);
  return (
    <div style={{ position: "absolute", left: 64, top: 52, opacity: 0.85 * a, padding: "6px 16px", background: "rgba(28,27,25,.62)", borderRadius: 4, direction: "rtl", fontFamily: bodyFont, fontSize: 32, color: "#F3EBDB", letterSpacing: 0.2 }}>{text}</div>
  );
};
const isReenact = (s: Shot) => ["kb", "cut", "px", "fp", "loupe", "lift"].includes(dirOf(s).kind) && assetsOf(s).some((a) => /^R\d\d$/.test(a));
const isIllustrative = (s: Shot) => dirOf(s).kind === "tracks";
const REENACT_SETTINGS: string[][] = [
  ["R01", "R02", "R03", "R04", "R19", "R21", "R23", "R24", "R27", "R28", "R31"], // Yale lab world, 1961–62
  ["R15", "R16", "R26"], // Jerusalem courtroom, 1961
  ["R25"], // Nuremberg dock, 1945
  ["R29"], // psychiatrists' questionnaires, 1960s
  ["R07"], // Bridgeport office, 1962
  ["R09"], // Buenos Aires living room, 1957
];
const DISCLOSE: Record<string, string> = (() => {
  const out: Record<string, string> = {};
  let lastT = -1e9, chT = "";
  const seen = new Set<number>();
  for (const s of SHOTS) {
    const g = isReenact(s) ? REENACT_SETTINGS.findIndex((set) => assetsOf(s).some((a) => set.includes(a))) : -1;
    if (g >= 0 && !seen.has(g)) { seen.add(g); out[s.shot_id] = "مشهد تمثيلي — ليس من الأرشيف"; }
    else if (isIllustrative(s) && (s.chapter !== chT || s.start - lastT > 120)) { out[s.shot_id] = "رسم توضيحي — ليس التسجيل"; lastT = s.start; chT = s.chapter; }
  }
  return out;
})();

/* ───────── dispatch ───────── */
const KIND: Record<string, React.FC<{ s: Shot; d: Dir }>> = {
  kb: KBShot, cut: CutShot, px: PXShot, fp: FPShot, loupe: LoupeShot, lift: LiftShot, hand: HandShot, circle: CircleShot,
  deal: ({ s }) => <DealShot s={s} />, prints: ({ s }) => <PrintsShot s={s} />, compare: ({ s }) => <CompareShot s={s} />,
  kt: ({ s }) => <Drift s={s}><KTShot s={s} /></Drift>, quote: QuoteShot, section: ({ s }) => <SectionShot s={s} />, tl: TLShot,
  shock: (p) => <Drift s={p.s}><ShockShot {...p} /></Drift>, dots: (p) => <Drift s={p.s}><DotsShot {...p} /></Drift>,
  stat: (p) => <Drift s={p.s}><StatShot {...p} /></Drift>, radial: (p) => <Drift s={p.s}><RadialShot {...p} /></Drift>,
  deck: DeckShot, tracks: (p) => <Drift s={p.s}><TracksShot {...p} /></Drift>, steps: (p) => <Drift s={p.s}><StepsShot {...p} /></Drift>,
  book: (p) => <Drift s={p.s}><BookShot {...p} /></Drift>, versus: (p) => (p.d.flags.has("cont") ? <VersusShot {...p} /> : <Drift s={p.s}><VersusShot {...p} /></Drift>), figure: FigureShot, bars: (p) => <Drift s={p.s}><BarsShot {...p} /></Drift>, ad: ({ s }) => <AdShot s={s} />, pages: (p) => <Drift s={p.s}><PagesShot s={p.s} /></Drift>,
};
const SPLICE = 0.7;
const ShotView: React.FC<{ s: Shot; idx: number }> = ({ s, idx }) => {
  const frame = useCurrentFrame();
  const d = dirOf(s);
  const R = KIND[d.kind] ?? KIND.kt;
  const body = <R s={s} d={d} />;
  const fadeIn = idx === 0 || d.flags.has("splice") ? 1 : interpolate(frame, [0, 3], [0.7, 1], { extrapolateRight: "clamp" });
  const ver = d.a.ver && VER_LABEL[d.a.ver];
  const prevVer = idx > 0 ? dirOf(SHOTS[idx - 1]).a.ver : undefined;
  return (
    <AbsoluteFill style={{ opacity: d.flags.has("cont") ? 1 : fadeIn }}>
      {d.flags.has("splice") ? <TapeSplice at={0} dur={SPLICE}>{body}</TapeSplice> : body}
      {ver && <VersionTag text={ver} enter={prevVer !== d.a.ver} />}
      {DISCLOSE[s.shot_id] && <DisclosureTag text={DISCLOSE[s.shot_id]} />}
    </AbsoluteFill>
  );
};

/** music-only end screen: the empty spring lab, reels at rest — no title, no promise */
const EndScreen: React.FC = () => (
  <AbsoluteFill>
    <Drift s={{ ...SHOTS[SHOTS.length - 1], dur: 15, i: 1 }}><PhotoBed image={fileOf("R23")} dur={15} light={0.4} seed="end" /></Drift>
    <DustMotes seed="endm" count={30} opacity={0.4} beam />
  </AbsoluteFill>
);

export const E3FinalV4: React.FC<{ brand: Brand; audio?: string }> = ({ brand, audio = "" }) => {
  const { fps, width, height } = useVideoConfig();
  return (
    <ThemeProvider brand={brand} width={width} height={height} aspect="16x9">
      <AbsoluteFill style={{ backgroundColor: "#1C1B19" }}>
        {SHOTS.map((s, i) => {
          const splice = dirOf(s).flags.has("splice") && i > 0;
          const from = Math.round((s.start - (splice ? SPLICE : 0)) * fps);
          const to = i + 1 < SHOTS.length ? Math.round(SHOTS[i + 1].start * fps) : Math.round(E3_VO_END_S * fps);
          return (
            <Sequence key={s.shot_id} from={from} durationInFrames={Math.max(1, to - from)} name={`${s.shot_id} L${s.script_line} ${dirOf(s).kind}`}>
              <ShotView s={{ ...s, dur: (to - from) / fps, i }} idx={i} />
            </Sequence>
          );
        })}
        <Sequence from={Math.round(E3_VO_END_S * fps)} durationInFrames={Math.round((E3_DURATION_S - E3_VO_END_S) * fps)} name="end screen (music only)">
          <EndScreen />
        </Sequence>
        <FilmLook grain={0.3} vignette={0.22} />
        {audio && <Audio src={staticFile(audio)} />}
      </AbsoluteFill>
    </ThemeProvider>
  );
};
// keep tree-shaking honest for helpers used only in some builds
void random; void jit;
