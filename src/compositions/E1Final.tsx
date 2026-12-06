import React from "react";
import { AbsoluteFill, Audio, Img, Sequence, interpolate, random, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThemeProvider, useTheme } from "../engine/theme";
import type { Brand } from "../engine/types";
import {
  FilmLook, ForensicKenBurns, HandCircle, HandNote, TypewriterText, StampHit, MapRegion, RedTimeline,
  TornPaperInsert, TornWipe, prog, DOC_EASE, src, tornClip, jit,
} from "../components/doc";
import shotsJson from "../../episode/E1_GHOST_ARMY/phase2/scene_map.json";

/**
 * E1 «الجيش الشبح»: PHASE 4 FINAL (built on the approved Phase 3 rough-cut structure).
 * Owner notes applied (2026-12-06):
 *   1. no flat/solid grounds — every designed shot sits on a chapter photo backdrop
 *      (blurred / sepia / graded) or on an evidence board with a torn paper sheet; gradients only as overlay;
 *   2. «تحقيق مستمر» — case-file HUD, evidence tags + counter, case-folder chapter cards, red string;
 *   3. paper collage — tape, scraps, pinned photo chips, typed strips, clips, torn-paper transitions.
 * Placeholders resolved: licensed archive (C12) or labelled AI reconstructions (R12–R21) or designed
 * case-file cards (no fake archive; insignia/medal as text badges — see assets_E1.csv).
 *
 * --- original rough-cut notes ---
 * Driven 1:1 by episode/E1_GHOST_ARMY/phase2/scene_map.json (229 shots on VO v4.2).
 * Each technique code → one renderer. Missing licensed assets render as labelled
 * PLACEHOLDER slates (never as fake archive). AI images carry «إعادة تصور».
 * Audio = phase3 mix (VO + music beds + SFX + ambience), public/projects/E1_GHOST_ARMY/audio/.
 */

export interface Shot {
  shot_id: string; chapter: string; script_line: number; tag: string; start: number; end: number; dur: number;
  technique: string; assets: string; visual: string; sfx: string; on_screen: string; music: string; vo_text: string;
  /** rough-cut pacing fix: alternate paper/ink between adjacent shots so every cut reads as a visual change */
  alt?: boolean;
  /** shot index (backdrop rotation / collage variety) */
  i?: number;
}
const SHOTS_RAW = shotsJson as unknown as Shot[];
export const E1_FINAL_DURATION_S = 876.667;

const P = "projects/E1_GHOST_ARMY/";
const IMAGES: Record<string, { file: string; credit: string; archive: boolean }> = {
  A02: { file: P + "archive/A02_DummyShermanTank.jpg", credit: "U.S. Army · Public Domain (Wikimedia Commons)", archive: true },
  A05: { file: P + "archive/A05_Pontoon_bridge_Rhine_1945.jpg", credit: "U.S. Army Corps of Engineers · Public Domain", archive: true },
  A03: { file: P + "archive/A03_SpyMuseum_replica_250px.jpg", credit: "Wikimedia Commons · CC0 · نسخة متحفية حديثة", archive: false },
  C12: { file: P + "archive/C12_Simpson_c1959.jpg", credit: "U.S. Army · Public Domain (Wikimedia Commons) · صورة رسمية لاحقة نحو 1959", archive: true },
  ...Object.fromEntries(["R01", "R02", "R03", "R04", "R05", "R06", "R07", "R08", "R09", "R11", "R12", "R13", "R14", "R15", "R16", "R17", "R18", "R19", "R20", "R21"].map((r) => [r, { file: `${P}ai/${r}.jpg`, credit: "إعادة تصور", archive: false }])),
};
/** placeholder → resolved asset (Phase 4). AI substitutes keep the «إعادة تصور» tag automatically. */
const SUB: Record<string, string> = {
  C03: "R12", C09: "R13", C10: "R14", C15: "R15", C17: "R16", C01: "R17", C16: "R03", C18: "R13", C06: "R11", C07: "R04",
};
/** chapter photo backdrops (designed shots on «dark» side) and boards (paper side) */
const BG: Record<string, string[]> = {
  "00_hook": ["R15", "A02", "R02"], "01_illusion_army": ["R12", "R09", "R20"], "02_sight": ["R15", "R14", "R02"],
  "03_sound": ["R03", "R04", "R19"], "04_signal": ["R11", "R05", "R17"], "05_price": ["R13", "R06", "R07"],
  "06a_viersen": ["R19", "R07", "R17", "A05"], "06b_viersen_reveal": ["R17", "R21", "R18"], "07_legacy": ["R20", "R16", "R18"],
};
const BOARDS = ["R21", "R18", "R20"];
const CH_META: Record<string, { n: number; q: string; when: string }> = {
  "00_hook": { n: 0, q: "ما الحقيقة؟", when: "1945 · الراين" },
  "01_illusion_army": { n: 1, q: "من هؤلاء؟", when: "1944 · تينيسي" },
  "02_sight": { n: 2, q: "هل رآهم حقًّا؟", when: "1944 · نورماندي" },
  "03_sound": { n: 3, q: "ماذا سمع؟", when: "1944 · الجبهة" },
  "04_signal": { n: 4, q: "من يرسل؟", when: "1944–45 · الأثير" },
  "05_price": { n: 5, q: "ما الثمن؟", when: "1945 · بوزونفيل" },
  "06a_viersen": { n: 6, q: "أين العبور؟", when: "مارس 1945 · فيرسن" },
  "06b_viersen_reveal": { n: 6, q: "هل نجحت؟", when: "مارس 1945 · الراين" },
  "07_legacy": { n: 7, q: "لماذا الصمت؟", when: "1996 ← اليوم" },
};
const SHOTS: Shot[] = SHOTS_RAW.map((s, i) => ({
  ...s,
  i,
  assets: s.assets.split("+").map((a) => SUB[a] ?? a).join("+"),
}));
/** evidence counter: every documentary proof shot (archive photo / document / annotated image) gets a number */
const EVID: Record<string, number> = {};
{
  let k = 0;
  for (const s of SHOTS) {
    const a = s.assets.split("+");
    const isProof = (s.technique === "KB" || s.technique === "ARC" || s.technique === "HL") && a.some((x) => /^[AC]\d\d$/.test(x));
    if (isProof) EVID[s.shot_id] = ++k;
  }
}
const EVID_TOTAL = Object.keys(EVID).length;
const PLACEHOLDER_TITLES: Record<string, string> = {
  A01: "شارة الجيش الشبح (ارتبطت بالوحدة بعد الحرب)", A04: "الميدالية الذهبية للكونغرس 2024",
  C01: "خريطة أطلس USMA — عبور الراين", C03: "معسكر فورست، تينيسي", C04: "بورتريه بيل بلاس", C05: "بورتريه إلسورث كيلي",
  C06: "جهاز لاسلكي ميداني", C07: "نصف مجنزرة M3", C09: "نورماندي، يوليو 1944", C10: "صورة استطلاع جوي",
  C12: "الجنرال ويليام سيمبسون", C13: "التاريخ الرسمي للفوج 23 (1945)", C14: "سجل الكونغرس 2021", C15: "حقل ضبابي فجرًا",
  C16: "خط أشجار ليلًا", C17: "شاشة هاتف في غرفة مظلمة", C18: "بوزونفيل / جبهة السار", C19: "شارة الجيش التاسع",
  C20: "شارات الفرقتين 30 و79", C21: "شارة الفرقة المدرعة الثانية",
};

/* ───────── text helpers ───────── */
const AI_TAG = "«إعادة تصور»";
const cleanOn = (s: string) => s.replace(AI_TAG, "").replace(/\+?\s*F45 lower-third 4 s:/, "").trim().replace(/^-$/, "");
const quoteOf = (s: string) => {
  const m = s.match(/«([^»]+)»/);
  return m ? m[1] : "";
};
const isArabic = (s: string) => /[\u0600-\u06FF]/.test(s);
const shortVo = (s: string, n = 6) => s.split(/\s+/).slice(0, n).join(" ");
const assetList = (s: Shot) => s.assets.split("+").filter(Boolean);
const imageOf = (s: Shot) => assetList(s).find((a) => IMAGES[a]);
const placeholderOf = (s: Shot) => assetList(s).find((a) => /^[AC]\d\d$/.test(a) && !IMAGES[a]);
const has = (s: Shot, ...k: string[]) => k.some((w) => s.visual.includes(w));
const seedN = (s: Shot, k: string) => random(s.shot_id + k);

