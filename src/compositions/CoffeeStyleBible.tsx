import React from "react";
import { AbsoluteFill, Img, Sequence, useCurrentFrame, useVideoConfig } from "remotion";
import { ThemeProvider, useTheme } from "../engine/theme";
import type { Brand } from "../engine/types";
import { FilmLook, HandCircle, HandNote, TypewriterText, HighlightText, TornPaperInsert, RedTimeline, prog, DOC_EASE, DRAW_EASE, src, jit } from "../components/doc";

/**
 * E2 «محاكمة القهوة: مكة 1511» — Phase-0 Style Bible samples (NOT the episode). 3 scenes × 6 s.
 * SIGNATURE «حلقة البُنّ / The Coffee Ring»: the ring a cup leaves on paper is the episode's
 * visual grammar — (1) iris that opens/closes scenes, (2) a stain that lands on the documents
 * (fatwa / decree / proclamation) at the moment they are judged, (3) the route marker on maps.
 *   A: cold open — Mecca night circle (AI reconstruction) opened through a coffee-ring iris
 *   B: signature folio — al-Ghawri's answer on paper, ring lands, red sweep on «التظاهر»
 *   C: paper board + timeline 1450→1675 (archive inserts: Istanbul miniature, London coffeehouse)
 * phase0_ref/ = reference grabs only (gitignored) — re-source from the official pages for Phase 2.
 */
const R = "projects/THE_TRIAL_OF_COFFEE/phase0_ref/";
const AI = "projects/THE_TRIAL_OF_COFFEE/ai/";
/** optional episode tint (needs owner approval) — used ONLY for the ring/stain. */
export const ROAST = "#4A2F1D";

/** Organic coffee-ring stain (SVG turbulence-displaced ring + faint inner wash). */
export const CoffeeRing: React.FC<{ cx: number; cy: number; r: number; at?: number; opacity?: number; seed?: string }> = ({ cx, cy, r, at = 0, opacity = 0.55, seed = "ring" }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const p = prog(frame, fps, at, at + 0.5, DOC_EASE); // soaks in, no bounce
  const id = `cr-${seed}`;
  const sd = Math.abs(Math.round(jit(seed) * 90)) + 3;
  return (
    <svg width={width} height={height} style={{ position: "absolute", inset: 0, pointerEvents: "none", opacity: p * opacity, mixBlendMode: "multiply" }}>
      <defs>
        <filter id={id} x="-20%" y="-20%" width="140%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves={3} seed={sd} />
          <feDisplacementMap in="SourceGraphic" scale={r * 0.09} />
          <feGaussianBlur stdDeviation={1.2} />
        </filter>
        <radialGradient id={`${id}-w`}>
          <stop offset="0%" stopColor={ROAST} stopOpacity={0.05} />
          <stop offset="82%" stopColor={ROAST} stopOpacity={0.14} />
          <stop offset="100%" stopColor={ROAST} stopOpacity={0} />
        </radialGradient>
      </defs>
      <g filter={`url(#${id})`} transform={`rotate(${jit(seed + "a") * 40} ${cx} ${cy})`}>
        <circle cx={cx} cy={cy} r={r * (0.96 + 0.04 * p)} fill={`url(#${id}-w)`} />
        <circle cx={cx} cy={cy} r={r * (0.96 + 0.04 * p)} fill="none" stroke={ROAST} strokeWidth={r * 0.07} strokeOpacity={0.85} />
        <circle cx={cx + r * 0.02} cy={cy - r * 0.01} r={r * 0.9} fill="none" stroke={ROAST} strokeWidth={r * 0.018} strokeOpacity={0.5} />
        {/* the break in the ring where the cup was lifted */}
        <circle cx={cx + r * 0.7} cy={cy + r * 0.72} r={r * 0.06} fill={ROAST} fillOpacity={0.35} />
      </g>
    </svg>
  );
};

/** Ring iris: the scene is revealed through an expanding coffee ring (opens on a VO beat). */
export const RingIris: React.FC<{ cx: number; cy: number; at: number; dur?: number; children: React.ReactNode }> = ({ cx, cy, at, dur = 1.1, children }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const k = prog(frame, fps, at, at + dur, DOC_EASE);
  const maxR = Math.hypot(Math.max(cx, width - cx), Math.max(cy, height - cy)) * 1.05;
  const r = 70 + (maxR - 70) * k;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ clipPath: `circle(${r}px at ${cx}px ${cy}px)` }}>{children}</AbsoluteFill>
      {k < 1 && <CoffeeRing cx={cx} cy={cy} r={r} opacity={0.9 * (1 - k * 0.6)} seed="iris" />}
    </AbsoluteFill>
  );
};

