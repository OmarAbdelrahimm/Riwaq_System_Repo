import React from "react";
import { AbsoluteFill, Audio, Img, Sequence, interpolate, random, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThemeProvider, useTheme } from "../engine/theme";
import type { Brand } from "../engine/types";
import {
  FilmLook, ForensicKenBurns, HandCircle, HandNote, TypewriterText, StampHit, MapRegion, RedTimeline,
  ArcadeProgress, TornPaperInsert, prog, DOC_EASE, src,
} from "../components/doc";
import shotsJson from "../../episode/E1_GHOST_ARMY/phase2/scene_map.json";

/**
 * E1 «الجيش الشبح»: PHASE 3 ROUGH CUT (pacing / structure, not final motion).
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
}
const SHOTS = shotsJson as unknown as Shot[];
export const E1_RC_DURATION_S = 876.667;

const P = "projects/E1_GHOST_ARMY/";
const IMAGES: Record<string, { file: string; credit: string; archive: boolean }> = {
  A02: { file: P + "archive/A02_DummyShermanTank.jpg", credit: "U.S. Army · Public Domain (Wikimedia Commons)", archive: true },
  A05: { file: P + "archive/A05_Pontoon_bridge_Rhine_1945.jpg", credit: "U.S. Army Corps of Engineers · Public Domain", archive: true },
  A03: { file: P + "archive/A03_SpyMuseum_replica_250px.jpg", credit: "Wikimedia Commons · CC0 · نسخة متحفية حديثة", archive: false },
  ...Object.fromEntries(["R01", "R02", "R03", "R04", "R05", "R06", "R07", "R08", "R09", "R11"].map((r) => [r, { file: `${P}ai/${r}.jpg`, credit: "إعادة تصور", archive: false }])),
};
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

const PlaceholderSlate: React.FC<{ id: string; s: Shot; dark?: boolean }> = ({ id, s, dark: darkIn }) => {
  const dark = darkIn ?? !s.alt;
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { color, headlineFont, monoFont, bodyFont } = useTheme();
  const z = 1 + 0.05 * prog(frame, fps, 0, s.dur, (t) => t);
  const title = PLACEHOLDER_TITLES[id] ?? id;
  return (
    <AbsoluteFill>
      {dark ? <Ink /> : <Paper />}
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", transform: `scale(${z})` }}>
        <div style={{ width: 1180, height: 640, border: `3px dashed ${color("gold")}`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 26, background: dark ? "rgba(243,235,219,.04)" : "rgba(28,27,25,.04)" }}>
          <div style={{ fontFamily: monoFont, fontSize: 26, letterSpacing: 4, color: color("seal_red") }}>PLACEHOLDER · {id} · ASSET PENDING LICENCE</div>
          <div style={{ fontFamily: headlineFont, fontWeight: 700, fontSize: 70, color: dark ? color("parchment") : color("ink_deep"), direction: "rtl", textAlign: "center", padding: "0 40px" }}>{title}</div>
          <div style={{ fontFamily: bodyFont, fontSize: 28, color: color("stone"), direction: "ltr", maxWidth: 1000, textAlign: "center" }}>{s.visual.slice(0, 120)}</div>
        </div>
      </AbsoluteFill>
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
    <AbsoluteFill>
      {s.alt ? <Paper tint={0.1} /> : <Ink />}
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
    </AbsoluteFill>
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
        <Paper tint={0.15} />
        <TornPaperInsert image={I.file} x={960} y={500} w={760} aspect={4 / 3} rotate={-2} bw={false} caption="نسخة متحفية حديثة" seed={s.shot_id} />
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
    return (
      <AbsoluteFill>
        <Paper />
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
          <HandNoteBlock text={note || shortVo(s.vo_text)} />
        </AbsoluteFill>
        <HandCircle cx={960} cy={540} rx={520} ry={150} at={0.4} seed={s.shot_id} />
      </AbsoluteFill>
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
    <AbsoluteFill>
      {paper ? <Paper /> : <Ink />}
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", padding: "0 140px", transform: `scale(${push})` }}>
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
    </AbsoluteFill>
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
      <Paper tint={0.08} />
      <AbsoluteFill style={{ transform: `scale(${z})` }}>
        {img ? (
          <TornPaperInsert image={IMAGES[img].file} x={820} y={500} w={900} aspect={IMAGES[img].archive ? 1.28 : 16 / 9} rotate={-2.5} bw={IMAGES[img].archive} seed={s.shot_id} />
        ) : (
          <div style={{ position: "absolute", left: 360, top: 120, width: 1200, height: 800, background: "#f7f0e1", boxShadow: "0 30px 60px rgba(0,0,0,.35)", transform: `rotate(${(seedN(s, "r") - 0.5) * 4}deg)`, padding: "70px 90px", display: "flex", flexDirection: "column", gap: 30 }}>
            <div style={{ fontFamily: monoFont, fontSize: 24, letterSpacing: 4, color: color("stone"), direction: "ltr" }}>
              {env ? "ENVELOPE · SEALED" : ph ? `DOCUMENT · ${ph} (facsimile pending)` : "23RD HQ SPECIAL TROOPS · FILE"}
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
      <Paper tint={0.05} />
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
    <AbsoluteFill>
      <Paper />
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
    </AbsoluteFill>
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
  return (
    <AbsoluteFill>
      <MapRegion dur={D} routes={routes} regions={regions} focus={{ x: fx, y: fy, zoom: 1.08 }}>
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
    <AbsoluteFill>
      {s.alt ? <Paper /> : <Ink />}
      <RedTimeline events={events} bg="none" />
      {on && !/^\d{4}$/.test(on) && <div style={{ position: "absolute", top: 200, width: "100%", textAlign: "center", fontFamily: /[\u0600-\u06FF]/.test(on) ? undefined : monoFont, fontSize: 64, color: s.alt ? color("ink_deep") : color("gold_light"), direction: "rtl" }}>{on}</div>}
    </AbsoluteFill>
  );
};

const STOCK: React.FC<{ s: Shot }> = ({ s }) => <PlaceholderSlate id={placeholderOf(s) ?? "C??"} s={s} />;

const RENDER: Record<string, React.FC<{ s: Shot }>> = { KB, PX, HL, KT, ARC, LOG, PC, MAP, TL, STOCK };

/* ───────── one shot ───────── */
const ShotView: React.FC<{ s: Shot; idx: number }> = ({ s, idx }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const R = RENDER[s.technique] ?? KT;
  const on = s.on_screen;
  const chapter = on.startsWith("الفصل");
  const cardDur = chapter ? Math.min(1.5, s.dur * 0.45) : 0;
  const ai = assetList(s).some((a) => a.startsWith("R")) || on.includes(AI_TAG);
  const img = imageOf(s);
  const ph = placeholderOf(s) && !img;
  const m = on.match(/^الفصل (\d) · (.+)$/);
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
      {chapter && frame < cardDur * fps && <ArcadeProgress total={7} current={Number(m?.[1] ?? 1)} title={m?.[2] ?? on} kicker={`الفصل ${m?.[1] ?? ""}`} dur={cardDur} />}
      {ai && frame >= cardDur * fps && <CornerTag text="إعادة تصور · AI" />}
      {ph && <CornerTag text="PLACEHOLDER" red />}
      {img && IMAGES[img].archive && <CreditTag text={IMAGES[img].credit} />}
      {s.shot_id === "E1-003" && <Caption text="المشاهد الدرامية إعادة تمثيل. الوقائع موثّقة." at={0.4} />}
    </AbsoluteFill>
  );
};

