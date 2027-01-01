import React from "react";
import { AbsoluteFill, Img } from "remotion";
import { ThemeProvider, useTheme } from "../engine/theme";
import type { Brand } from "../engine/types";
import { src, tornClip } from "../components/doc";

/**
 * E2 «محاكمة القهوة» thumbnails (1280×720), three A/B concepts from Style Bible §2.8:
 *  1 «القهوة متّهمة» — the cup in two hands (R25) + red hand loop.
 *  2 «حرام؟» — the Mecca night circle (R01) + torn sheet with the date.
 *  3 «١٦٤ سنة في المحكمة» — Mecca 1511 | London 1675, joined by a coffee ring.
 * Rules: no AI tags/labels (disclosure is on YouTube), no flat dark grounds, no holy landmarks,
 * one red accent, ≤ 4 headline words.
 */
const P = "projects/THE_TRIAL_OF_COFFEE/";
const GOLD = "#C2A469";
const PARCH = "#F3EBDB";
const RED = "#B23A2E";
const INK = "#1C1B19";
const ROAST = "#4A2F1D";

const Vignette: React.FC = () => (
  <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, transparent 52%, rgba(0,0,0,.6) 100%)" }} />
);

/** The «coffee ring» signature: a brown stain ring. */
const Ring: React.FC<{ cx: number; cy: number; r: number; w?: number; o?: number }> = ({ cx, cy, r, w = 10, o = 0.85 }) => (
  <svg width={1280} height={720} style={{ position: "absolute", left: 0, top: 0 }}>
    <circle cx={cx} cy={cy} r={r} fill="none" stroke={ROAST} strokeOpacity={o} strokeWidth={w} />
    <circle cx={cx + 3} cy={cy - 2} r={r - w * 0.9} fill="none" stroke={ROAST} strokeOpacity={o * 0.35} strokeWidth={w * 0.4} />
  </svg>
);

const T1: React.FC = () => {
  const { headlineFont } = useTheme();
  return (
    <AbsoluteFill style={{ background: INK }}>
      <Img
        src={src(P + "ai/R25_cup_passing_hands_macro.jpg")}
        style={{ position: "absolute", left: -230, top: -90, width: 1600, height: 900, objectFit: "cover", filter: "sepia(.25) contrast(1.15) brightness(.95)" }}
      />
      <AbsoluteFill style={{ background: "linear-gradient(270deg, rgba(20,18,15,.0) 40%, rgba(20,18,15,.88) 72%)" }} />
      <svg width={1280} height={720} style={{ position: "absolute" }}>
        <ellipse cx="600" cy="372" rx="150" ry="112" fill="none" stroke={RED} strokeWidth="10" transform="rotate(-8 600 372)" strokeLinecap="round" strokeDasharray="880 60" />
      </svg>
      <div style={{ position: "absolute", left: 50, top: 120, width: 420, direction: "rtl", textAlign: "center", fontFamily: headlineFont, fontWeight: 700, lineHeight: 1.0 }}>
        <div style={{ fontSize: 150, color: PARCH, textShadow: "0 6px 22px #000" }}>القهوة</div>
        <div style={{ display: "inline-block", marginTop: 26, padding: "4px 34px 18px", border: `7px solid ${RED}`, color: RED, fontSize: 118, transform: "rotate(-6deg)", background: "rgba(243,235,219,.92)" }}>
          متّهمة
        </div>
      </div>
      <Vignette />
    </AbsoluteFill>
  );
};