/** Laid paper: warm gradient + fibre turbulence + faint chain lines (never a flat fill). */
export const Parchment: React.FC<{ tone?: number; seed?: string }> = ({ tone = 0, seed = "pp" }) => {
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at 45% 40%, #F6EFDF 0%, #EDE0C6 ${55 - tone * 10}%, #D3BC92 100%)` }}>
      <svg width={width} height={height} style={{ position: "absolute", inset: 0, mixBlendMode: "multiply", opacity: 0.55 }}>
        <filter id={`fib-${seed}`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.012 0.05" numOctaves={4} seed={7} />
          <feColorMatrix type="matrix" values="0 0 0 0 0.55  0 0 0 0 0.42  0 0 0 0 0.26  0 0 0 0.55 0" />
        </filter>
        <rect width={width} height={height} filter={`url(#fib-${seed})`} />
        {Array.from({ length: 14 }).map((_, i) => (
          <line key={i} x1={(i + 0.5) * (width / 14)} x2={(i + 0.5) * (width / 14) + 6} y1={0} y2={height} stroke="#8C6A43" strokeOpacity={0.07} strokeWidth={2} />
        ))}
      </svg>
    </AbsoluteFill>
  );
};

const SourceTag: React.FC<{ text: string; dark?: boolean }> = ({ text, dark }) => {
  const { color, bodyFont } = useTheme();
  return (
    <div style={{ position: "absolute", left: 60, bottom: 50, fontFamily: bodyFont, fontSize: 22, color: color(dark ? "ink_deep" : "parchment"), opacity: 0.75, direction: "rtl" }}>
      {text}
    </div>
  );
};

/* ---------- A: cold open ---------- */
const SceneA: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { color } = useTheme();
  // 2.5D-ish push: plate 1.00→1.06 toward the passed cup (single plate in Phase 0; layers in Phase 2)
  const z = 1 + 0.06 * prog(frame, fps, 0, 6, DOC_EASE);
  const cupX = 0.605, cupY = 0.57; // cup between the two hands (image coords)
  return (
    <AbsoluteFill>
      {/* frame 0 = full strongest image (brief) — the ring iris is a TRANSITION, see Scene B entry */}
        <AbsoluteFill style={{ overflow: "hidden" }}>
          <Img
            src={src(AI + "R01_mecca_night_circle_1511.jpg")}
            style={{ width: "100%", height: "100%", objectFit: "cover", transformOrigin: `${cupX * 100}% ${cupY * 100}%`, transform: `scale(${z})`, filter: "contrast(1.05) saturate(.9)" }}
          />
        </AbsoluteFill>
        <HandCircle cx={1162} cy={616} rx={92} ry={70} at={2.0} colorKey="gold_light" stroke={6} seed="cupA" />
        <div style={{ position: "absolute", right: 80, top: 70, background: color("parchment"), padding: "10px 20px", direction: "rtl", boxShadow: "0 8px 20px rgba(0,0,0,.4)" }}>
          <TypewriterText text="مكة · ليلة ٢٣ ربيع الأول ٩١٧ هـ — ١٥١١م" at={1.1} cps={20} size={32} font="mono" />
        </div>
        {frame < fps * 5.9 && <SourceTag text="إعادة تصور (AI) لمجلس ليلي · الوجوه في الظل · لا تُعرض المقدسات" />}
    </AbsoluteFill>
  );
};

