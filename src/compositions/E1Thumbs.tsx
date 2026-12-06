import React from "react";
import { AbsoluteFill, Img } from "remotion";
import { ThemeProvider, useTheme } from "../engine/theme";
import type { Brand } from "../engine/types";
import { src, tornClip } from "../components/doc";

/** E1 thumbnails (1280×720) — 3 concepts for A/B: archive hook · investigation board · human scale. */
const P = "projects/E1_GHOST_ARMY/";
const Grain: React.FC = () => (
  <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, transparent 55%, rgba(0,0,0,.55) 100%)" }} />
);
const Stamp: React.FC<{ t: string; x: number; y: number; r?: number; s?: number }> = ({ t, x, y, r = -10, s = 54 }) => {
  const { headlineFont } = useTheme();
  return <div style={{ position: "absolute", left: x, top: y, transform: `rotate(${r}deg)`, border: "6px solid #B23A2E", color: "#B23A2E", padding: "4px 22px", fontFamily: headlineFont, fontWeight: 700, fontSize: s, background: "rgba(243,235,219,.12)" }}>{t}</div>;
};
const Chip: React.FC<{ f: string; x: number; y: number; w: number; r: number; bw?: boolean }> = ({ f, x, y, w, r, bw }) => (
  <div style={{ position: "absolute", left: x, top: y, padding: "10px 10px 26px", background: "#f3ecdc", transform: `rotate(${r}deg)`, boxShadow: "0 14px 24px rgba(0,0,0,.6)" }}>
    <Img src={src(f)} style={{ width: w, height: w * 0.7, objectFit: "cover", display: "block", filter: bw ? "grayscale(1) contrast(1.15)" : "sepia(.35) contrast(1.1)" }} />
    <div style={{ position: "absolute", left: "50%", top: -6, width: 22, height: 22, marginLeft: -11, borderRadius: 11, background: "radial-gradient(circle at 35% 30%, #e0675a, #B23A2E 60%, #6d1f17)" }} />
  </div>
);

const T1: React.FC = () => {
  const { headlineFont } = useTheme();
  return (
    <AbsoluteFill style={{ background: "#14120f" }}>
      <Img src={src(P + "archive/A02_DummyShermanTank.jpg")} style={{ position: "absolute", left: -40, top: 0, width: 900, height: 720, objectFit: "cover", filter: "grayscale(1) contrast(1.25) brightness(1.05)" }} />
      <AbsoluteFill style={{ background: "linear-gradient(90deg, rgba(20,18,15,0) 30%, rgba(20,18,15,.92) 66%)" }} />
      <svg width={1280} height={720} style={{ position: "absolute" }}><ellipse cx="400" cy="400" rx="300" ry="170" fill="none" stroke="#B23A2E" strokeWidth="9" transform="rotate(-4 400 400)" /></svg>
      <div style={{ position: "absolute", right: 50, top: 150, width: 520, direction: "rtl", textAlign: "right", fontFamily: headlineFont, fontWeight: 700, lineHeight: 1.05 }}>
        <div style={{ fontSize: 120, color: "#F3EBDB", textShadow: "0 6px 20px #000" }}>دبابة</div>
        <div style={{ fontSize: 132, color: "#C2A469", textShadow: "0 6px 20px #000" }}>من مطاط؟</div>
      </div>
      <Stamp t="صورة حقيقية · أرشيف الجيش الأمريكي" x={640} y={590} r={-3} s={34} />
      <Grain />
    </AbsoluteFill>
  );
};

const T2: React.FC = () => {
  const { headlineFont, monoFont } = useTheme();
  return (
    <AbsoluteFill>
      <Img src={src(P + "ai/R21.jpg")} style={{ width: "100%", height: "100%", objectFit: "cover", filter: "sepia(.5) brightness(.5) blur(2px)" }} />
      <svg width={1280} height={720} style={{ position: "absolute" }}>
        <path d="M 250 210 Q 520 330 640 300 T 1040 230" stroke="#B23A2E" strokeWidth="5" fill="none" />
        <path d="M 250 210 Q 330 420 300 560" stroke="#B23A2E" strokeWidth="5" fill="none" />
      </svg>
      <Chip f={P + "archive/A02_DummyShermanTank.jpg"} x={110} y={90} w={300} r={-6} bw />
      <Chip f={P + "archive/A05_Pontoon_bridge_Rhine_1945.jpg"} x={880} y={110} w={300} r={5} bw />
      <Chip f={P + "archive/C12_Simpson_c1959.jpg"} x={200} y={470} w={190} r={4} bw />
      <div style={{ position: "absolute", left: 430, top: 330, width: 800, padding: "26px 40px", background: "#f4ecd9", clipPath: tornClip("thumb2", 1.4, 24), transform: "rotate(-2deg)", direction: "rtl", textAlign: "center" }}>
        <div style={{ fontFamily: monoFont, fontSize: 24, letterSpacing: 4, color: "#B23A2E", direction: "ltr" }}>CASE 23 · CLASSIFIED UNTIL 1996</div>
        <div style={{ fontFamily: headlineFont, fontWeight: 700, fontSize: 118, color: "#1C1B19", lineHeight: 1.15 }}>جيش لم يوجد</div>
      </div>
      <Stamp t="سرّي" x={1030} y={520} r={-12} s={70} />
      <Grain />
    </AbsoluteFill>
  );
};

const T3: React.FC = () => {
  const { headlineFont, bodyFont } = useTheme();
  return (
    <AbsoluteFill style={{ background: "#14120f" }}>
      <Img src={src(P + "ai/R01.jpg")} style={{ width: "100%", height: "100%", objectFit: "cover", filter: "sepia(.4) contrast(1.15) brightness(.85)" }} />
      <AbsoluteFill style={{ background: "linear-gradient(0deg, rgba(20,18,15,.92) 0%, rgba(20,18,15,0) 55%)" }} />
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 50, direction: "rtl", textAlign: "center", fontFamily: headlineFont, fontWeight: 700, lineHeight: 1.05 }}>
        <span style={{ fontSize: 150, color: "#C2A469", textShadow: "0 6px 24px #000" }}>42 كجم</span>
        <span style={{ fontSize: 96, color: "#F3EBDB", textShadow: "0 6px 24px #000" }}> فقط!</span>
      </div>
      <div style={{ position: "absolute", right: 40, top: 40, padding: "10px 24px", background: "#B23A2E", color: "#F3EBDB", fontFamily: headlineFont, fontWeight: 700, fontSize: 52, transform: "rotate(3deg)" }}>بدل 30 طنًّا</div>
      <div style={{ position: "absolute", left: 24, top: 24, padding: "4px 12px", background: "rgba(28,27,25,.75)", color: "#F3EBDB", fontFamily: bodyFont, fontSize: 20, border: "1px solid #A98A4B" }}>إعادة تصور · AI</div>
      <Grain />
    </AbsoluteFill>
  );
};

export const E1Thumb: React.FC<{ brand: Brand; v: 1 | 2 | 3 }> = ({ brand, v }) => (
  <ThemeProvider brand={brand} width={1280} height={720} aspect="16x9">
    {v === 1 ? <T1 /> : v === 2 ? <T2 /> : <T3 />}
  </ThemeProvider>
);