const T2: React.FC = () => {
  const { headlineFont, monoFont } = useTheme();
  return (
    <AbsoluteFill style={{ background: INK }}>
      <Img
        src={src(P + "ai/R01_mecca_night_circle_1511.jpg")}
        style={{ position: "absolute", left: 140, top: 0, width: 1280, height: 720, objectFit: "cover", objectPosition: "60% 50%", filter: "sepia(.3) contrast(1.15) brightness(1.15)" }}
      />
      <div
        style={{
          position: "absolute", left: -30, top: -20, width: 560, height: 760, background: "#efe5cf",
          clipPath: tornClip("e2thumb2", 1.6, 30), transform: "rotate(2deg)", boxShadow: "0 0 40px rgba(0,0,0,.7)",
        }}
      />
      <Ring cx={150} cy={600} r={70} w={12} o={0.32} />
      <div style={{ position: "absolute", left: 30, top: 120, width: 470, direction: "rtl", textAlign: "center" }}>
        <div style={{ fontFamily: headlineFont, fontWeight: 700, fontSize: 210, color: INK, lineHeight: 1 }}>
          حرام<span style={{ color: RED }}>؟</span>
        </div>
        <div style={{ fontFamily: headlineFont, fontWeight: 700, fontSize: 64, color: ROAST, marginTop: 24 }}>مكة · <span style={{ fontFamily: monoFont, fontWeight: 400 }}>1511</span></div>
      </div>
      <svg width={1280} height={720} style={{ position: "absolute" }}>
        <circle cx="912" cy="410" r="56" fill="none" stroke={RED} strokeWidth="8" strokeDasharray="320 36" transform="rotate(-30 912 410)" />
      </svg>
      <Vignette />
    </AbsoluteFill>
  );
};

const T3: React.FC = () => {
  const { headlineFont, monoFont } = useTheme();
  const half = (f: string, side: "l" | "r", pos: string) => (
    <div style={{ position: "absolute", top: 0, height: 720, width: 700, [side === "l" ? "left" : "right"]: 0, clipPath: side === "l" ? "polygon(0 0,100% 0,86% 100%,0 100%)" : "polygon(14% 0,100% 0,100% 100%,0 100%)" } as React.CSSProperties}>
      <Img src={src(f)} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: pos, filter: "sepia(.45) contrast(1.12) brightness(.9)" }} />
    </div>
  );
  return (
    <AbsoluteFill style={{ background: INK }}>
      {half(P + "ai/N09_london_coffeehouse_1670s.jpg", "l", "45% 50%")}
      {half(P + "ai/R01_mecca_night_circle_1511.jpg", "r", "62% 50%")}
      <svg width={1280} height={720} style={{ position: "absolute" }}>
        <line x1="700" y1="0" x2="602" y2="720" stroke={GOLD} strokeWidth="6" />
      </svg>
      <AbsoluteFill style={{ background: "linear-gradient(0deg, rgba(20,18,15,.95) 0%, rgba(20,18,15,0) 48%)" }} />
      <div style={{ position: "absolute", right: 40, top: 34, fontFamily: monoFont, fontSize: 44, color: PARCH, background: "rgba(28,27,25,.7)", padding: "4px 18px" }}>1511</div>
      <div style={{ position: "absolute", left: 40, top: 34, fontFamily: monoFont, fontSize: 44, color: PARCH, background: "rgba(28,27,25,.7)", padding: "4px 18px" }}>1675</div>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 44, direction: "rtl", textAlign: "center", fontFamily: headlineFont, fontWeight: 700, lineHeight: 1 }}>
        <span style={{ fontSize: 170, color: GOLD, textShadow: "0 6px 24px #000" }}>١٦٤</span>
        <span style={{ fontSize: 104, color: PARCH, textShadow: "0 6px 24px #000" }}> سنة في </span>
        <span style={{ fontSize: 104, color: PARCH, textShadow: "0 6px 24px #000" }}>المحكمة</span>
      </div>
      <Vignette />
    </AbsoluteFill>
  );
};

export const E2Thumb: React.FC<{ brand: Brand; v: 1 | 2 | 3 }> = ({ brand, v }) => (
  <ThemeProvider brand={brand} width={1280} height={720} aspect="16x9">
    {v === 1 ? <T1 /> : v === 2 ? <T2 /> : <T3 />}
  </ThemeProvider>
);