/* ---------- B: SIGNATURE folio ---------- */
const SceneB: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const { color, headlineFont, monoFont } = useTheme();
  // camera on the folio: wide → settles on the judged word
  const k = prog(frame, fps, 0.3, 3.4, DOC_EASE);
  const z = 1 + 0.1 * k;
  const ox = 0.5 + (0.46 - 0.5) * k, oy = 0.5 + (0.52 - 0.5) * k;
  const lineIn = (i: number) => prog(frame, fps, 0.2 + i * 0.25, 0.8 + i * 0.25, DRAW_EASE);
  const T: React.CSSProperties = { fontFamily: headlineFont, fontSize: 64, color: color("ink_deep"), lineHeight: 1.75 };
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ transformOrigin: `${ox * 100}% ${oy * 100}%`, transform: `scale(${z})` }}>
        <Parchment />
        {/* folio margins + ruling */}
        <div style={{ position: "absolute", left: 230, right: 230, top: 120, bottom: 120, border: `2px solid ${color("sepia_archive")}`, outline: `1px solid ${color("sepia_archive")}`, outlineOffset: 10, opacity: 0.55 }} />
        <div style={{ position: "absolute", left: 300, right: 300, top: 190, direction: "rtl", textAlign: "center" }}>
          <div style={{ ...T, fontSize: 40, color: color("sepia_archive"), opacity: lineIn(0) }}>جوابُ السلطان قانصوه الغوري إلى مكة</div>
          <div style={{ width: 380 * lineIn(0), height: 2, background: color("gold"), margin: "8px auto 34px" }} />
          <div style={{ ...T, opacity: lineIn(1) }}>«فليُمنَع شرابُها</div>
          <div style={{ ...T, opacity: lineIn(2) }}>
            <HighlightText text="والتظاهر" at={3.0} size={64} colorKey="ink_deep" barKey="seal_red" barOpacity={0.32} font="headline" /> بشربها
          </div>
          <div style={{ ...T, opacity: lineIn(3) }}>والدَّوَران بها في الأسواق»</div>
        </div>
        <CoffeeRing cx={1290} cy={668} r={150} at={1.6} opacity={0.8} seed="folioB" />
      </AbsoluteFill>
      <HandNote text="الهيئة… لا البُنّ" x={760} y={930} at={3.8} size={60} rotate={-5} colorKey="seal_red" />
      <div style={{ position: "absolute", left: 70, top: 26, fontFamily: monoFont, fontSize: 22, color: color("sepia_archive"), letterSpacing: 3, direction: "ltr" }}>
        THE COFFEE RING · SIGNATURE
      </div>
      <SourceTag dark text="نص مُعاد كتابته (ليس المخطوط الأصلي) · نص المرسوم كما نقله الجزيري · S04 (الصيغ تختلف)" />
      <div style={{ position: "absolute", width, height, pointerEvents: "none" }} />
    </AbsoluteFill>
  );
};

/* ---------- C: board + timeline ---------- */
const SceneC: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const z = 1 + 0.03 * prog(frame, fps, 0, 6);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ transform: `scale(${z})` }}>
        <Parchment tone={1} seed="pc" />
        <CoffeeRing cx={300} cy={240} r={150} at={0} opacity={0.35} seed="boardC1" />
        <TornPaperInsert image={R + "cbl_coffeehouse_1620.jpg"} x={1430} y={330} w={330} aspect={500 / 767} at={0.1} rotate={3} from="right" bw={false} seed="c1" caption="مقهى في إسطنبول · نحو 1620" />
        <TornPaperInsert image={R + "london_coffeehouse_1690s.jpg"} x={560} y={320} w={560} aspect={500 / 324} at={0.6} rotate={-3} from="left" bw={false} seed="c2" caption="مقهى في لندن · تسعينيات القرن 17" />
      </AbsoluteFill>
      <RedTimeline
        y={800}
        bg="none"
        textKey="ink_deep"
        lineKey="seal_red"
        events={[
          { year: 1450, label: "اليمن · ذِكر الليل", t: 0.9 },
          { year: 1511, label: "مكة · المحاكمة", t: 1.5 },
          { year: 1535, label: "القاهرة · الأزهر", t: 2.1 },
          { year: 1554, label: "إسطنبول · أول مقهى", t: 2.7 },
          { year: 1633, label: "مراد الرابع · الإغلاق", t: 3.3 },
          { year: 1675, label: "لندن · منعٌ لم يصمد", t: 3.9 },
        ]}
      />
      <SourceTag dark text="أرشيف: Chester Beatty T 439.9 · British Museum (نسخ مرجعية لـ Phase 0) · S07–S12" />
    </AbsoluteFill>
  );
};

export const CoffeeStyleBible: React.FC<{ brand: Brand }> = ({ brand }) => {
  const { fps, width, height } = useVideoConfig();
  const s = (x: number) => Math.round(x * fps);
  return (
    <ThemeProvider brand={brand} width={width} height={height} aspect="16x9">
      <AbsoluteFill style={{ backgroundColor: "#1C1B19" }}>
        <Sequence from={0} durationInFrames={s(7.2)}>
          <SceneA />
        </Sequence>
        {/* motivated transition: the cup in A becomes the ring that opens the decree in B */}
        <Sequence from={s(6)} durationInFrames={s(6)}>
          <RingIris cx={1162} cy={616} at={0} dur={1.1}>
            <SceneB />
          </RingIris>
        </Sequence>
        <Sequence from={s(12)} durationInFrames={s(6)}>
          <SceneC />
        </Sequence>
        <FilmLook dust />
      </AbsoluteFill>
    </ThemeProvider>
  );
};