/* ───────── shared visual atoms ───────── */
const Paper: React.FC<{ tint?: number }> = ({ tint = 0 }) => {
  const { color } = useTheme();
  return <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 42%, ${color("parchment")} 0%, ${color("parchment2")} 72%, ${color("sepia_archive")} 150%)`, filter: `brightness(${1 - tint})` }} />;
};
const Ink: React.FC = () => {
  const { color } = useTheme();
  return <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 45%, #2a2824 0%, ${color("ink_deep")} 70%)` }} />;
};

const chOf = (s: Shot) => s.chapter;
const bgImgOf = (s: Shot) => {
  const l = BG[chOf(s)] ?? ["R15"];
  return IMAGES[l[(s.i ?? 0) % l.length]].file;
};
const boardOf = (s: Shot) => IMAGES[BOARDS[((s.i ?? 0) >> 1) % BOARDS.length]].file;

/** «dark» side: chapter photo, blurred + graded; gradient overlays only (never a flat fill). */
const Backdrop: React.FC<{ s: Shot; img?: string; blur?: number; light?: number }> = ({ s, img, blur = 6, light = 0.42 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = prog(frame, fps, 0, Math.max(1, s.dur), (t) => t);
  const dir = seedN(s, "bd") > 0.5 ? 1 : -1;
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: "linear-gradient(135deg,#2b2620,#14120f 60%,#2a2219)" }}>
      <Img src={src(img ?? bgImgOf(s))} style={{ position: "absolute", inset: -60, width: "calc(100% + 120px)", height: "calc(100% + 120px)", objectFit: "cover", transform: `scale(${1.04 + 0.05 * p}) translateX(${dir * (p - 0.5) * 40}px)`, filter: `blur(${blur}px) sepia(.55) saturate(.8) contrast(1.08) brightness(${light})` }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 46%, rgba(28,27,25,0) 0%, rgba(28,27,25,.62) 88%)" }} />
      <AbsoluteFill style={{ background: "linear-gradient(160deg, rgba(194,164,105,.20) 0%, rgba(28,27,25,0) 42%, rgba(178,58,46,.10) 100%)" }} />
    </AbsoluteFill>
  );
};

/** «paper» side: evidence board / desk photo + torn paper sheet pinned on it; content drawn at 0.8 scale on the sheet. */
const Sheet: React.FC<{ s: Shot; children: React.ReactNode; scale?: number }> = ({ s, children, scale = 0.8 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = prog(frame, fps, 0, Math.max(1, s.dur), (t) => t);
  const land = prog(frame, fps, 0, 0.35, DOC_EASE);
  const rot = jit(s.shot_id + "rot") * 1.6;
  const red = seedN(s, "str") > 0.45;
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <Backdrop s={s} img={boardOf(s)} blur={1.5} light={0.62} />
      <AbsoluteFill style={{ transform: `scale(${1 + 0.035 * p}) translateY(${(1 - land) * 30}px) rotate(${rot * (0.85 + 0.15 * land)}deg)` }}>
        <div style={{ position: "absolute", left: 150, top: 92, width: 1620, height: 896, filter: "drop-shadow(0 26px 34px rgba(0,0,0,.6))" }}>
          <div style={{ width: "100%", height: "100%", clipPath: tornClip(s.shot_id, 1.1, 36), background: "radial-gradient(ellipse at 45% 40%, #f7f0e1 0%, #efe4cc 65%, #dccaa3 120%)" }}>
            <AbsoluteFill style={{ backgroundImage: "repeating-linear-gradient(0deg, rgba(0,0,0,.025) 0 2px, transparent 2px 7px)" }} />
            {seedN(s, "ring") > 0.55 && <div style={{ position: "absolute", right: 120 + seedN(s, "rx") * 300, bottom: 60, width: 190, height: 190, borderRadius: "50%", border: "10px solid rgba(120,80,40,.10)", boxShadow: "inset 0 0 18px rgba(120,80,40,.08)" }} />}
          </div>
          <Tape x={70} y={-18} r={-8} /> <Tape x={1460} y={-14} r={6} />
          {seedN(s, "tb") > 0.5 && <Tape x={760} y={872} r={2} w={170} />}
          <Pin x={1560} y={40} />
        </div>
        <AbsoluteFill style={{ transform: `scale(${scale})` }}>{children}</AbsoluteFill>
      </AbsoluteFill>
      {red && <RedString s={s} />}
    </AbsoluteFill>
  );
};

const Tape: React.FC<{ x: number; y: number; r: number; w?: number }> = ({ x, y, r, w = 150 }) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, height: 44, transform: `rotate(${r}deg)`, background: "rgba(236,226,198,.78)", boxShadow: "0 2px 4px rgba(0,0,0,.25)", clipPath: "polygon(2% 0,98% 4%,100% 30%,97% 60%,100% 100%,3% 96%,0 70%,3% 40%)" }} />
);
const Pin: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <div style={{ position: "absolute", left: x - 14, top: y - 14, width: 28, height: 28, borderRadius: "50%", background: "radial-gradient(circle at 35% 30%, #e0675a, #B23A2E 55%, #6d1f17)", boxShadow: "0 6px 8px rgba(0,0,0,.45)" }} />
);
/** red string from the sheet pin to an off-sheet pinned photo chip (investigation board). */
const RedString: React.FC<{ s: Shot }> = ({ s }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const a = prog(frame, fps, 0.35, 1.1, DOC_EASE);
  const other = BG[chOf(s)]?.[((s.i ?? 0) + 1) % (BG[chOf(s)]?.length ?? 1)] ?? "R21";
  const left = seedN(s, "side") > 0.5;
  const cx = left ? 150 : 1770, cy = 880;
  return (
    <AbsoluteFill>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <path d={`M 1710 132 Q ${(1710 + cx) / 2} ${(132 + cy) / 2 + 120} ${cx} ${cy}`} fill="none" stroke="#B23A2E" strokeWidth={4} pathLength={1} strokeDasharray="1" strokeDashoffset={1 - a} opacity={0.9} />
      </svg>
      <PhotoChip file={IMAGES[other].file} x={cx} y={cy} r={left ? -7 : 6} at={0.9} w={250} />
    </AbsoluteFill>
  );
};
const PhotoChip: React.FC<{ file: string; x: number; y: number; r: number; at?: number; w?: number; label?: string }> = ({ file, x, y, r, at = 0.3, w = 240, label }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { handFont } = useTheme();
  const a = prog(frame, fps, at, at + 0.35, DOC_EASE);
  const h = w * 0.68;
  return (
    <div style={{ position: "absolute", left: x - w / 2 - 12, top: y - h / 2 - 12, padding: "12px 12px 34px", background: "#f3ecdc", transform: `rotate(${r + (1 - a) * 8}deg) scale(${0.85 + 0.15 * a})`, opacity: a, boxShadow: "0 14px 22px rgba(0,0,0,.5)" }}>
      <Img src={src(file)} style={{ width: w, height: h, objectFit: "cover", display: "block", filter: "sepia(.45) contrast(1.05) brightness(.9)" }} />
      {label && <div style={{ fontFamily: handFont, fontSize: 24, color: "#3a2f22", direction: "rtl", textAlign: "center", marginTop: 4 }}>{label}</div>}
      <Pin x={w / 2 + 12} y={4} />
    </div>
  );
};

/** dark-or-paper ground chooser used by designed shots (KT / TL / Signature / HL-text). */
const Ground: React.FC<{ s: Shot; children: React.ReactNode }> = ({ s, children }) =>
  s.alt ? <Sheet s={s}>{children}</Sheet> : (<AbsoluteFill><Backdrop s={s} />{children}</AbsoluteFill>);

