import React from "react";
import { AbsoluteFill, Img, Sequence, useCurrentFrame, useVideoConfig, interpolate } from "remotion";
import { ThemeProvider, useTheme } from "../engine/theme";
import type { Brand } from "../engine/types";
import { FilmLook, ForensicKenBurns, HandCircle, HandNote, TypewriterText, StampHit, MapRegion, LeaderLabel, ArcadeProgress, prog, DOC_EASE, src } from "../components/doc";

/**
 * E1 «الجيش الشبح»: Phase-0 Style Bible samples (NOT the episode). 3 scenes × 6 s.
 * A: cold open (archive forensic KB + hand annotation)
 * B: SIGNATURE «ثلاث قنوات للخداع» (Sight / Sound / Signal lanes converge)
 * C: Viersen schematic map (parchment = real · gold = decoy · red dashed = German estimate)
 * Images in public/projects/E1_GHOST_ARMY/phase0_ref are reference grabs only (gitignored).
 */
const R = "projects/E1_GHOST_ARMY/phase0_ref/";

const SourceTag: React.FC<{ text: string; dark?: boolean }> = ({ text, dark }) => {
  const { color, bodyFont } = useTheme();
  return (
    <div style={{ position: "absolute", left: 60, bottom: 54, fontFamily: bodyFont, fontSize: 22, color: color(dark ? "ink_deep" : "parchment"), opacity: 0.75, direction: "rtl", letterSpacing: 0.3 }}>
      {text}
    </div>
  );
};

/* ---------- Scene B helpers ---------- */
const Lane: React.FC<{ x: number; w: number; label: string; en: string; at: number; children: React.ReactNode; agree: number }> = ({ x, w, label, en, at, children, agree }) => {
  const frame = useCurrentFrame();
  const { fps, height } = useVideoConfig();
  const { color, headlineFont, monoFont } = useTheme();
  const p = prog(frame, fps, at, at + 0.5, DOC_EASE);
  const top = 150, h = height - 420;
  const border = agree > 0 ? color("gold") : color("stone");
  return (
    <div style={{ position: "absolute", left: x, top: top + (1 - p) * 40, width: w, height: h, opacity: p }}>
      <div style={{ position: "absolute", inset: 0, overflow: "hidden", border: `2px solid ${border}`, boxShadow: agree > 0 ? `0 0 ${30 * agree}px rgba(169,138,75,${0.45 * agree})` : "none", background: color("ink_second") }}>
        {children}
      </div>
      <div style={{ position: "absolute", top: -64, right: 0, direction: "rtl", display: "flex", alignItems: "baseline", gap: 14 }}>
        <span style={{ fontFamily: headlineFont, fontWeight: 700, fontSize: 46, color: color("parchment") }}>{label}</span>
        <span style={{ fontFamily: monoFont, fontSize: 20, color: color("gold_light"), letterSpacing: 2 }}>{en}</span>
      </div>
    </div>
  );
};

const LanePhoto: React.FC<{ f: string; pos?: string }> = ({ f, pos = "50% 50%" }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const z = 1 + 0.08 * prog(frame, fps, 0, 6, DOC_EASE);
  return (
    <Img src={src(R + f)} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: pos, transformOrigin: pos, transform: `scale(${z})`, filter: "grayscale(1) contrast(1.12) brightness(.9)" }} />
  );
};

const Waveform: React.FC<{ w: number; h: number }> = ({ w, h }) => {
  const frame = useCurrentFrame();
  const { color } = useTheme();
  const bars = 46;
  return (
    <svg width={w} height={h} style={{ position: "absolute", left: 0, bottom: 0 }}>
      {Array.from({ length: bars }).map((_, i) => {
        const t = frame / 6 + i * 0.55;
        const a = 0.25 + 0.75 * Math.abs(Math.sin(t) * Math.cos(t * 0.37 + i));
        const bh = a * h * 0.8;
        return <rect key={i} x={(i * w) / bars + 2} y={(h - bh) / 2} width={w / bars - 5} height={bh} fill={color("gold")} opacity={0.85} />;
      })}
    </svg>
  );
};