export const E1RoughCut: React.FC<{ brand: Brand; audio?: string; from_s?: number }> = ({ brand, audio = P + "audio/E1_ROUGH_MIX.wav" }) => {
  const { fps, width, height } = useVideoConfig();
  return (
    <ThemeProvider brand={brand} width={width} height={height} aspect="16x9">
      <AbsoluteFill style={{ backgroundColor: "#1C1B19" }}>
        {SHOTS.map((s, i) => {
          const from = Math.round(s.start * fps);
          const to = i + 1 < SHOTS.length ? Math.round(SHOTS[i + 1].start * fps) : Math.round(E1_RC_DURATION_S * fps);
          return (
            <Sequence key={s.shot_id} from={from} durationInFrames={Math.max(1, to - from)} name={`${s.shot_id} L${s.script_line} ${s.technique}`}>
              <ShotView s={{ ...s, dur: (to - from) / fps, alt: i % 2 === 1 }} idx={i} />
            </Sequence>
          );
        })}
        <FilmLook grain={0.3} vignette={0.22} />
        {audio && <Audio src={staticFile(audio)} />}
        <RoughWatermark />
      </AbsoluteFill>
    </ThemeProvider>
  );
};

const RoughWatermark: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const mm = Math.floor(t / 60), ss = Math.floor(t % 60);
  return (
    <div style={{ position: "absolute", right: 40, top: 30, fontFamily: "IBM Plex Mono", fontSize: 22, color: "rgba(243,235,219,.55)", letterSpacing: 2 }}>
      ROUGH CUT v1 · DRAFT_VO · {String(mm).padStart(2, "0")}:{String(ss).padStart(2, "0")}
    </div>
  );
};