const Caption: React.FC<{ text: string; dark?: boolean; at?: number }> = ({ text, dark, at = 0.25 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { color, bodyFont } = useTheme();
  if (!text) return null;
  const a = prog(frame, fps, at, at + 0.35);
  return (
    <div style={{ position: "absolute", right: 110, bottom: 120, maxWidth: 1300, direction: "rtl", opacity: a, transform: `translateY(${(1 - a) * 14}px)` }}>
      <div style={{ display: "inline-block", padding: "12px 26px", background: dark ? "rgba(243,235,219,.92)" : "rgba(28,27,25,.78)", borderRight: `6px solid ${color("gold")}`, fontFamily: bodyFont, fontWeight: 500, fontSize: 40, color: dark ? color("ink_deep") : color("parchment") }}>
        {text}
      </div>
    </div>
  );
};

const CornerTag: React.FC<{ text: string; red?: boolean }> = ({ text, red }) => {
  const { color, bodyFont } = useTheme();
  return (
    <div style={{ position: "absolute", left: 56, top: 48, padding: "6px 16px", direction: "rtl", fontFamily: bodyFont, fontSize: 24, color: color("parchment"), background: red ? "rgba(178,58,46,.85)" : "rgba(28,27,25,.7)", border: `1px solid ${color("gold")}` }}>
      {text}
    </div>
  );
};

const CreditTag: React.FC<{ text: string }> = ({ text }) => {
  const { color, bodyFont } = useTheme();
  return <div style={{ position: "absolute", left: 60, bottom: 46, fontFamily: bodyFont, fontSize: 20, color: color("parchment"), opacity: 0.7, direction: "rtl" }}>{text}</div>;
};

/** Slow drift image (used by PX/HL backgrounds) — scale 1.00→1.06, lateral drift + parallax fog layer. */
const DriftImage: React.FC<{ file: string; dur: number; seed: string; bw?: boolean; fog?: boolean }> = ({ file, dur, seed, bw, fog = true }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = prog(frame, fps, 0, dur, (t) => t);
  const dir = random(seed) > 0.5 ? 1 : -1;
  const ox = 30 + random(seed + "x") * 40, oy = 35 + random(seed + "y") * 30;
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: "#000" }}>
      <Img src={src(file)} style={{ width: "100%", height: "100%", objectFit: "cover", transformOrigin: `${ox}% ${oy}%`, transform: `scale(${1.02 + 0.06 * p}) translateX(${dir * (p - 0.5) * 34}px)`, filter: bw ? "grayscale(1) contrast(1.12) brightness(.9)" : "sepia(.25) contrast(1.05)" }} />
      {fog && (
        <AbsoluteFill style={{ background: "linear-gradient(0deg, rgba(20,18,15,.55) 0%, rgba(20,18,15,0) 38%)", transform: `translateX(${-dir * (p - 0.5) * 90}px) scale(1.15)` }} />
      )}
    </AbsoluteFill>
  );
};

/** remaining unlicensed placeholders → designed case-file cards (clearly design, never fake archive). */
const DOSSIER: Record<string, { kicker: string; title: string; sub: string; kind: "unit" | "medal" | "person" | "badge" }> = {
  A01: { kicker: "UNIT FILE · 23RD HEADQUARTERS SPECIAL TROOPS", title: "قوات المقر الخاصة 23", sub: "الاسم الحركي لاحقًا: «الجيش الشبح»", kind: "unit" },
  A04: { kicker: "CONGRESSIONAL GOLD MEDAL · 21 MAR 2024", title: "الميدالية الذهبية للكونغرس", sub: "قانون 2022 · التسليم في واشنطن 2024", kind: "medal" },
  C04: { kicker: "PERSONNEL FILE · 603RD CAMOUFLAGE ENGINEERS", title: "بيل بلاس", sub: "جندي تمويه… ثم مصمم أزياء عالمي", kind: "person" },
  C05: { kicker: "PERSONNEL FILE · 603RD CAMOUFLAGE ENGINEERS", title: "إلسورث كيلي", sub: "جندي تمويه… ثم رسّام تجريدي شهير", kind: "person" },
  C19: { kicker: "ORDER OF BATTLE", title: "الجيش التاسع الأمريكي", sub: "القائد: الجنرال ويليام سيمبسون", kind: "badge" },
  C20: { kicker: "ORDER OF BATTLE · RHINE 1945", title: "الفرقة 30 · الفرقة 79", sub: "قوات العبور الحقيقية", kind: "badge" },
  C21: { kicker: "ORDER OF BATTLE", title: "الفرقة المدرعة الثانية", sub: "«Hell on Wheels»", kind: "badge" },
};
const PlaceholderSlate: React.FC<{ id: string; s: Shot; dark?: boolean }> = ({ id, s }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { color, headlineFont, monoFont, bodyFont } = useTheme();
  const d = DOSSIER[id] ?? { kicker: "CASE FILE", title: PLACEHOLDER_TITLES[id] ?? id, sub: "", kind: "badge" as const };
  const a = prog(frame, fps, 0.05, 0.5, DOC_EASE);
  const z = 1 + 0.05 * prog(frame, fps, 0, s.dur, (t) => t);
  const stampTxt = d.kind === "medal" ? "2024" : d.kind === "person" ? "سرّي" : d.kind === "unit" ? "سرّي للغاية" : "1945";
  return (
    <AbsoluteFill>
      <Backdrop s={s} img={boardOf(s)} blur={2} light={0.6} />
      <AbsoluteFill style={{ transform: `scale(${z})` }}>
        {/* manila folder */}
        <div style={{ position: "absolute", left: 300, top: 150 + (1 - a) * 80, width: 1320, height: 780, transform: `rotate(${jit(s.shot_id) * 1.5}deg)`, filter: "drop-shadow(0 30px 40px rgba(0,0,0,.6))", opacity: a }}>
          <div style={{ position: "absolute", left: 60, top: -46, width: 360, height: 60, background: "#c9a86a", borderRadius: "14px 14px 0 0", fontFamily: monoFont, fontSize: 22, letterSpacing: 3, color: "#4a3a1e", display: "flex", alignItems: "center", justifyContent: "center" }}>FILE · {id}</div>
          <div style={{ width: "100%", height: "100%", background: "linear-gradient(170deg,#d8b97c,#c7a463 60%,#b8955a)", borderRadius: 8 }} />
          <div style={{ position: "absolute", left: 70, top: 60, right: 70, bottom: 60, background: "#f4ecd9", clipPath: tornClip(id + s.shot_id, 0.8, 30), padding: "60px 80px", display: "flex", flexDirection: d.kind === "badge" ? "column" : "row-reverse", gap: 60, alignItems: "center" }}>
            {d.kind === "person" && (
              <div style={{ width: 300, height: 380, border: `3px solid ${color("stone")}`, background: "linear-gradient(180deg,#e7dcc4,#d6c6a4)", display: "flex", alignItems: "flex-end", justifyContent: "center", overflow: "hidden", flexShrink: 0 }}>
                <svg width={260} height={320} viewBox="0 0 260 320"><circle cx="130" cy="120" r="62" fill="#8A7F6B" /><path d="M20 320 Q30 200 130 200 Q230 200 240 320 Z" fill="#8A7F6B" /></svg>
              </div>
            )}
            {(d.kind === "medal" || d.kind === "unit") && (
              <div style={{ width: 340, height: 340, borderRadius: "50%", flexShrink: 0, background: d.kind === "medal" ? "radial-gradient(circle at 35% 30%, #f0d995, #C2A469 45%, #7d6431 100%)" : "radial-gradient(circle at 40% 35%, #3b3a36, #1C1B19 70%)", boxShadow: "inset 0 0 0 14px rgba(255,255,255,.12), 0 18px 30px rgba(0,0,0,.4)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <div style={{ fontFamily: headlineFont, fontWeight: 700, fontSize: d.kind === "medal" ? 120 : 130, color: d.kind === "medal" ? "#5b4520" : color("gold_light") }}>{d.kind === "medal" ? "★" : "23"}</div>
              </div>
            )}
            <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 24, alignItems: d.kind === "badge" ? "center" : "flex-end", justifyContent: "center", height: "100%" }}>
              <div style={{ fontFamily: monoFont, fontSize: 24, letterSpacing: 4, color: color("seal_red"), direction: "ltr" }}>{d.kicker}</div>
              <div style={{ height: 2, width: "100%", background: color("stone"), opacity: 0.35 }} />
              <div style={{ fontFamily: headlineFont, fontWeight: 700, fontSize: d.kind === "badge" ? 110 : 96, color: color("ink_deep"), direction: "rtl", textAlign: d.kind === "badge" ? "center" : "right", lineHeight: 1.2 }}>{d.title}</div>
              {d.sub && <TypewriterText text={d.sub} size={40} at={0.45} cps={26} />}
            </div>
          </div>
        </div>
      </AbsoluteFill>
      <StampHit text={stampTxt} x={1450} y={250} at={0.7} />
      <div style={{ position: "absolute", left: 60, bottom: 44, fontFamily: bodyFont, fontSize: 20, color: color("parchment"), opacity: 0.7, direction: "rtl" }}>بطاقة ملف تصميمية · ليست وثيقة أرشيفية</div>
    </AbsoluteFill>
  );
};