const MORSE = "-.. .. ...- ..--- --... ----- / .--. --- ... -";
const MorseTape: React.FC<{ w: number; at: number }> = ({ w, at }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { color, monoFont } = useTheme();
  const n = Math.max(0, Math.floor((frame / fps - at) * 14));
  const key = n < MORSE.length && Math.floor(frame / 3) % 2 === 0;
  return (
    <AbsoluteFill style={{ background: color("parchment"), padding: 28, direction: "ltr" }}>
      <div style={{ fontFamily: monoFont, fontSize: 20, color: color("stone"), letterSpacing: 2 }}>INTERCEPT LOG · W/T · 0412 HRS</div>
      <div style={{ marginTop: 26, height: 70, borderTop: `2px dashed ${color("stone")}`, borderBottom: `2px dashed ${color("stone")}`, display: "flex", alignItems: "center", gap: 6, overflow: "hidden" }}>
        {Array.from(MORSE.slice(0, n)).map((c, i) => (
          <div key={i} style={{ width: c === "-" ? 34 : c === "." ? 12 : 18, height: 12, borderRadius: 6, background: c === " " || c === "/" ? "transparent" : color("ink_deep") }} />
        ))}
      </div>
      <div style={{ marginTop: 30, fontFamily: monoFont, fontSize: 30, color: color("ink_deep"), lineHeight: 1.5, letterSpacing: 1 }}>
        FIST: <span style={{ color: color("seal_red") }}>MATCH</span>
        <br />
        OPERATOR: 79TH DIV ?
      </div>
      <div style={{ position: "absolute", right: 30, bottom: 30, width: 26, height: 26, borderRadius: 13, background: key ? color("seal_red") : color("stone"), opacity: 0.9 }} />
    </AbsoluteFill>
  );
};

const SceneB: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const { color, monoFont } = useTheme();
  const t = frame / fps;
  const agree = prog(frame, fps, 3.2, 3.8);
  const conv = prog(frame, fps, 3.6, 4.4, DOC_EASE);
  const gap = 46, w = (width - 120 - gap * 2) / 3;
  const xs = [width - 60 - w, width - 60 - 2 * w - gap, 60];
  const laneH = height - 420;
  const pinX = width / 2, pinY = height - 150;
  const push = 1 + 0.03 * prog(frame, fps, 0, 6);
  return (
    <AbsoluteFill style={{ background: color("ink_deep") }}>
      <AbsoluteFill style={{ transform: `scale(${push})` }}>
        <Lane x={xs[0]} w={w} label="العين" en="SIGHT" at={0.1} agree={agree}>
          <LanePhoto f="tank_field.jpg" pos="62% 55%" />
        </Lane>
        <Lane x={xs[1]} w={w} label="الأذن" en="SOUND" at={0.5} agree={agree}>
          <Img src={src(R + "halftrack.jpg")} style={{ width: "100%", height: "62%", objectFit: "cover", filter: "grayscale(1) contrast(1.1) brightness(.85)" }} />
          <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: "38%" }}>
            <Waveform w={w} h={laneH * 0.38} />
          </div>
        </Lane>
        <Lane x={xs[2]} w={w} label="الأثير" en="SIGNAL" at={0.9} agree={agree}>
          <MorseTape w={w} at={1.1} />
        </Lane>
        {/* convergence lines to a single pin */}
        <svg width={width} height={height} style={{ position: "absolute", inset: 0 }}>
          {xs.map((x, i) => {
            const sx = x + w / 2, sy = 150 + laneH;
            return <line key={i} x1={sx} y1={sy} x2={sx + (pinX - sx) * conv} y2={sy + (pinY - sy) * conv} stroke={color("gold")} strokeWidth={3} opacity={conv > 0 ? 0.95 : 0} />;
          })}
          {conv >= 1 && <circle cx={pinX} cy={pinY} r={14} fill={color("seal_red")} />}
        </svg>
        <div style={{ position: "absolute", left: 0, right: 0, top: pinY - 80, textAlign: "center", opacity: conv >= 1 ? 1 : 0 }}>
          <span style={{ background: color("parchment"), padding: "6px 18px" }}>
            <TypewriterText text="الصورة تؤكد الإشارة. الإشارة تؤكد الحركة." at={4.4} cps={22} size={32} font="body" colorKey="ink_deep" />
          </span>
        </div>
      </AbsoluteFill>
      {t >= 5.1 && <StampHit text="وهم" x={width * 0.5} y={height * 0.42} at={5.1} rotate={-9} size={120} />}
      <div style={{ position: "absolute", right: 60, top: 40, fontFamily: monoFont, fontSize: 22, color: color("gold_light"), letterSpacing: 3, direction: "ltr" }}>
        THREE CHANNELS OF DECEPTION
      </div>
      <SourceTag text="إعادة تمثيل لآلية التحليل · الصور: أرشيف الجيش الأمريكي (مرجع Phase 0)" />
    </AbsoluteFill>
  );
};