/* ───────── signature icons (eye / ear / antenna) ───────── */
const SenseIcon: React.FC<{ kind: "eye" | "ear" | "ant" | "shield"; size: number; col: string }> = ({ kind, size, col }) => (
  <svg width={size} height={size} viewBox="0 0 100 100" fill="none" stroke={col} strokeWidth={5} strokeLinecap="round">
    {kind === "eye" && (<><path d="M8 50 Q50 12 92 50 Q50 88 8 50 Z" /><circle cx="50" cy="50" r="14" fill={col} /></>)}
    {kind === "ear" && (<><path d="M62 82 Q40 86 40 66 Q40 56 50 50 Q66 40 62 26 Q56 12 40 16 Q26 20 26 38" /><path d="M48 34 Q54 36 52 44" /></>)}
    {kind === "ant" && (<><path d="M50 92 L50 40" /><path d="M36 92 L50 40 L64 92" /><path d="M34 28 Q50 12 66 28" /><path d="M24 18 Q50 -6 76 18" /></>)}
    {kind === "shield" && <path d="M50 10 L84 22 L80 58 Q70 82 50 92 Q30 82 20 58 L16 22 Z" />}
  </svg>
);

const Signature: React.FC<{ s: Shot }> = ({ s }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { color, headlineFont } = useTheme();
  const lit = (k: string) => (has(s, "Eye", "eye") && k === "eye") || (has(s, "Ear", "ear ") && k === "ear") || (has(s, "Antenna", "antenna") && k === "ant");
  const all = has(s, "All three", "converge", "Three channels", "three channels", "Signature final", "return");
  const red = has(s, "flickers red");
  const kinds: ("eye" | "ear" | "ant" | "shield")[] = has(s, "Org chart", "Shield") ? ["eye", "ear", "ant", "shield"] : ["eye", "ear", "ant"];
  const labels: Record<string, string> = { eye: "العين", ear: "الأذن", ant: "الإشارة", shield: "الحماية" };
  const conv = all ? prog(frame, fps, s.dur * 0.45, s.dur * 0.9) : 0;
  const litIdx = kinds.findIndex((k) => lit(k));
  const fxp = litIdx >= 0 && !all ? 960 + (litIdx - (kinds.length - 1) / 2) * 420 : 960;
  const zoom = litIdx >= 0 && !all ? 1 + 0.32 * prog(frame, fps, 0.5, 1.3) : 1 + 0.06 * prog(frame, fps, 0, s.dur, (t) => t);
  return (
    <Ground s={s}>
      <AbsoluteFill style={{ transformOrigin: `${fxp}px 450px`, transform: `scale(${zoom})` }}>
      {kinds.map((k, i) => {
        const a = prog(frame, fps, 0.15 + i * 0.25, 0.55 + i * 0.25);
        const n = kinds.length;
        const x0 = 960 + (i - (n - 1) / 2) * 420;
        const x = interpolate(conv, [0, 1], [x0, 960 + (i - (n - 1) / 2) * 120]);
        const on = all || lit(k) || (has(s, "Eye ✓ ear ✓") && k !== "ant");
        const col = red && k === "ant" ? (Math.floor(frame / 4) % 2 ? color("seal_red") : color("stone")) : on ? (s.alt ? color("gold") : color("gold_light")) : s.alt ? color("ink_deep") : color("stone");
        return (
          <div key={k} style={{ position: "absolute", left: x - 130, top: 330 - (1 - a) * 40, width: 260, opacity: a, display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
            <div style={{ width: 230, height: 230, borderRadius: "50%", border: `4px solid ${col}`, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: on ? `0 0 40px rgba(194,164,105,.45)` : "none" }}>
              <SenseIcon kind={k} size={140} col={col} />
            </div>
            <div style={{ fontFamily: headlineFont, fontWeight: 700, fontSize: 52, color: col }}>{labels[k]}</div>
          </div>
        );
      })}
      </AbsoluteFill>
    </Ground>
  );
};

/* ───────── renderers ───────── */
const KB: React.FC<{ s: Shot }> = ({ s }) => {
  const img = imageOf(s);
  const ph = placeholderOf(s);
  if (!img) return <PlaceholderSlate id={ph ?? "C??"} s={s} />;
  const I = IMAGES[img];
  const small = img === "A03";
  if (small)
    return (
      <AbsoluteFill>
        <Backdrop s={s} img={boardOf(s)} blur={2} light={0.6} />
        <TornPaperInsert image={I.file} x={960} y={500} w={760} aspect={4 / 3} rotate={-2} bw={false} caption="نسخة متحفية حديثة" seed={s.shot_id} />
      </AbsoluteFill>
    );
  if (img === "C12")
    return (
      <AbsoluteFill>
        <Backdrop s={s} img={boardOf(s)} blur={2} light={0.58} />
        <TornPaperInsert image={I.file} x={760} y={530} w={520} aspect={1365 / 1725} rotate={-2.5} bw caption="الجنرال ويليام سيمبسون · قائد الجيش التاسع" seed={s.shot_id} />
        <HandNote text="أشاد بالخدعة كتابيًا" x={1500} y={430} at={0.8} arrowTo={{ x: 1080, y: 520 }} seed={s.shot_id} />
      </AbsoluteFill>
    );
  const fx = 0.3 + seedN(s, "fx") * 0.4, fy = 0.3 + seedN(s, "fy") * 0.35;
  return (
    <ForensicKenBurns image={I.file} dur={s.dur} focus={{ x: fx, y: fy }} zoom={1.08} startZoom={1.0} filter={I.archive ? "grayscale(1) contrast(1.12)" : undefined} />
  );
};

const PX: React.FC<{ s: Shot }> = ({ s }) => {
  const img = imageOf(s);
  if (!img) return <PlaceholderSlate id={placeholderOf(s) ?? "C??"} s={s} />;
  const sig = assetList(s).includes("B11");
  return (
    <AbsoluteFill>
      <DriftImage file={IMAGES[img].file} dur={s.dur} seed={s.shot_id} bw={IMAGES[img].archive} />
      {sig && (
        <AbsoluteFill style={{ opacity: 0.35, mixBlendMode: "screen" }}>
          <Signature s={{ ...s, visual: s.visual + " All three" }} />
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

const HL: React.FC<{ s: Shot }> = ({ s }) => {
  const img = imageOf(s);
  const note = quoteOf(s.visual) || cleanOn(s.on_screen);
  const cx = 600 + seedN(s, "cx") * 700, cy = 380 + seedN(s, "cy") * 260;
  if (assetList(s).includes("B11") || assetList(s).includes("B06")) return <Signature s={s} />;
  if (!img) {
    // text highlight on paper (B02 map / B03 type / C* doc)
    if (assetList(s)[0] === "B02") return <MAP s={s} />;
    if (has(s, "Number field stays empty")) return <EmptyField s={s} />;
    return (
      <Sheet s={s}>
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
          <HandNoteBlock text={note || shortVo(s.vo_text)} />
        </AbsoluteFill>
        <HandCircle cx={960} cy={540} rx={520} ry={150} at={0.4} seed={s.shot_id} />
      </Sheet>
    );
  }
  return (
    <AbsoluteFill>
      <DriftImage file={IMAGES[img].file} dur={s.dur} seed={s.shot_id} bw={IMAGES[img].archive} fog={false} />
      <HandCircle cx={cx} cy={cy} rx={170} ry={110} at={0.3} seed={s.shot_id} />
      {note && isArabic(note) && <HandNote text={note} x={Math.min(1800, cx + 420)} y={cy - 150} at={0.6} arrowTo={{ x: cx + 120, y: cy - 60 }} seed={s.shot_id} />}
    </AbsoluteFill>
  );
};

/** «كم روحًا بالضبط؟» — a ledger field that deliberately stays empty (no unproven number on screen). */
const EmptyField: React.FC<{ s: Shot }> = ({ s }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { color, headlineFont, handFont, monoFont } = useTheme();
  const cur = Math.floor(frame / (fps * 0.5)) % 2 === 0;
  const a = prog(frame, fps, 0.9, 1.4);
  return (
    <Sheet s={s}>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 40, direction: "rtl" }}>
        <div style={{ fontFamily: monoFont, fontSize: 28, letterSpacing: 4, color: color("stone"), direction: "ltr" }}>CASE 23 · FIELD 7 · LIVES SAVED</div>
        <div style={{ fontFamily: headlineFont, fontWeight: 700, fontSize: 96, color: color("ink_deep") }}>كم روحًا بالضبط؟</div>
        <div style={{ width: 900, height: 150, border: `4px solid ${color("stone")}`, background: "rgba(138,127,107,.12)", display: "flex", alignItems: "center", justifyContent: "flex-start", padding: "0 40px" }}>
          <div style={{ width: 6, height: 90, background: color("ink_deep"), opacity: cur ? 0.8 : 0 }} />
        </div>
        <div style={{ fontFamily: handFont, fontSize: 54, color: color("seal_red"), opacity: a, transform: `rotate(-3deg)` }}>لا يمكن قياسه بدقة</div>
      </AbsoluteFill>
    </Sheet>
  );
};

const HandNoteBlock: React.FC<{ text: string }> = ({ text }) => {
  const { color, headlineFont } = useTheme();
  return <div style={{ fontFamily: headlineFont, fontWeight: 700, fontSize: 92, color: color("ink_deep"), direction: "rtl", textAlign: "center", maxWidth: 1500 }}>{text}</div>;
};

const KT: React.FC<{ s: Shot }> = ({ s }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { color, headlineFont, monoFont } = useTheme();
  const on = cleanOn(s.on_screen);
  let text = on && !on.startsWith("الفصل") ? on : quoteOf(s.visual) || on || shortVo(s.vo_text, 5);
  if (on.startsWith("الفصل")) text = quoteOf(s.visual) || shortVo(s.vo_text, 5);
  const strike = has(s, "struck", "strike-through", "Red strike");
  const paper = !!s.alt;
  const push = 1 + 0.05 * prog(frame, fps, 0, s.dur, (t) => t);
  const words = text.split(/\s+/);
  const big = text.length < 14 ? 170 : text.length < 28 ? 120 : text.length < 60 ? 84 : 60;
  const isNum = /^[\d,.:≈ ]+$|^\d/.test(text.replace(/[^\d\s,.:≈]/g, "").trim()) && /\d/.test(text) && text.length < 24;
  const ls = prog(frame, fps, 0.6, 1.0);
  return (
    <Ground s={s}>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", padding: "0 140px", transform: `scale(${push})`, textShadow: paper ? "none" : "0 4px 24px rgba(0,0,0,.65)" }}>
        <div style={{ direction: "rtl", textAlign: "center", fontFamily: isNum ? monoFont : headlineFont, fontWeight: 700, fontSize: big, lineHeight: 1.25, color: paper ? color("ink_deep") : isNum ? color("gold_light") : color("parchment"), position: "relative" }}>
          {words.map((w, i) => {
            const a = prog(frame, fps, 0.08 + i * 0.09, 0.38 + i * 0.09);
            return (
              <span key={i} style={{ display: "inline-block", opacity: a, transform: `translateY(${(1 - a) * 26}px)`, marginLeft: big * 0.25, color: /؟/.test(w) ? color("seal_red") : undefined }}>
                {w}
              </span>
            );
          })}
          {strike && <div style={{ position: "absolute", left: 0, right: 0, top: "52%", height: big * 0.09, background: color("seal_red"), transformOrigin: "right", transform: `scaleX(${ls})` }} />}
        </div>
      </AbsoluteFill>
      {has(s, "«خطأ» stamp", "stamped red") && <StampHit text={has(s, "عمدًا") ? "عمدًا" : "خطأ"} x={1380} y={300} at={0.5} />}
    </Ground>
  );
};

const ARC: React.FC<{ s: Shot }> = ({ s }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { color, monoFont, headlineFont, bodyFont } = useTheme();
  const img = imageOf(s);
  const on = cleanOn(s.on_screen);
  const quote = on || quoteOf(s.visual);
  const ph = placeholderOf(s);
  const stamp = /stamp/.test(s.sfx) || has(s, "stamp", "Stamp", "seal");
  const env = has(s, "envelope", "Envelope", "File closes", "Box of files");
  const z = 1 + 0.05 * prog(frame, fps, 0, s.dur, (t) => t);
  return (
    <AbsoluteFill>
      <Backdrop s={s} img={boardOf(s)} blur={2} light={0.6} />
      <AbsoluteFill style={{ transform: `scale(${z})` }}>
        {img ? (
          <TornPaperInsert image={IMAGES[img].file} x={820} y={500} w={900} aspect={IMAGES[img].archive ? 1.28 : 16 / 9} rotate={-2.5} bw={IMAGES[img].archive} seed={s.shot_id} />
        ) : (
          <div style={{ position: "absolute", left: 360, top: 120, width: 1200, height: 800, background: "#f7f0e1", boxShadow: "0 30px 60px rgba(0,0,0,.35)", transform: `rotate(${(seedN(s, "r") - 0.5) * 4}deg)`, padding: "70px 90px", display: "flex", flexDirection: "column", gap: 30 }}>
            <div style={{ fontFamily: monoFont, fontSize: 24, letterSpacing: 4, color: color("stone"), direction: "ltr" }}>
              {env ? "ENVELOPE · SEALED" : ph === "C13" ? "OFFICIAL HISTORY · 23RD HQ SPECIAL TROOPS · 1945 · (نص مقتبس)" : ph === "C14" ? "CONGRESSIONAL RECORD · GHOST ARMY GOLD MEDAL ACT · (نص مقتبس)" : "23RD HQ SPECIAL TROOPS · CASE FILE"}
            </div>
            <div style={{ height: 2, background: color("stone"), opacity: 0.4 }} />
            {quote ? (
              <div style={{ fontFamily: isArabic(quote) ? headlineFont : monoFont, fontWeight: 700, fontSize: quote.length > 60 ? 50 : 66, lineHeight: 1.45, color: color("ink_deep"), direction: isArabic(quote) ? "rtl" : "ltr", textAlign: isArabic(quote) ? "right" : "left" }}>
                {quote}
              </div>
            ) : (
              <TypewriterText text={shortVo(s.vo_text, 9)} size={46} at={0.2} />
            )}
            {[0, 1, 2, 3].map((i) => (
              <div key={i} style={{ height: 14, width: `${70 + random(s.shot_id + i) * 28}%`, background: color("stone"), opacity: 0.18, alignSelf: "flex-end" }} />
            ))}
          </div>
        )}
      </AbsoluteFill>
      {stamp && <StampHit text={has(s, "DECLASSIFIED") ? "DECLASSIFIED" : has(s, "يُكشف") ? "يُكشف لاحقًا" : "سرّي"} x={1420} y={260} at={0.45} />}
      {img && quote && <Caption text={quote} dark />}
      <span style={{ display: "none", fontFamily: bodyFont }} />
    </AbsoluteFill>
  );
};

const LOG: React.FC<{ s: Shot }> = ({ s }) => {
  const { color, monoFont } = useTheme();
  const on = cleanOn(s.on_screen);
  const text = on || quoteOf(s.visual) || shortVo(s.vo_text, 10);
  return (
    <AbsoluteFill>
      <Backdrop s={s} img={boardOf(s)} blur={2} light={0.6} />
      <div style={{ position: "absolute", left: 260, top: 150, width: 1400, height: 780, background: "#f4ecd9", boxShadow: "0 25px 60px rgba(0,0,0,.35)", padding: "70px 90px" }}>
        <div style={{ fontFamily: monoFont, fontSize: 26, letterSpacing: 4, color: color("seal_red"), direction: "ltr", marginBottom: 40 }}>LOG · W/T · {s.shot_id}</div>
        <TypewriterText text={text} size={text.length > 50 ? 46 : 60} at={0.15} cps={22} />
      </div>
    </AbsoluteFill>
  );
};

const PC: React.FC<{ s: Shot }> = ({ s }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { color, headlineFont, monoFont } = useTheme();
  if (assetList(s).includes("B11") || has(s, "Org chart", "icon", "cut-outs")) return <Signature s={s} />;
  const on = cleanOn(s.on_screen);
  const cols = 22, rows = 9;
  const tanks = has(s, "tank", "Tank", "crates", "Curtain", "curtain");
  return (
    <Sheet s={s}>
      {tanks ? (
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", gap: 80, flexDirection: "row-reverse" }}>
          {[0, 1, 2].map((i) => {
            const a = prog(frame, fps, 0.2 + i * 0.35, 0.6 + i * 0.35);
            const mark = has(s, "half-hidden", "Middle") ? (i === 1 ? "✓" : "✗") : has(s, "✗") ? "✗" : "";
            return (
              <div key={i} style={{ opacity: a, transform: `translateY(${(1 - a) * 40}px) rotate(${(i - 1) * 2}deg)`, display: "flex", flexDirection: "column", alignItems: "center", gap: 20 }}>
                <svg width={380} height={200} viewBox="0 0 380 200">
                  <rect x="30" y="90" width="320" height="70" rx="20" fill={color("ink_deep")} />
                  <rect x="120" y="50" width="140" height="50" rx="12" fill={color("ink_deep")} />
                  <rect x="250" y="66" width="120" height="14" fill={color("ink_deep")} />
                  {i === 1 && has(s, "half-hidden", "Middle") && <rect x="20" y="40" width="250" height="130" fill={color("sepia_archive")} opacity={0.75} />}
                  {i === 2 && has(s, "fully hidden") && <rect x="10" y="30" width="360" height="150" fill={color("sepia_archive")} opacity={0.95} />}
                </svg>
                {mark && <div style={{ fontFamily: headlineFont, fontSize: 90, color: mark === "✓" ? color("gold") : color("seal_red") }}>{mark}</div>}
              </div>
            );
          })}
        </AbsoluteFill>
      ) : (
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
          <svg width={1500} height={640} viewBox={`0 0 ${cols * 60} ${rows * 70}`}>
            {Array.from({ length: cols * rows }).map((_, i) => {
              const c = i % cols, r = Math.floor(i / cols);
              const a = prog(frame, fps, 0.1 + (i / (cols * rows)) * Math.min(2.2, s.dur * 0.6), 0.3 + (i / (cols * rows)) * Math.min(2.2, s.dur * 0.6));
              const ghost = has(s, "multiply", "phantom", "huge") && r > 3;
              return (
                <g key={i} transform={`translate(${c * 60 + 30},${r * 70 + 12})`} opacity={a * (ghost ? 0.45 : 1)}>
                  <circle cx="0" cy="8" r="8" fill={ghost ? color("gold") : color("ink_deep")} />
                  <path d="M-11 20 L11 20 L9 52 L-9 52 Z" fill={ghost ? color("gold") : color("ink_deep")} />
                </g>
              );
            })}
          </svg>
        </AbsoluteFill>
      )}
      {on && (
        <div style={{ position: "absolute", top: 60, right: 120, fontFamily: /\d/.test(on) ? monoFont : headlineFont, fontWeight: 700, fontSize: 96, color: color("seal_red"), direction: "rtl" }}>{on}</div>
      )}
    </Sheet>
  );
};

/* ───────── schematic map (rough cut — final uses Natural Earth geography) ───────── */
const RHINE = "M 1190 -20 C 1120 150, 1215 300, 1135 430 S 1010 650, 1060 800 S 1185 1000, 1125 1100";
const CITIES: [string, number, number][] = [["فيزل", 1185, 235], ["راينبرغ", 1080, 360], ["كريفلد", 900, 520], ["فيرسن", 740, 640], ["دوسلدورف", 1110, 770], ["مونشنغلادباخ", 700, 770]];
const MAP: React.FC<{ s: Shot }> = ({ s }) => {
  const { color, headlineFont, bodyFont } = useTheme();
  const v = s.visual;
  const ink = /Ink|real|crossing zone|Ink arrows|cross the Rhine/.test(v);
  const gold = /Gold|decoy|ghost copies|Fake network|dummy/.test(v);
  const red = /Red dashed|German|reserves|estimate|red/.test(v);
  const route = /route|Route|pins|Normandy|Tennessee|Bouzonville|US map|dives|Tactical|wind/.test(v);
  const D = s.dur;
  const routes: { d: string; at: number; dur?: number; dashed?: boolean; colorKey?: string }[] = [{ d: RHINE, at: 0, dur: 0.01, colorKey: "stone" }];
  if (route) routes.push({ d: "M 160 930 C 480 760, 760 660, 1120 440", at: 0.2, dur: Math.min(2.5, D * 0.6), dashed: true, colorKey: "ink_deep" });
  if (ink) routes.push({ d: "M 640 420 L 1060 300", at: 0.3, dur: 1.2, colorKey: "ink_deep" }, { d: "M 660 500 L 1080 390", at: 0.6, dur: 1.2, colorKey: "ink_deep" });
  if (gold) routes.push({ d: "M 560 830 L 1000 760", at: 0.3, dur: 1.2, colorKey: "gold" }, { d: "M 600 700 L 1000 680", at: 0.6, dur: 1.2, colorKey: "gold" });
  if (red) routes.push({ d: "M 1600 260 C 1500 420, 1420 560, 1260 720", at: 0.5, dur: 1.4, dashed: true, colorKey: "seal_red" });
  const regions = /casualty|heat/.test(v) ? [{ d: "M 1060 380 C 1160 400, 1170 520, 1080 560 C 1000 560, 990 420, 1060 380 Z", at: 0.4, colorKey: "seal_red", opacity: 0.55 }] : [];
  const on = cleanOn(s.on_screen);
  const fx = route ? 900 : ink && !gold ? 1000 : gold && !ink ? 900 : 960;
  const fy = route ? 600 : ink && !gold ? 380 : gold && !ink ? 720 : 540;
  const mr = jit(s.shot_id + "mr") * 1.2;
  return (
    <AbsoluteFill>
      <Backdrop s={s} img={IMAGES[(s.i ?? 0) % 2 ? "R18" : "R17"].file} blur={3} light={0.55} />
      <AbsoluteFill style={{ transform: `scale(.8) rotate(${mr}deg)`, boxShadow: "0 30px 60px rgba(0,0,0,.65)", overflow: "hidden" }}>
      <MapRegion dur={D} routes={routes} regions={regions} focus={{ x: fx, y: fy, zoom: 1.08 }}>
        {/* atlas plate texture: graticule + relief wash + fold lines (no flat ground) */}
        <AbsoluteFill style={{ background: "radial-gradient(ellipse at 30% 70%, rgba(138,127,107,.28), transparent 45%), radial-gradient(ellipse at 75% 25%, rgba(111,138,154,.18), transparent 40%), linear-gradient(115deg, rgba(169,138,75,.12), transparent 50%, rgba(28,27,25,.10))" }} />
        <AbsoluteFill style={{ backgroundImage: "repeating-linear-gradient(0deg, rgba(77,104,120,.16) 0 1px, transparent 1px 120px), repeating-linear-gradient(90deg, rgba(77,104,120,.16) 0 1px, transparent 1px 120px)" }} />
        <AbsoluteFill style={{ background: "linear-gradient(90deg, transparent 49.7%, rgba(0,0,0,.10) 50%, rgba(255,255,255,.18) 50.3%, transparent 50.8%), linear-gradient(0deg, transparent 49.6%, rgba(0,0,0,.08) 50%, transparent 50.6%)" }} />
        <svg width={220} height={220} viewBox="0 0 100 100" style={{ position: "absolute", left: 120, top: 110, opacity: 0.55 }}>
          <circle cx="50" cy="50" r="44" fill="none" stroke="#4d6878" strokeWidth="1.2" /><circle cx="50" cy="50" r="30" fill="none" stroke="#4d6878" strokeWidth=".6" />
          <path d="M50 4 L56 50 L50 96 L44 50 Z" fill="#1C1B19" opacity=".7" /><path d="M4 50 L50 44 L96 50 L50 56 Z" fill="#4d6878" opacity=".6" />
          <text x="50" y="16" textAnchor="middle" fontSize="9" fill="#B23A2E" fontFamily="IBM Plex Mono">N</text>
        </svg>
        <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
          <path d={RHINE} fill="none" stroke="#6f8a9a" strokeWidth={16} opacity={0.55} strokeLinecap="round" />
        </svg>
        {!route && CITIES.map(([n, x, y]) => (
          <div key={n} style={{ position: "absolute", left: x - 8, top: y - 8, display: "flex", alignItems: "center", gap: 10, direction: "rtl" }}>
            <div style={{ width: 16, height: 16, borderRadius: 8, background: color("ink_deep") }} />
            <span style={{ fontFamily: bodyFont, fontSize: 30, color: color("ink_deep") }}>{n}</span>
          </div>
        ))}
        <div style={{ position: "absolute", left: 1215, top: 120, fontFamily: headlineFont, fontStyle: "italic", fontSize: 38, color: "#4d6878" }}>الراين</div>
      </MapRegion>
      </AbsoluteFill>
      <Tape x={110} y={40} r={-10} /> <Tape x={1660} y={46} r={8} /> <Tape x={130} y={1000} r={7} />
      {on && <Caption text={on} dark />}
      <div style={{ position: "absolute", left: 60, top: 980, fontFamily: bodyFont, fontSize: 22, color: color("ink_deep"), opacity: 0.7, direction: "rtl" }}>
        خريطة تخطيطية · حبر = حقيقي · ذهبي = وهمي · أحمر متقطع = تقدير ألماني
      </div>
    </AbsoluteFill>
  );
};

const YEARS = /(19[4-9]\d|20[0-2]\d)/g;
const TL: React.FC<{ s: Shot }> = ({ s }) => {
  const { color, monoFont } = useTheme();
  const ys = Array.from(new Set(((cleanOn(s.on_screen) + " " + s.visual).match(YEARS) ?? []).map(Number))).sort();
  const base = ys.length >= 2 ? ys : ys.length === 1 ? [ys[0] - 1, ys[0], ys[0] + 1] : [1944, 1945];
  const events = base.map((y, i) => ({ year: y, label: "", t: 0.2 + i * Math.min(1.2, (s.dur - 0.6) / base.length) }));
  const on = cleanOn(s.on_screen);
  return (
    <Ground s={s}>
      <RedTimeline events={events} bg="none" />
      {on && !/^\d{4}$/.test(on) && <div style={{ position: "absolute", top: 200, width: "100%", textAlign: "center", fontFamily: /[\u0600-\u06FF]/.test(on) ? undefined : monoFont, fontSize: 64, color: s.alt ? color("ink_deep") : color("gold_light"), direction: "rtl" }}>{on}</div>}
    </Ground>
  );
};

const STOCK: React.FC<{ s: Shot }> = ({ s }) => <PlaceholderSlate id={placeholderOf(s) ?? "C??"} s={s} />;

const RENDER: Record<string, React.FC<{ s: Shot }>> = { KB, PX, HL, KT, ARC, LOG, PC, MAP, TL, STOCK };

/* ───────── investigation layer ───────── */
/** chapter card = case folder sliding onto the evidence board (≤1.5 s), stamped «قيد التحقيق». */
const CaseFolderCard: React.FC<{ s: Shot; n: number; title: string; dur: number }> = ({ s, n, title, dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { color, headlineFont, monoFont } = useTheme();
  const a = prog(frame, fps, 0, 0.35, DOC_EASE);
  const out = prog(frame, fps, dur - 0.25, dur);
  return (
    <AbsoluteFill style={{ opacity: 1 - out }}>
      <Backdrop s={s} img={IMAGES.R21.file} blur={2.5} light={0.55} />
      <div style={{ position: "absolute", left: 360, top: 200 + (1 - a) * 420, width: 1200, height: 640, transform: `rotate(${-1.5 + (1 - a) * 6}deg)`, filter: "drop-shadow(0 30px 40px rgba(0,0,0,.6))" }}>
        <div style={{ position: "absolute", right: 80, top: -52, width: 330, height: 66, background: "#c9a86a", borderRadius: "14px 14px 0 0", fontFamily: monoFont, fontSize: 26, letterSpacing: 4, color: "#4a3a1e", display: "flex", alignItems: "center", justifyContent: "center" }}>CASE 23 · FILE 0{n}</div>
        <div style={{ width: "100%", height: "100%", background: "linear-gradient(170deg,#dcbd80,#c7a463 60%,#b08c50)", borderRadius: 10, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 18 }}>
          <div style={{ fontFamily: headlineFont, fontSize: 56, color: "#5a4522", direction: "rtl" }}>الملف {n} من 7</div>
          <div style={{ fontFamily: headlineFont, fontWeight: 700, fontSize: 150, color: color("ink_deep"), direction: "rtl", lineHeight: 1.1 }}>{title}</div>
          <div style={{ display: "flex", gap: 14, marginTop: 20, flexDirection: "row-reverse" }}>
            {Array.from({ length: 7 }).map((_, k) => (
              <div key={k} style={{ width: 70, height: 16, borderRadius: 3, background: k + 1 < n ? color("ink_deep") : k + 1 === n ? color("seal_red") : "rgba(28,27,25,.18)" }} />
            ))}
          </div>
        </div>
        <Tape x={-30} y={30} r={-30} />
      </div>
      <StampHit text="قيد التحقيق" x={1400} y={300} at={0.45} />
    </AbsoluteFill>
  );
};

/** manila evidence tag on proof shots: «دليل رقم 07 / 41». */
const EvidenceTag: React.FC<{ n: number }> = ({ n }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { monoFont, headlineFont } = useTheme();
  const a = prog(frame, fps, 0.25, 0.6, DOC_EASE);
  return (
    <div style={{ position: "absolute", left: 60, top: 110, transform: `translateX(${(1 - a) * -260}px) rotate(-4deg)`, opacity: a, filter: "drop-shadow(0 8px 10px rgba(0,0,0,.5))" }}>
      <div style={{ width: 230, padding: "14px 18px 14px 40px", background: "linear-gradient(170deg,#e2c68c,#caa765)", clipPath: "polygon(16% 0,100% 0,100% 100%,16% 100%,0 50%)", direction: "rtl" }}>
        <div style={{ fontFamily: monoFont, fontSize: 16, letterSpacing: 3, color: "#5a4522", direction: "ltr", textAlign: "right" }}>EVIDENCE</div>
        <div style={{ fontFamily: headlineFont, fontWeight: 700, fontSize: 34, color: "#2a2116" }}>دليل رقم {String(n).padStart(2, "0")}</div>
        <div style={{ fontFamily: monoFont, fontSize: 15, color: "#5a4522", direction: "ltr", textAlign: "right" }}>{n} / {EVID_TOTAL}</div>
      </div>
      <div style={{ position: "absolute", left: 20, top: "50%", width: 14, height: 14, marginTop: -7, borderRadius: "50%", background: "#3a2f22" }} />
    </div>
  );
};

/** paper-collage bits — varied per shot (never the same template twice in a row). */
const Collage: React.FC<{ s: Shot; designed: boolean; hasCaption: boolean }> = ({ s, designed, hasCaption }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { handFont, monoFont } = useTheme();
  const i = s.i ?? 0;
  const r = seedN(s, "col");
  const variant = (i + Math.floor(r * 3)) % 5; // 0 print-frame · 1 question scrap · 2 photo chip · 3 typed strip · 4 clean
  if (s.dur < 1.6 || variant === 4) return null;
  const a = prog(frame, fps, 0.3, 0.7, DOC_EASE);
  const meta = CH_META[s.chapter];
  if (variant === 0 && !designed)
    return (
      <AbsoluteFill style={{ pointerEvents: "none" }}>
        <AbsoluteFill style={{ boxShadow: "inset 0 0 0 26px #efe6d2, inset 0 0 0 28px rgba(0,0,0,.25)" }} />
        <Tape x={40} y={6} r={-35} /> <Tape x={1740} y={10} r={32} />
      </AbsoluteFill>
    );
  if (variant === 1 && !hasCaption)
    return (
      <div style={{ position: "absolute", left: 90, bottom: 90, width: 330, padding: "26px 30px 30px", background: "#f6efdc", clipPath: tornClip(s.shot_id + "q", 2.2, 18), transform: `rotate(${-5 + r * 6}deg) translateY(${(1 - a) * 220}px)`, boxShadow: "0 10px 18px rgba(0,0,0,.4)", direction: "rtl" }}>
        <div style={{ fontFamily: monoFont, fontSize: 15, letterSpacing: 2, color: "#B23A2E", direction: "ltr", textAlign: "right" }}>OPEN QUESTION · {meta?.when ?? ""}</div>
        <div style={{ fontFamily: handFont, fontSize: 50, color: "#2a2116", marginTop: 6 }}>{meta?.q ?? "؟"}</div>
      </div>
    );
  if (variant === 2) {
    const l = BG[s.chapter] ?? ["R21"];
    const f = IMAGES[l[(i + 2) % l.length]].file;
    return <PhotoChip file={f} x={r > 0.5 ? 1700 : 230} y={designed ? 860 : 880} r={r > 0.5 ? 5 : -6} at={0.35} w={designed ? 260 : 200} label={designed ? "صلة؟" : undefined} />;
  }
  if (variant === 3)
    return (
      <div style={{ position: "absolute", left: r > 0.5 ? 120 : 1180, top: designed ? 70 : 960, padding: "8px 22px", background: "#efe7d4", transform: `rotate(${(r - 0.5) * 4}deg) translateX(${(1 - a) * (r > 0.5 ? -500 : 500)}px)`, boxShadow: "0 4px 8px rgba(0,0,0,.35)", fontFamily: monoFont, fontSize: 22, letterSpacing: 3, color: "#2a2116" }}>
        CASE 23 · {s.shot_id} · {meta?.when.split(" · ")[0] ?? ""} · CLASSIFIED
      </div>
    );
  return null;
};

/** persistent HUD: the case is open — «التحقيق مستمر». */
const CaseHUD: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { monoFont, bodyFont } = useTheme();
  const t = frame / fps;
  const cur = [...SHOTS].reverse().find((s) => s.start <= t) ?? SHOTS[0];
  const meta = CH_META[cur.chapter];
  const blink = 0.45 + 0.55 * Math.abs(Math.sin(t * 2.2));
  const fade = interpolate(t, [E1_FINAL_DURATION_S - 3, E1_FINAL_DURATION_S - 1], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  if (t < 4) return null; // first frame = strongest image, nothing on top
  return (
    <div style={{ position: "absolute", right: 44, top: 34, direction: "rtl", textAlign: "right", opacity: fade * interpolate(t, [4, 4.6], [0, 1], { extrapolateRight: "clamp" }) }}>
      <div style={{ fontFamily: bodyFont, fontSize: 22, color: "rgba(243,235,219,.85)", display: "flex", alignItems: "center", gap: 10, justifyContent: "flex-start" }}>
        <span style={{ width: 12, height: 12, borderRadius: 6, background: "#B23A2E", opacity: blink, boxShadow: "0 0 10px rgba(178,58,46,.8)" }} />
        التحقيق مستمر · ملف القضية 23
      </div>
      <div style={{ fontFamily: monoFont, fontSize: 18, letterSpacing: 2, color: "rgba(194,164,105,.85)", marginTop: 4 }}>{meta?.when ?? ""}</div>
    </div>
  );
};

/* ───────── one shot ───────── *//* ───────── one shot ───────── */
const ShotView: React.FC<{ s: Shot; idx: number }> = ({ s, idx }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const R = RENDER[s.technique] ?? KT;
  const on = s.on_screen;
  const chapter = on.startsWith("الفصل");
  const cardDur = chapter ? Math.min(1.5, s.dur * 0.45) : 0;
  const ai = s.technique !== "MAP" && !(s.technique === "ARC" && !imageOf(s)) && (assetList(s).some((a) => a.startsWith("R")) || on.includes(AI_TAG));
  const img = imageOf(s);
  const m = on.match(/^الفصل (\d) · (.+)$/);
  const designed = ["KT", "TL", "PC", "LOG", "ARC", "MAP"].includes(s.technique) || !img;
  const ev = EVID[s.shot_id];
  // 3-frame dip between shots keeps cuts readable in the rough cut
  const fadeIn = interpolate(frame, [0, 3], [0.6, 1], { extrapolateRight: "clamp" });
  // pacing fix: shots longer than 4.2 s get a motivated punch-in at mid-shot (reads as a new framing)
  const body = s.dur - cardDur;
  const punchAt = cardDur + body / 2;
  const punch = body > 4.2 && frame >= punchAt * fps ? 1.14 : 1;
  const po = `${30 + random(s.shot_id + "po") * 40}% ${35 + random(s.shot_id + "pv") * 30}%`;
  const last = idx === SHOTS.length - 1;
  const outro = last ? interpolate(frame / fps, [s.dur - 2.2, s.dur - 0.2], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 1;
  return (
    <AbsoluteFill style={{ opacity: (idx === 0 ? 1 : fadeIn) * outro }}>
      <AbsoluteFill style={{ transformOrigin: po, transform: `scale(${punch})` }}>
        <Sequence from={Math.round(cardDur * fps)} layout="none">
          <R s={{ ...s, dur: body }} />
        </Sequence>
      </AbsoluteFill>
      {frame >= cardDur * fps && idx > 0 && s.technique !== "MAP" && (
        <Sequence from={Math.round(cardDur * fps)} layout="none">
          <Collage s={{ ...s, dur: body }} designed={designed} hasCaption={s.shot_id === "E1-003" || !!(img && IMAGES[img].archive)} />
        </Sequence>
      )}
      {ev && idx > 0 && frame >= cardDur * fps && (
        <Sequence from={Math.round(cardDur * fps)} layout="none">
          <EvidenceTag n={ev} />
        </Sequence>
      )}
      {chapter && frame < cardDur * fps && <CaseFolderCard s={s} n={Number(m?.[1] ?? 1)} title={m?.[2] ?? on} dur={cardDur} />}
      {ai && frame >= cardDur * fps && <CornerTag text="إعادة تصور · AI" />}
      {img && IMAGES[img].archive && <CreditTag text={IMAGES[img].credit} />}
      {s.shot_id === "E1-003" && <Caption text="المشاهد الدرامية إعادة تمثيل. الوقائع موثّقة." at={0.4} />}
    </AbsoluteFill>
  );
};

/** torn-paper transitions: every chapter boundary + every ~6th cut where the technique changes. */
const WIPES: { at: number; seed: string; dir: 1 | -1 }[] = SHOTS.flatMap((s, i) => {
  if (i === 0) return [];
  const prev = SHOTS[i - 1];
  const chapterCut = s.chapter !== prev.chapter;
  const pick = i % 6 === 3 && s.technique !== prev.technique;
  return chapterCut || pick ? [{ at: s.start, seed: s.shot_id, dir: (i % 2 ? -1 : 1) as 1 | -1 }] : [];
});

export const E1Final: React.FC<{ brand: Brand; audio?: string }> = ({ brand, audio = P + "audio/E1_FINAL_MIX.wav" }) => {
  const { fps, width, height } = useVideoConfig();
  return (
    <ThemeProvider brand={brand} width={width} height={height} aspect="16x9">
      <AbsoluteFill style={{ backgroundColor: "#1C1B19" }}>
        {SHOTS.map((s, i) => {
          const from = Math.round(s.start * fps);
          const to = i + 1 < SHOTS.length ? Math.round(SHOTS[i + 1].start * fps) : Math.round(E1_FINAL_DURATION_S * fps);
          return (
            <Sequence key={s.shot_id} from={from} durationInFrames={Math.max(1, to - from)} name={`${s.shot_id} L${s.script_line} ${s.technique}`}>
              <ShotView s={{ ...s, dur: (to - from) / fps, alt: i % 2 === 1, i }} idx={i} />
            </Sequence>
          );
        })}
        {WIPES.map((w) => (
          <Sequence key={"w" + w.seed} from={Math.max(0, Math.round((w.at - 0.3) * fps))} durationInFrames={Math.round(0.6 * fps)} name={`wipe ${w.seed}`}>
            <TornWipe dur={0.6} dir={w.dir} seed={w.seed} />
          </Sequence>
        ))}
        <FilmLook grain={0.3} vignette={0.22} />
        <CaseHUD />
        {audio && <Audio src={staticFile(audio)} />}
      </AbsoluteFill>
    </ThemeProvider>
  );
};