/* ---------- Scene C: Viersen schematic ---------- */
const Town: React.FC<{ x: number; y: number; name: string; at: number }> = ({ x, y, name, at }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { color, monoFont } = useTheme();
  const p = prog(frame, fps, at, at + 0.4);
  return (
    <div style={{ position: "absolute", left: x - 7, top: y - 7, opacity: p, direction: "ltr", display: "flex", alignItems: "center", gap: 10 }}>
      <div style={{ width: 14, height: 14, borderRadius: 7, background: color("ink_deep") }} />
      <span style={{ fontFamily: monoFont, fontSize: 22, color: color("ink_deep"), letterSpacing: 2 }}>{name}</span>
    </div>
  );
};
const RHINE = "M 1180 -20 C 1150 140, 1250 250, 1190 380 S 1080 600, 1140 760 S 1230 980, 1170 1110";
const SceneC: React.FC = () => {
  const { width, height } = useVideoConfig();
  const { color, monoFont } = useTheme();
  return (
    <AbsoluteFill>
      <MapRegion
        dur={6}
        focus={{ x: 1000, y: 560, zoom: 1.08 }}
        borders={[{ d: RHINE, at: 0.1, dur: 1.0 }]}
        regions={[
          { d: "M 820 640 C 900 600, 1060 610, 1090 700 C 1110 800, 960 860, 860 820 C 780 790, 760 690, 820 640 Z", at: 2.0, colorKey: "gold", opacity: 0.55 },
          { d: "M 1240 560 C 1330 540, 1440 600, 1430 700 C 1420 800, 1300 820, 1250 760 C 1210 700, 1200 600, 1240 560 Z", at: 3.6, colorKey: "seal_red", opacity: 0.35 },
        ]}
        routes={[
          { d: "M 900 760 C 880 620, 900 460, 980 300", at: 1.0, dur: 1.4, colorKey: "ink_deep" },
          { d: "M 980 760 C 960 600, 990 470, 1060 330", at: 1.3, dur: 1.4, colorKey: "ink_deep" },
          { d: "M 1250 700 C 1180 700, 1130 700, 1090 720", at: 3.8, dur: 1.0, dashed: true, colorKey: "seal_red" },
        ]}
      >
        <Town x={1215} y={215} name="WESEL" at={0.6} />
        <Town x={1165} y={930} name="DÜSSELDORF" at={0.8} />
        <Town x={700} y={800} name="VIERSEN" at={1.0} />
        <LeaderLabel from={[1010, 300]} to={[640, 220]} label="العبور الحقيقي" sub="24 مارس · الفيلق السادس عشر" at={2.6} colorKey="ink_deep" />
        <LeaderLabel from={[950, 730]} to={[420, 760]} label="فرقتان من مطاط" sub="الفوج 23 · قوة وهمية" at={2.4} colorKey="gold" />
        <LeaderLabel from={[1330, 680]} to={[1500, 900]} label="تقدير ألماني" sub="استدلال · غير محسوم" at={4.2} colorKey="seal_red" />
      </MapRegion>
      <div style={{ position: "absolute", right: 70, top: 60, background: color("ink_deep"), padding: "10px 20px", direction: "ltr" }}>
        <TypewriterText text="18–24 MAR 1945 · OPERATION VIERSEN" at={0.2} cps={20} size={30} font="mono" colorKey="parchment" />
      </div>
      <div style={{ position: "absolute", left: 70, top: 60, direction: "rtl", fontSize: 24 }}>
        <span style={{ color: color("ink_deep"), fontFamily: monoFont }}>RHINE ▸</span>
      </div>
      <SourceTag dark text="خريطة توضيحية مبسطة (ليست وثيقة أصلية) · المصدر: Official History of the 23rd · S6–S7" />
    </AbsoluteFill>
  );
};

export const E1StyleBible: React.FC<{ brand: Brand }> = ({ brand }) => {
  const { fps, width, height } = useVideoConfig();
  const s = (x: number) => Math.round(x * fps);
  return (
    <ThemeProvider brand={brand} width={width} height={height} aspect="16x9">
      <AbsoluteFill style={{ backgroundColor: "#1C1B19" }}>
        {/* A: cold open — the strongest image first, no logo, no title */}
        <Sequence from={0} durationInFrames={s(6)}>
          <ForensicKenBurns image={R + "tank_lift.jpg"} dur={6} focus={{ x: 0.55, y: 0.5 }} zoom={1.06} filter="grayscale(1) sepia(.18) contrast(1.1)" />
          <HandCircle cx={1235} cy={600} rx={135} ry={115} at={1.6} seed="e1a" />
          <HandNote text="42 كغ فقط" x={1820} y={300} at={2.2} arrowTo={{ x: 1320, y: 510 }} colorKey="seal_red" />
          <div style={{ position: "absolute", left: 80, top: 70, background: "#F3EBDB", padding: "10px 18px", direction: "ltr" }}>
            <TypewriterText text="1944 · 23RD HQ SPECIAL TROOPS" at={0.4} cps={18} size={30} font="mono" />
          </div>
          <SourceTag text="أرشيف · U.S. Army Signal Corps (PD) · نسخة مرجعية لـ Phase 0" />
        </Sequence>
        <Sequence from={s(6)} durationInFrames={s(6)}>
          <SceneB />
        </Sequence>
        <Sequence from={s(12)} durationInFrames={s(6)}>
          <SceneC />
        </Sequence>
        <Sequence from={s(18)} durationInFrames={s(2)}>
          <ArcadeProgress total={7} current={6} kicker="الفصل السادس" title="فيرسن" />
        </Sequence>
        <FilmLook dust />
      </AbsoluteFill>
    </ThemeProvider>
  );
};
